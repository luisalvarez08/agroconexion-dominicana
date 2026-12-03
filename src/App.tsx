import {useEffect, useMemo, useState} from 'react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import {AlertTriangle, CheckCircle2} from 'lucide-react';
import {SplashScreen} from '@capacitor/splash-screen';
import {StatusBar, Style} from '@capacitor/status-bar';
import {
  AppNotification,
  CartItem,
  HarvestLot,
  LotStatus,
  MultiProducerCheckoutPayload,
  NegotiationThread,
  Order,
  OrderStage,
  RouteIncident,
  TabId,
  UserProfile,
} from './types';
import {
  calculateFreightByKm,
  DEFAULT_FREIGHT_RATE_PER_KM,
  estimateDistanceKm,
  groupCartByProducer,
} from './utils/cartGrouping';
import {
  INITIAL_LOTS,
  INITIAL_ORDERS,
  INITIAL_PROFILE,
  INITIAL_THREADS,
} from './data/initialData';
import {TopBar} from './components/TopBar';
import {BottomNav} from './components/BottomNav';
import {MercadoView} from './components/MercadoView';
import {LotDetailModal} from './components/LotDetailModal';
import {PedidosView} from './components/PedidosView';
import {VenderView} from './components/VenderView';
import {MensajesView} from './components/MensajesView';
import {PerfilView} from './components/PerfilView';
import {CartDrawer} from './components/CartDrawer';
import {AuthScreen} from './components/AuthScreen';
import {AdminView} from './components/AdminView';
import {NotificationsDrawer} from './components/NotificationsDrawer';
import {OfflineIndicator} from './components/OfflineIndicator';
import {OfflineView} from './components/OfflineView';
import {apiClient} from './services/apiClient';
import {marketplaceApi} from './services/marketplaceApi';

const STORAGE_KEY = 'agroconexion_rd_state_v1';

interface PersistedState {
  lots: HarvestLot[];
  cart: CartItem[];
  orders: Order[];
  threads: NegotiationThread[];
  notifications?: AppNotification[];
  profile: UserProfile;
  isAuthenticated?: boolean;
}

const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-2048',
    title: 'Percance en ruta · Pedido #AC-2048',
    body: 'Demora de 35 min reportada en Autopista Duarte, Km 78 (Piedra Blanca).',
    category: 'percance',
    isRead: false,
    relatedId: 'AC-2048',
    createdAt: new Date().toISOString(),
  },
];

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.lots && parsed.orders && parsed.threads && parsed.profile) {
        const mapLegacyStage = (rawStage: string): OrderStage => {
          if (rawStage === 'Entregado') return 'Entregado';
          if (rawStage === 'En Ruta' || rawStage === 'En Camino') {
            return 'En Camino';
          }
          return 'En Proceso';
        };

        let orders: Order[] = parsed.orders.map((o) => {
          const normalizedStage = mapLegacyStage(o.stage);
          const seededOrder = INITIAL_ORDERS.find((init) => init.id === o.id);
          return {
            ...o,
            stage: normalizedStage,
            routeIncident:
              o.routeIncident ??
              (normalizedStage !== 'Entregado'
                ? seededOrder?.routeIncident
                : undefined),
          };
        });

        for (const requiredId of ['AC-2019', 'AC-2051']) {
          if (!orders.some((o) => o.id === requiredId)) {
            const seeded = INITIAL_ORDERS.find((o) => o.id === requiredId);
            if (seeded) orders = [...orders, seeded];
          }
        }

        const normalizedLots = parsed.lots.map((l) => {
          const seeded = INITIAL_LOTS.find((init) => init.id === l.id);
          return {
            ...l,
            province: l.province === 'Peravia (Baní)' ? 'Peravia' : l.province,
            truckOption: l.truckOption ?? seeded?.truckOption ?? 'ambos',
            freightMode: l.freightMode ?? seeded?.freightMode ?? 'por_km',
            freightRatePerKmRD:
              l.freightRatePerKmRD ??
              seeded?.freightRatePerKmRD ??
              DEFAULT_FREIGHT_RATE_PER_KM,
          };
        });
        return {
          lots: normalizedLots,
          cart: parsed.cart ?? [],
          orders,
          threads: parsed.threads,
          notifications: parsed.notifications ?? INITIAL_NOTIFICATIONS,
          profile: parsed.profile,
          isAuthenticated: parsed.isAuthenticated ?? false,
        };
      }
    }
  } catch {
    // Fallback to initial seeded state
  }
  return {
    lots: INITIAL_LOTS,
    cart: [],
    orders: INITIAL_ORDERS,
    threads: INITIAL_THREADS,
    notifications: INITIAL_NOTIFICATIONS,
    profile: INITIAL_PROFILE,
    isAuthenticated: false,
  };
}

const TAB_TO_PATH: Record<TabId, string> = {
  mercado: '/mercado',
  pedidos: '/pedidos',
  vender: '/vender',
  mensajes: '/mensajes',
  perfil: '/perfil',
  admin: '/admin',
};

function pathToTab(pathname: string): TabId {
  if (pathname.startsWith('/pedidos')) return 'pedidos';
  if (pathname.startsWith('/vender')) return 'vender';
  if (pathname.startsWith('/mensajes')) return 'mensajes';
  if (pathname.startsWith('/perfil')) return 'perfil';
  if (pathname.startsWith('/admin')) return 'admin';
  return 'mercado';
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const location = useLocation();
  const navigate = useNavigate();

  const activeTab = pathToTab(location.pathname);

  const [lots, setLots] = useState<HarvestLot[]>(initial.lots);
  const [cart, setCart] = useState<CartItem[]>(initial.cart);
  const [orders, setOrders] = useState<Order[]>(initial.orders);
  const [threads, setThreads] = useState<NegotiationThread[]>(initial.threads);
  const [notifications, setNotifications] = useState<AppNotification[]>(
    initial.notifications ?? INITIAL_NOTIFICATIONS
  );
  const [profile, setProfile] = useState<UserProfile>(initial.profile);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    initial.isAuthenticated ?? false
  );

  const [selectedLot, setSelectedLot] = useState<HarvestLot | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [pedidosSubTab, setPedidosSubTab] = useState<
    'activos' | 'historial' | null
  >(null);
  const [recentConfirmedOrders, setRecentConfirmedOrders] = useState<Order[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string>(
    initial.threads[0]?.id ?? ''
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    StatusBar.setBackgroundColor({color: '#1B3A6B'}).catch(() => {});
    StatusBar.setStyle({style: Style.Dark}).catch(() => {});
    SplashScreen.hide().catch(() => {});
  }, []);

  // Auto-sync: keeps the buyer's view (orders, messages, lots) up to date with
  // changes the producer makes (order stage advances, incidents, replies).
  const [isSyncing, setIsSyncing] = useState(false);
  useEffect(() => {
    if (!isAuthenticated) return;
    if (!apiClient.hasToken()) return;
    let cancelled = false;
    const tick = async () => {
      if (document.hidden) return;
      setIsSyncing(true);
      try {
        const [remoteLots, remoteOrders, remoteThreads] = await Promise.all([
          marketplaceApi.listProducts(),
          marketplaceApi.listOrders(),
          marketplaceApi.listThreads(),
        ]);
        if (cancelled) return;
        setLots(remoteLots);
        setOrders(remoteOrders);
        setThreads(remoteThreads);
      } catch {
        // Silent: transient network/backend errors keep local state
      } finally {
        if (!cancelled) setIsSyncing(false);
      }
    };
    const intervalId = window.setInterval(tick, 15000);
    const onVisible = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [isAuthenticated]);
  useEffect(() => {
    try {
      const payload: PersistedState = {
        lots,
        cart,
        orders,
        threads,
        notifications,
        profile,
        isAuthenticated,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [lots, cart, orders, threads, notifications, profile, isAuthenticated]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const pushLocalNotification = (
    notif: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>
  ) => {
    setNotifications((prev) => [
      {
        ...notif,
        id: `notif-${Date.now()}`,
        isRead: false,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const syncFromBackend = async () => {
    if (!apiClient.hasToken()) return;
    try {
      const [remoteLots, remoteOrders, remoteThreads, remoteNotifs] =
        await Promise.all([
          marketplaceApi.listProducts(),
          marketplaceApi.listOrders(),
          marketplaceApi.listThreads(),
          marketplaceApi.listNotifications(),
        ]);
      setLots(remoteLots);
      setOrders(remoteOrders);
      setThreads(remoteThreads);
      setNotifications(remoteNotifs);
      if (remoteThreads[0]?.id) {
        setActiveThreadId(remoteThreads[0].id);
      }
    } catch {
      // Keep local state if backend sync fails temporarily
    }
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const unreadMessages = threads.reduce((sum, t) => sum + t.unreadCount, 0);
  const unreadNotifications = notifications.filter((n) => !n.isRead).length;

  const handleSelectTab = (tab: TabId) => {
    setPedidosSubTab(null);
    navigate(TAB_TO_PATH[tab]);
    window.scrollTo({top: 0, behavior: 'smooth'});
    if (tab === 'mensajes' && activeThreadId) {
      setThreads((prev) =>
        prev.map((t) => (t.id === activeThreadId ? {...t, unreadCount: 0} : t))
      );
      if (apiClient.hasToken()) {
        marketplaceApi.markThreadRead(activeThreadId).catch(() => {});
      }
    }
  };

  const handleAddToCart = (lot: HarvestLot, quantity: number) => {
    if (lot.availableQty <= 0 || lot.status === 'Agotado') return;
    setCart((prev) => {
      const existing = prev.find((item) => item.lotId === lot.id);
      if (existing) {
        return prev.map((item) =>
          item.lotId === lot.id
            ? {
                ...item,
                quantity: Math.min(lot.availableQty, item.quantity + quantity),
              }
            : item
        );
      }
      return [...prev, {lotId: lot.id, quantity: Math.min(lot.availableQty, quantity)}];
    });
    setSelectedLot(null);
    setIsCartOpen(true);
    showToast(`Agregado al carrito: ${quantity} × ${lot.name}`);
  };

  const handleQuickAdd = (lot: HarvestLot) => {
    const qty = Math.min(lot.minOrderQty, lot.availableQty);
    handleAddToCart(lot, qty);
  };

  const handleUpdateCartQty = (lotId: string, newQty: number) => {
    if (newQty <= 0) {
      setCart((prev) => prev.filter((item) => item.lotId !== lotId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.lotId === lotId ? {...item, quantity: newQty} : item
      )
    );
  };

  const handleRemoveCartItem = (lotId: string) => {
    setCart((prev) => prev.filter((item) => item.lotId !== lotId));
  };

  const handleClearCart = () => {
    setCart([]);
    showToast('Carrito vaciado');
  };

  const handleConfirmOrder = ({
    dispatchByProducer,
    paymentMethod,
    destination,
  }: MultiProducerCheckoutPayload): Order[] => {
    const groups = groupCartByProducer(cart, lots);
    if (groups.length === 0) return [];

    const baseOrderNum = Math.floor(2100 + Math.random() * 800);
    const createdOrders: Order[] = groups.map((group, idx) => {
      const dispatch = dispatchByProducer[group.producerKey];
      const deliveryMethod =
        dispatch?.deliveryMethod ??
        (group.truckOption === 'solo_comprador'
          ? 'comprador_lleva'
          : 'camion_productor');

      const rate =
        group.freightRatePerKmRD > 0
          ? group.freightRatePerKmRD
          : DEFAULT_FREIGHT_RATE_PER_KM;

      const distanceKm =
        dispatch?.distanceKm ??
        estimateDistanceKm(group.province, destination, profile.province);

      const freightPricing =
        deliveryMethod === 'comprador_lleva'
          ? 'gratis_incluido'
          : dispatch?.freightPricing ??
            (group.freightMode === 'incluido'
              ? 'gratis_incluido'
              : group.freightMode === 'negociable'
                ? 'negociar'
                : 'por_km');

      const deliveryFeeRD =
        deliveryMethod === 'comprador_lleva' || freightPricing !== 'por_km'
          ? 0
          : calculateFreightByKm(distanceKm, rate);

      const totalRD = group.subtotalRD + deliveryFeeRD;

      return {
        id: `AC-${baseOrderNum + idx}`,
        createdAt: 'Ahora mismo',
        stage: 'En Proceso',
        deliveryMethod,
        deliveryFeeRD,
        freightPricing,
        distanceKm:
          deliveryMethod === 'camion_productor' && freightPricing === 'por_km'
            ? distanceKm
            : undefined,
        ratePerKmRD:
          deliveryMethod === 'camion_productor' && freightPricing === 'por_km'
            ? rate
            : undefined,
        paymentMethod,
        destination:
          deliveryMethod === 'comprador_lleva'
            ? `Comprador lo lleva · Retiro en finca (${group.producerName}, ${group.province})`
            : destination,
        items: group.items.map(({item, lot}) => ({
          lotId: lot.id,
          lotName: lot.name,
          producerName: lot.producerName,
          province: lot.province,
          unit: lot.unit,
          unitPriceRD: lot.priceRD,
          quantity: item.quantity,
          imageUrl: lot.imageUrl,
        })),
        totalRD,
      };
    });

    if (apiClient.hasToken()) {
      marketplaceApi
        .checkout(cart, {dispatchByProducer, paymentMethod, destination})
        .then((remoteOrders) => {
          setOrders((prev) => [...remoteOrders, ...prev]);
          setRecentConfirmedOrders(remoteOrders);
          syncFromBackend();
        })
        .catch(() => {});
    }

    setOrders((prev) => [...createdOrders, ...prev]);
    setLots((prev) =>
      prev.map((lot) => {
        const ordered = cart.find((c) => c.lotId === lot.id);
        if (!ordered) return lot;
        const remaining = Math.max(0, lot.availableQty - ordered.quantity);
        return {
          ...lot,
          availableQty: remaining,
          status: remaining === 0 ? 'Agotado' : lot.status,
        };
      })
    );
    setCart([]);
    setRecentConfirmedOrders(createdOrders);
    setPedidosSubTab('activos');
    navigate('/pedidos');
    window.scrollTo({top: 0, behavior: 'smooth'});
    pushLocalNotification({
      title:
        createdOrders.length === 1
          ? `Pedido #${createdOrders[0].id} confirmado`
          : `${createdOrders.length} pedidos confirmados`,
      body: 'Tu compra fue registrada y enviada a preparación en finca.',
      category: 'pedido',
      relatedId: createdOrders[0].id,
    });
    showToast(
      createdOrders.length === 1
        ? `Pedido #${createdOrders[0].id} confirmado`
        : `${createdOrders.length} pedidos confirmados (1 por productor)`
    );
    return createdOrders;
  };

  const handleAdvanceOrderStage = (orderId: string) => {
    const sequence: OrderStage[] = ['En Proceso', 'En Camino', 'Entregado'];
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        const idx = sequence.indexOf(order.stage);
        const nextStage = sequence[Math.min(sequence.length - 1, idx + 1)];
        pushLocalNotification({
          title: `Ruta actualizada · Pedido #${orderId}`,
          body: `El pedido avanzó a etapa: ${nextStage}.`,
          category: 'pedido',
          relatedId: orderId,
        });
        return {...order, stage: nextStage};
      })
    );
    if (apiClient.hasToken()) {
      marketplaceApi
        .advanceOrderStage(orderId)
        .then(() => syncFromBackend())
        .catch(() => {});
    }
    showToast('Ruta del pedido actualizada');
  };

  const handleReportRouteIncident = (
    orderId: string,
    incident: Omit<RouteIncident, 'id' | 'reportedAt' | 'resolved'>
  ) => {
    const newIncident: RouteIncident = {
      ...incident,
      id: `inc-${Date.now()}`,
      reportedAt: 'Ahora mismo',
      resolved: false,
    };
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              stage: order.stage === 'En Proceso' ? 'En Camino' : order.stage,
              routeIncident: newIncident,
            }
          : order
      )
    );
    if (apiClient.hasToken()) {
      marketplaceApi
        .reportRouteIncident(orderId, incident)
        .then(() => syncFromBackend())
        .catch(() => {});
    }
    pushLocalNotification({
      title: `Percance en ruta · Pedido #${orderId}`,
      body: `${incident.title} (${incident.location})`,
      category: 'percance',
      relatedId: orderId,
    });
    showToast(`Alerta de percance enviada al comprador (#${orderId})`);
  };

  const handleResolveRouteIncident = (orderId: string) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId && order.routeIncident
          ? {
              ...order,
              routeIncident: {...order.routeIncident, resolved: true},
            }
          : order
      )
    );
    if (apiClient.hasToken()) {
            marketplaceApi
        .resolveRouteIncident(orderId)
        .then(() => syncFromBackend())
        .catch(() => {});
    }
    pushLocalNotification({
      title: `Percance resuelto · Pedido #${orderId}`,
      body: 'El envío retomó su ruta normal.',
      category: 'pedido',
      relatedId: orderId,
    });
    showToast(`Percance resuelto en pedido #${orderId}`);
  };

  const handleCancelOrder = (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.stage !== 'En Proceso') return;

    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    setLots((prev) =>
      prev.map((lot) => {
        const line = target.items.find((i) => i.lotId === lot.id);
        if (!line) return lot;
        const restored = lot.availableQty + line.quantity;
        return {
          ...lot,
          availableQty: restored,
          status:
            lot.status === 'Agotado' && restored > 0
              ? 'Disponible ahora'
              : lot.status,
        };
      })
    );
    if (apiClient.hasToken()) {
      marketplaceApi.cancelOrder(orderId).catch(() => {});
    }
    showToast(`Pedido #${orderId} cancelado e inventario restaurado`);
  };

  const openOrCreateThreadForLot = (lot: HarvestLot): string => {
    const existing = threads.find((t) => t.lotId === lot.id);
    if (existing) {
      setActiveThreadId(existing.id);
      return existing.id;
    }
    const newThread: NegotiationThread = {
      id: `thread-${Date.now()}`,
      lotId: lot.id,
      lotName: lot.name,
      lotImageUrl: lot.imageUrl,
      listPriceRD: lot.priceRD,
      unit: lot.unit,
      producerName: lot.producerName,
      province: lot.province,
      verified: lot.verified,
      unreadCount: 0,
      messages: [
        {
          id: `m-${Date.now()}`,
          sender: 'productor',
          text: `Hola, soy ${lot.producerName} (${lot.cooperativeName}). Tengo ${lot.availableQty} ${lot.unit} disponibles de ${lot.name}. ¿En qué volumen estás interesado?`,
          timestamp: 'Ahora',
        },
      ],
    };
    setThreads((prev) => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
    if (apiClient.hasToken()) {
      marketplaceApi.openOrCreateThread(lot.id).catch(() => {});
    }
    return newThread.id;
  };

  const handleContactProducer = (lotId: string) => {
    const lot = lots.find((l) => l.id === lotId);
    if (lot) {
      openOrCreateThreadForLot(lot);
    }
    navigate('/mensajes');
  };

  const scheduleProducerReply = (
    threadId: string,
    offer?: {proposedPriceRD: number; quantity: number; listPriceRD: number; unit: string}
  ) => {
    window.setTimeout(() => {
      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== threadId) return t;
          if (offer) {
            const ratio = offer.proposedPriceRD / offer.listPriceRD;
            if (ratio >= 0.9) {
              return {
                ...t,
                messages: [
                  ...t.messages,
                  {
                    id: `m-${Date.now() + 2}`,
                    sender: 'productor',
                    text: `Trato hecho. Acepto tu precio de RD$ ${offer.proposedPriceRD.toLocaleString('en-US')} por ${offer.quantity} unidades. Confirma aquí para generar el despacho:`,
                    timestamp: 'Ahora',
                    offer: {
                      proposedPriceRD: offer.proposedPriceRD,
                      quantity: offer.quantity,
                      unit: offer.unit,
                      offerStatus: 'pendiente',
                    },
                  },
                ],
              };
            }
            const midpoint = Math.round(
              (offer.proposedPriceRD + offer.listPriceRD) / 2
            );
            return {
              ...t,
              messages: [
                ...t.messages,
                {
                  id: `m-${Date.now() + 2}`,
                  sender: 'productor',
                  text: `Ese precio está un poco por debajo del costo en finca, pero por ese volumen te propongo este punto medio:`,
                  timestamp: 'Ahora',
                  offer: {
                    proposedPriceRD: midpoint,
                    quantity: offer.quantity,
                    unit: offer.unit,
                    offerStatus: 'pendiente',
                  },
                },
              ],
            };
          }

          return {
            ...t,
            messages: [
              ...t.messages,
              {
                id: `m-${Date.now() + 2}`,
                sender: 'productor',
                text: `Recibido, gracias por escribir. Tenemos el lote listo para salida temprana mañana desde ${t.province}. Si deseas ajustar cantidad o precio puedes enviar una contraoferta aquí.`,
                timestamp: 'Ahora',
              },
            ],
          };
        })
      );
    }, 850);
  };

  const handleSendOfferFromModal = (
    lot: HarvestLot,
    proposedPriceRD: number,
    quantity: number,
    note: string
  ) => {
    const threadId = openOrCreateThreadForLot(lot);
    const offerMessage = {
      id: `m-${Date.now() + 1}`,
      sender: 'yo' as const,
      text: note || 'Te propongo esta oferta directa:',
      timestamp: 'Ahora',
      offer: {
        proposedPriceRD,
        quantity,
        unit: lot.unit,
        offerStatus: 'pendiente' as const,
      },
    };
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {...t, unreadCount: 0, messages: [...t.messages, offerMessage]}
          : t
      )
    );
    setSelectedLot(null);
    navigate('/mensajes');
    showToast('Oferta enviada al productor');
    if (apiClient.hasToken()) {
      marketplaceApi
        .openOrCreateThread(lot.id, note || 'Te propongo esta oferta directa:', {
          proposedPriceRD,
          quantity,
        })
        .catch(() => {});
    } else {
      scheduleProducerReply(threadId, {
        proposedPriceRD,
        quantity,
        listPriceRD: lot.priceRD,
        unit: lot.unit,
      });
    }
  };

  const handleSelectThread = (threadId: string) => {
    setActiveThreadId(threadId);
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? {...t, unreadCount: 0} : t))
    );
    if (apiClient.hasToken()) {
      marketplaceApi.markThreadRead(threadId).catch(() => {});
    }
  };

  const handleSendMessage = (
    threadId: string,
    text: string,
    offer?: {proposedPriceRD: number; quantity: number}
  ) => {
    const thread = threads.find((t) => t.id === threadId);
    if (!thread) return;

    const newMsg = {
      id: `m-${Date.now()}`,
      sender: 'yo' as const,
      text,
      timestamp: 'Ahora',
      offer: offer
        ? {
            proposedPriceRD: offer.proposedPriceRD,
            quantity: offer.quantity,
            unit: thread.unit,
            offerStatus: 'pendiente' as const,
          }
        : undefined,
    };

    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {...t, unreadCount: 0, messages: [...t.messages, newMsg]}
          : t
      )
    );

    if (apiClient.hasToken()) {
      marketplaceApi.sendMessage(threadId, text, offer).catch(() => {});
    } else {
      scheduleProducerReply(
        threadId,
        offer
          ? {
              proposedPriceRD: offer.proposedPriceRD,
              quantity: offer.quantity,
              listPriceRD: thread.listPriceRD,
              unit: thread.unit,
            }
          : undefined
      );
    }
  };

  const handleRespondOffer = (
    threadId: string,
    messageId: string,
    decision: 'aceptada' | 'rechazada'
  ) => {
    const thread = threads.find((t) => t.id === threadId);
    const targetMsg = thread?.messages.find((m) => m.id === messageId);

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== threadId) return t;
        return {
          ...t,
          messages: t.messages.map((m) =>
            m.id === messageId && m.offer
              ? {...m, offer: {...m.offer, offerStatus: decision}}
              : m
          ),
        };
      })
    );

    if (apiClient.hasToken()) {
      marketplaceApi
        .respondOffer(messageId, decision)
        .then(() => syncFromBackend())
        .catch(() => {});
    }

    if (decision === 'aceptada' && thread && targetMsg?.offer) {
      const lot = lots.find((l) => l.id === thread.lotId);
      const createdOrder: Order = {
        id: `AC-${Math.floor(2100 + Math.random() * 890)}`,
        createdAt: 'Oferta aceptada hoy',
        stage: 'En Proceso',
        deliveryMethod: 'camion_productor',
        deliveryFeeRD: 0,
        paymentMethod: 'contra_entrega',
        destination: profile.savedAddress,
        items: [
          {
            lotId: thread.lotId,
            lotName: thread.lotName,
            producerName: thread.producerName,
            province: thread.province,
            unit: thread.unit,
            unitPriceRD: targetMsg.offer.proposedPriceRD,
            quantity: targetMsg.offer.quantity,
            imageUrl: lot?.imageUrl ?? thread.lotImageUrl,
          },
        ],
        totalRD: targetMsg.offer.proposedPriceRD * targetMsg.offer.quantity,
      };
      setOrders((prev) => [createdOrder, ...prev]);
      showToast(`Oferta aceptada · Pedido #${createdOrder.id} creado`);
    } else {
      showToast('Oferta rechazada');
    }
  };

  const handlePublishLot = (newLotData: Omit<HarvestLot, 'id'>) => {
    const created: HarvestLot = {
      ...newLotData,
      id: `lot-${Date.now()}`,
    };
    setLots((prev) => [created, ...prev]);
    if (apiClient.hasToken()) {
      marketplaceApi
        .createProduct(newLotData)
        .then((remoteLot) => {
          setLots((prev) =>
            prev.map((l) => (l.id === created.id ? remoteLot : l))
          );
        })
        .catch(() => {});
    }
    showToast(`Lote "${created.name}" publicado en Mercado`);
  };

  const handleAdjustStock = (lotId: string, delta: number) => {
    setLots((prev) =>
      prev.map((lot) => {
        if (lot.id !== lotId) return lot;
        const nextQty = Math.max(0, lot.availableQty + delta);
        return {
          ...lot,
          availableQty: nextQty,
          status:
            nextQty === 0
              ? 'Agotado'
              : lot.status === 'Agotado'
                ? 'Disponible ahora'
                : lot.status,
        };
      })
    );
    if (apiClient.hasToken()) {
      marketplaceApi.adjustProductStock(lotId, delta).catch(() => {});
    }
  };

  const handleToggleLotStatus = (lotId: string, status: LotStatus) => {
    setLots((prev) =>
      prev.map((lot) => (lot.id === lotId ? {...lot, status} : lot))
    );
    if (apiClient.hasToken()) {
      marketplaceApi.updateProductStatus(lotId, status).catch(() => {});
    }
  };

  const handleEditLot = (
    lotId: string,
    updates: Pick<
      HarvestLot,
      | 'name'
      | 'priceRD'
      | 'unit'
      | 'minOrderQty'
      | 'qualityGrade'
      | 'description'
      | 'truckOption'
      | 'freightMode'
      | 'freightRatePerKmRD'
    >
  ) => {
    setLots((prev) =>
      prev.map((lot) => (lot.id === lotId ? {...lot, ...updates} : lot))
    );
    if (apiClient.hasToken()) {
      marketplaceApi.updateProduct(lotId, updates).catch(() => {});
    }
    showToast('Cambios guardados en el lote');
  };

  const handleResetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setLots(INITIAL_LOTS);
    setCart([]);
    setOrders(INITIAL_ORDERS);
    setThreads(INITIAL_THREADS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setProfile(INITIAL_PROFILE);
    setActiveThreadId(INITIAL_THREADS[0]?.id ?? '');
    showToast('Datos iniciales restaurados');
  };

  const handleDeleteLot = (lotId: string) => {
    setLots((prev) => prev.filter((lot) => lot.id !== lotId));
    if (apiClient.hasToken()) {
      marketplaceApi.deleteProduct(lotId).catch(() => {});
    }
    showToast('Lote retirado del catálogo');
  };

  const handleUpdateProfile = (next: UserProfile) => {
    setProfile(next);
    if (apiClient.hasToken()) {
      marketplaceApi.updateProfile(next).catch(() => {});
    }
  };

  const handleLoginSuccess = (
    nextProfile: UserProfile,
    authenticatedViaApi = false
  ) => {
    setProfile(nextProfile);
    setIsAuthenticated(true);
    if (authenticatedViaApi) {
      syncFromBackend();
    }
    if (nextProfile.role === 'admin') {
      navigate('/admin');
    } else if (nextProfile.role === 'productor') {
      navigate('/vender');
    } else {
      navigate('/mercado');
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
    showToast(`Bienvenido a De Mano en Mano, ${nextProfile.name}`);
  };

  const handleLogout = () => {
    marketplaceApi.logout();
    setIsAuthenticated(false);
    setIsCartOpen(false);
    setIsNotificationsOpen(false);
    setSelectedLot(null);
    navigate('/login');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleMarkNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? {...n, isRead: true} : n))
    );
    if (apiClient.hasToken()) {
      marketplaceApi.markNotificationRead(id).catch(() => {});
    }
  };

  const handleMarkAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({...n, isRead: true})));
    if (apiClient.hasToken()) {
      marketplaceApi.markAllNotificationsRead().catch(() => {});
    }
  };

  // Lógica por rol: cada quien solo ve sus pedidos.
  // - Comprador: pedidos donde él es el comprador.
  // - Productor: pedidos que despachan sus fincas (por producer_id o nombre).
  // - Admin: todos.
  const roleVisibleOrders = useMemo(() => {
    if (profile.role === 'admin') return orders;
    if (profile.role === 'productor') {
      return orders.filter(
        (o) =>
          o.producerId === profile.id ||
          (o.producerId == null &&
            o.items.some((i) => i.producerName === profile.name))
      );
    }
    return orders.filter((o) => o.buyerId === profile.id || o.buyerId == null);
  }, [orders, profile.role, profile.id, profile.name]);
  const activeRouteIncidents = roleVisibleOrders.filter(
    (o) => o.stage !== 'Entregado' && o.routeIncident && !o.routeIncident.resolved
  );

  if (!isAuthenticated) {
    return (
      <AuthScreen
        existingProfile={profile}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopBar
        activeTab={activeTab}
        userRole={profile.role}
        onSelectTab={handleSelectTab}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        cartCount={cartCount}
        unreadMessages={unreadMessages}
        unreadNotifications={unreadNotifications}
      />

      <OfflineIndicator onOpenOfflineScreen={() => navigate('/offline')} />

      {/* Live Route Incident Alert Banner visible to Buyer across views */}
      {activeRouteIncidents.length > 0 && activeTab !== 'pedidos' && (
        <div className="bg-[#FEF2F2] border-b border-[#FCA5A5]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-[#991B1B] font-semibold">
              <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" />
              <span>
                <strong>
                  Percance en camino (Pedido #{activeRouteIncidents[0].id}):
                </strong>{' '}
                {activeRouteIncidents[0].routeIncident?.title}
                {activeRouteIncidents[0].routeIncident?.delayMinutes
                  ? ` (+${activeRouteIncidents[0].routeIncident.delayMinutes} min)`
                  : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setPedidosSubTab('activos');
                navigate('/pedidos');
                window.scrollTo({top: 0, behavior: 'smooth'});
              }}
              className="text-xs font-bold text-[#DC2626] hover:underline cursor-pointer whitespace-nowrap"
            >
              Ver ruta y detalle →
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 pt-5 sm:pt-7">
        <Routes>
          <Route path="/" element={<Navigate to="/mercado" replace />} />
          <Route
            path="/mercado"
            element={
              <MercadoView
                lots={lots}
                cart={cart}
                cartCount={cartCount}
                onOpenLot={(lot) => setSelectedLot(lot)}
                onQuickAdd={handleQuickAdd}
                onGoToCart={() => setIsCartOpen(true)}
                onGoToSell={() => handleSelectTab('vender')}
              />
            }
          />
          <Route
            path="/pedidos"
            element={
              <PedidosView
                orders={roleVisibleOrders}
                userRole={profile.role}
                recentConfirmedOrders={recentConfirmedOrders}
                onDismissRecentOrders={() => setRecentConfirmedOrders([])}
                onAdvanceOrderStage={handleAdvanceOrderStage}
                onCancelOrder={handleCancelOrder}
                onContactProducer={handleContactProducer}
                onBrowseMarket={() => handleSelectTab('mercado')}
                requestedSubTab={pedidosSubTab}
              />
            }
          />
          <Route
            path="/vender"
            element={
              <VenderView
                lots={lots}
                orders={roleVisibleOrders}
                producerName={profile.name}
                cooperativeName={profile.organization}
                onPublishLot={handlePublishLot}
                onEditLot={handleEditLot}
                onAdjustStock={handleAdjustStock}
                onToggleLotStatus={handleToggleLotStatus}
                onDeleteLot={handleDeleteLot}
                onAdvanceOrderStage={handleAdvanceOrderStage}
                onReportRouteIncident={handleReportRouteIncident}
                onResolveRouteIncident={handleResolveRouteIncident}
              />
            }
          />
          <Route
            path="/mensajes"
            element={
              <MensajesView
                threads={threads}
                activeThreadId={activeThreadId}
                onSelectThread={handleSelectThread}
                onSendMessage={handleSendMessage}
                onRespondOffer={handleRespondOffer}
              />
            }
          />
          <Route
            path="/perfil"
            element={
              <PerfilView
                profile={profile}
                ordersCount={orders.length}
                myLotsCount={lots.filter((l) => l.isMine).length}
                unreadNotifications={unreadNotifications}
                onUpdateProfile={handleUpdateProfile}
                onNavigateToTab={(tab) => handleSelectTab(tab)}
                onOpenNotifications={() => setIsNotificationsOpen(true)}
                onResetDemoData={handleResetDemoData}
                onLogout={handleLogout}
              />
            }
          />
          <Route
            path="/admin"
            element={
              profile.role === 'admin' ? (
                <AdminView
                  lots={lots}
                  orders={orders}
                  currentUser={profile}
                  onDeleteLot={handleDeleteLot}
                  onResolveIncident={handleResolveRouteIncident}
                  onAdvanceOrderStage={handleAdvanceOrderStage}
                />
              ) : (
                <Navigate to="/mercado" replace />
              )
            }
          />
          <Route
            path="/offline"
            element={
              <OfflineView
                cachedLotsCount={lots.length}
                onRetry={() => {
                  syncFromBackend();
                  navigate('/mercado');
                }}
                onGoToMarket={() => navigate('/mercado')}
              />
            }
          />
          <Route path="*" element={<Navigate to="/mercado" replace />} />
        </Routes>
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-[#E2E8F0] bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-5 flex items-center justify-between text-xs text-[#44474F]">
          <span>
            De Mano en Mano Marketplace · Comercio directo entre campo y mercado
          </span>
          <span>Precios expresados en Pesos Dominicanos (RD$)</span>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <BottomNav
        activeTab={activeTab}
        userRole={profile.role}
        onSelectTab={handleSelectTab}
        unreadMessages={unreadMessages}
      />

      {/* Slide-over Shopping Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        cart={cart}
        lots={lots}
        activeOrdersCount={orders.filter((o) => o.stage !== 'Entregado').length}
        savedAddress={profile.savedAddress}
        userProvince={profile.province}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        onConfirmOrder={handleConfirmOrder}
        onViewOrders={() => {
          setPedidosSubTab('activos');
          navigate('/pedidos');
          window.scrollTo({top: 0, behavior: 'smooth'});
        }}
        onBrowseMarket={() => handleSelectTab('mercado')}
      />

      {/* Notifications Center Drawer */}
      <NotificationsDrawer
        isOpen={isNotificationsOpen}
        notifications={notifications}
        onClose={() => setIsNotificationsOpen(false)}
        onMarkRead={handleMarkNotificationRead}
        onMarkAllRead={handleMarkAllNotificationsRead}
        onNavigateFromNotification={(notif) => {
          setIsNotificationsOpen(false);
          if (notif.category === 'pedido' || notif.category === 'percance') {
            setPedidosSubTab('activos');
            navigate('/pedidos');
          } else if (notif.category === 'oferta') {
            navigate('/mensajes');
          }
        }}
      />

      {/* Lot Detail & Offer Modal */}
      {selectedLot && (
        <LotDetailModal
          lot={selectedLot}
          onClose={() => setSelectedLot(null)}
          onAddToCart={handleAddToCart}
          onSendOffer={handleSendOfferFromModal}
        />
      )}

      {/* Non-intrusive Action Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#002452] text-white px-4 py-3 rounded-xl shadow-agro-3 flex items-center gap-2.5 text-sm font-semibold whitespace-nowrap"
        >
          <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
