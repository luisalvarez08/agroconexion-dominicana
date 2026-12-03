import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Handshake,
  MapPin,
  Minus,
  Plus,
  ShoppingCart,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  CartItem,
  FreightPricingChoice,
  HarvestLot,
  MultiProducerCheckoutPayload,
  Order,
  ProducerDispatchConfig,
} from '../types';
import {formatRD} from '../data/initialData';
import {
  calculateFreightByKm,
  DEFAULT_FREIGHT_RATE_PER_KM,
  estimateDistanceKm,
  getLotLogisticsSummary,
  groupCartByProducer,
  ProducerCartGroup,
} from '../utils/cartGrouping';
import {ResilientImage} from './ResilientImage';

interface CartDrawerProps {
  isOpen: boolean;
  cart: CartItem[];
  lots: HarvestLot[];
  activeOrdersCount: number;
  savedAddress: string;
  userProvince: string;
  onClose: () => void;
  onUpdateQty: (lotId: string, newQty: number) => void;
  onRemoveItem: (lotId: string) => void;
  onClearCart: () => void;
  onConfirmOrder: (payload: MultiProducerCheckoutPayload) => Order[];
  onViewOrders: () => void;
  onBrowseMarket: () => void;
}

function getDefaultDispatchForGroup(
  group: ProducerCartGroup,
  destinationText: string,
  userProvince: string
): ProducerDispatchConfig {
  if (group.truckOption === 'solo_comprador') {
    return {
      deliveryMethod: 'comprador_lleva',
      freightPricing: 'gratis_incluido',
      distanceKm: 0,
    };
  }
  const freightPricing: FreightPricingChoice =
    group.freightMode === 'incluido'
      ? 'gratis_incluido'
      : group.freightMode === 'negociable'
        ? 'negociar'
        : 'por_km';

  return {
    deliveryMethod: 'camion_productor',
    freightPricing,
    distanceKm: estimateDistanceKm(group.province, destinationText, userProvince),
  };
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  cart,
  lots,
  activeOrdersCount,
  savedAddress,
  userProvince,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onConfirmOrder,
  onViewOrders,
  onBrowseMarket,
}) => {
  const [step, setStep] = useState<'items' | 'checkout'>('items');
  const [dispatchOverrides, setDispatchOverrides] = useState<
    Record<string, Partial<ProducerDispatchConfig>>
  >({});
  const [paymentMethod, setPaymentMethod] = useState<
    'contra_entrega' | 'transferencia'
  >('contra_entrega');
  const [destination, setDestination] = useState(savedAddress);

  useEffect(() => {
    if (!isOpen) {
      setStep('items');
    }
  }, [isOpen]);

  useEffect(() => {
    if (cart.length === 0) {
      setStep('items');
    }
  }, [cart.length]);

  const producerGroups = useMemo(
    () => groupCartByProducer(cart, lots),
    [cart, lots]
  );

  if (!isOpen) return null;

  const totalLots = producerGroups.reduce((sum, g) => sum + g.items.length, 0);
  const totalItems = producerGroups.reduce((sum, g) => sum + g.totalUnits, 0);
  const subtotal = producerGroups.reduce((sum, g) => sum + g.subtotalRD, 0);
  const isMultiProducer = producerGroups.length > 1;

  const getDispatchConfig = (
    group: ProducerCartGroup
  ): ProducerDispatchConfig => {
    const defaults = getDefaultDispatchForGroup(
      group,
      destination || savedAddress,
      userProvince
    );
    const override = dispatchOverrides[group.producerKey];
    if (!override) return defaults;
    return {
      deliveryMethod: override.deliveryMethod ?? defaults.deliveryMethod,
      freightPricing: override.freightPricing ?? defaults.freightPricing,
      distanceKm: override.distanceKm ?? defaults.distanceKm,
    };
  };

  const updateDispatch = (
    producerKey: string,
    patch: Partial<ProducerDispatchConfig>
  ) => {
    setDispatchOverrides((prev) => ({
      ...prev,
      [producerKey]: {
        ...prev[producerKey],
        ...patch,
      },
    }));
  };

  const deliveryBreakdown = producerGroups.map((group) => {
    const config = getDispatchConfig(group);
    const rate =
      group.freightRatePerKmRD > 0
        ? group.freightRatePerKmRD
        : DEFAULT_FREIGHT_RATE_PER_KM;
    const fee =
      config.deliveryMethod === 'comprador_lleva' ||
      config.freightPricing !== 'por_km'
        ? 0
        : calculateFreightByKm(config.distanceKm, rate);

    return {group, config, rate, fee};
  });

  const totalDeliveryFee = deliveryBreakdown.reduce(
    (sum, item) => sum + item.fee,
    0
  );
  const negotiableFreightCount = deliveryBreakdown.filter(
    (item) =>
      item.config.deliveryMethod === 'camion_productor' &&
      item.config.freightPricing === 'negociar'
  ).length;
  const hasAnyTruckDelivery = deliveryBreakdown.some(
    (item) => item.config.deliveryMethod === 'camion_productor'
  );
  const grandTotal = subtotal + totalDeliveryFee;

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedDispatch: Record<string, ProducerDispatchConfig> = {};
    for (const {group, config} of deliveryBreakdown) {
      resolvedDispatch[group.producerKey] = config;
    }
    const created = onConfirmOrder({
      dispatchByProducer: resolvedDispatch,
      paymentMethod,
      destination: destination.trim() || savedAddress,
    });
    if (created.length > 0) {
      setDispatchOverrides({});
      setStep('items');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-sm flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Carrito de compra"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-lg h-full bg-white shadow-agro-3 border-l border-[#E2E8F0] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' ? (
              <button
                type="button"
                onClick={() => setStep('items')}
                aria-label="Volver al carrito"
                className="w-9 h-9 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#1B3A6B] flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#1B3A6B] flex items-center justify-center">
                <ShoppingCart className="w-5 h-5" />
              </div>
            )}
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#002452]">
                {step === 'items'
                  ? 'Carrito de Compra'
                  : 'Transporte y Confirmación'}
              </h2>
              <p className="text-xs text-[#44474F] tabular-nums">
                {totalLots} {totalLots === 1 ? 'lote' : 'lotes'} ·{' '}
                {producerGroups.length}{' '}
                {producerGroups.length === 1 ? 'productor' : 'productores'} ·{' '}
                {totalItems} {totalItems === 1 ? 'unidad' : 'unidades'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar carrito"
            className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-[#F1F5F9] flex items-center justify-center text-[#44474F] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {producerGroups.length === 0 ? (
          <div className="flex-1 overflow-y-auto p-5 bg-[#F8FAFC] flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#EFF6FF] text-[#1B3A6B] flex items-center justify-center mb-4">
              <ShoppingCart className="w-8 h-8" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#002452]">
              Tu carrito está vacío
            </h3>
            <p className="text-sm text-[#44474F] mt-1 max-w-xs">
              Agrega lotes frescos directamente desde el catálogo para coordinar envío o retiro en finca.
            </p>
            <div className="mt-5 flex flex-col gap-2.5 w-full max-w-xs">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowseMarket();
                }}
                className="min-h-[48px] px-6 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold cursor-pointer"
              >
                Explorar Mercado
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewOrders();
                }}
                className="min-h-[44px] px-5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#1B3A6B] text-xs font-semibold cursor-pointer"
              >
                Ver mis pedidos{activeOrdersCount > 0 ? ` (${activeOrdersCount})` : ''}
              </button>
            </div>
          </div>
        ) : step === 'items' ? (
          <>
            {/* STEP 1: ONLY WHAT THE CART CONTAINS */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F8FAFC]">
              {isMultiProducer && (
                <div className="bg-[#FFF7ED] border border-[#FED7AA] rounded-xl p-3.5 flex items-start gap-2.5">
                  <Store className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
                  <div className="text-xs text-[#9A3412] leading-relaxed">
                    <span className="font-bold block text-[#7C2D12]">
                      Compra a {producerGroups.length} productores distintos
                    </span>
                    Cada finca despacha por separado: al confirmar se creará{' '}
                    <strong>1 pedido independiente por productor</strong>.
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {producerGroups.map((group) => (
                  <section
                    key={group.producerKey}
                    className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-agro-1"
                  >
                    {/* Producer Header */}
                    <div className="px-4 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-display text-sm font-extrabold text-[#002452] truncate">
                            {group.producerName}
                          </h3>
                          {group.verified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-[#44474F] flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 text-[#0284C7] shrink-0" />
                          <span>
                            {group.province} · {group.items.length}{' '}
                            {group.items.length === 1 ? 'lote' : 'lotes'}
                          </span>
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[10px] text-[#44474F] block">
                          Subtotal finca
                        </span>
                        <span className="font-display text-sm font-extrabold text-[#1B3A6B] tabular-nums">
                          {formatRD(group.subtotalRD)}
                        </span>
                      </div>
                    </div>

                    {/* Truck / Freight capability line */}
                    <div className="px-4 py-2 border-b border-[#F1F5F9] bg-white flex items-center gap-1.5 text-[11px] font-semibold text-[#0284C7]">
                      <Truck className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {getLotLogisticsSummary(group)}
                      </span>
                    </div>

                    {/* Lots in this Producer Group */}
                    <div className="divide-y divide-[#F1F5F9]">
                      {group.items.map(({item, lot}) => (
                        <div key={lot.id} className="p-3.5 space-y-3">
                          <div className="flex gap-3">
                            <div className="w-18 aspect-[4/3] rounded-xl overflow-hidden bg-[#F1F5F9] shrink-0">
                              <ResilientImage
                                src={lot.imageUrl}
                                alt={lot.name}
                                className="w-full h-full object-cover"
                              />
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-[11px] text-[#44474F] truncate">
                                    {lot.municipality}
                                  </p>
                                  <h4 className="font-display text-sm font-bold text-[#0F172A] truncate">
                                    {lot.name}
                                  </h4>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onRemoveItem(lot.id)}
                                  aria-label={`Quitar ${lot.name}`}
                                  className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-[#FEE2E2] text-[#747780] hover:text-[#BA1A1A] flex items-center justify-center cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>

                              <p className="text-xs font-semibold text-[#1B3A6B] tabular-nums mt-1">
                                {formatRD(lot.priceRD)} / {lot.unit}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#F8FAFC]">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQty(lot.id, item.quantity - 1)
                                }
                                aria-label="Restar cantidad"
                                className="w-10 h-10 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] flex items-center justify-center text-[#1B3A6B] cursor-pointer"
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                              <span className="w-9 text-center font-bold text-sm tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQty(
                                    lot.id,
                                    Math.min(lot.availableQty, item.quantity + 1)
                                  )
                                }
                                aria-label="Aumentar cantidad"
                                className="w-10 h-10 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] flex items-center justify-center text-[#1B3A6B] cursor-pointer"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>

                            <span className="font-display text-base font-extrabold text-[#002452] tabular-nums">
                              {formatRD(item.quantity * lot.priceRD)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="p-5 border-t border-[#E2E8F0] bg-white space-y-3">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-sm font-semibold text-[#44474F] block">
                    Subtotal de cosechas
                  </span>
                  {isMultiProducer && (
                    <span className="text-[11px] font-semibold text-[#0284C7]">
                      {producerGroups.length} despachos independientes
                    </span>
                  )}
                </div>
                <span className="font-display text-2xl font-extrabold text-[#002452] tabular-nums">
                  {formatRD(subtotal)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full min-h-[48px] px-5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] active:scale-[0.98] text-white text-sm sm:text-base font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Elegir Camión / Flete y Confirmar</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs font-semibold text-[#747780] hover:text-[#BA1A1A] cursor-pointer py-1"
                >
                  Vaciar carrito
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewOrders();
                  }}
                  className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer py-1"
                >
                  Ver mis pedidos{activeOrdersCount > 0 ? ` (${activeOrdersCount})` : ''}
                </button>
              </div>
            </div>
          </>
        ) : (
          /* STEP 2: TRANSPORT, FREIGHT & CONFIRMATION IN THE SAME DRAWER */
          <form
            onSubmit={handleCheckoutSubmit}
            className="flex-1 flex flex-col min-h-0"
          >
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F8FAFC]">
              {deliveryBreakdown.map(({group, config, rate, fee}) => {
                const isTruckOnly = group.truckOption === 'incluido_flete';
                const isBuyerOnly = group.truckOption === 'solo_comprador';
                const isIncludedFree = group.freightMode === 'incluido';

                return (
                  <div
                    key={group.producerKey}
                    className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-agro-1 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs pb-2 border-b border-[#F1F5F9]">
                      <div>
                        <span className="font-bold text-sm text-[#002452] block">
                          {group.producerName}
                        </span>
                        <span className="text-[11px] text-[#44474F]">
                          {group.province} · {group.items.length}{' '}
                          {group.items.length === 1 ? 'lote' : 'lotes'}
                        </span>
                      </div>
                      <span className="font-display text-sm font-extrabold text-[#1B3A6B] tabular-nums">
                        {formatRD(group.subtotalRD)}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold text-[#44474F] block">
                        ¿Incluye camión o tú lo llevas?
                      </span>

                      {isBuyerOnly ? (
                        <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#CBD5E1] text-xs text-[#1B3A6B]">
                          <span className="font-bold block">
                            Comprador lo lleva (Retiro en finca)
                          </span>
                          <span className="text-[11px] text-[#44474F]">
                            Este productor no incluye camión · Sin costo de flete
                          </span>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateDispatch(group.producerKey, {
                                deliveryMethod: 'camion_productor',
                              })
                            }
                            className={`min-h-[48px] p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                              config.deliveryMethod === 'camion_productor'
                                ? 'border-[#1B3A6B] bg-[#EFF6FF] text-[#002452]'
                                : 'border-[#CBD5E1] bg-white text-[#44474F]'
                            }`}
                          >
                            <span className="block text-xs font-bold">
                              Incluye camión
                            </span>
                            <span className="block text-[11px] mt-0.5">
                              {isIncludedFree
                                ? 'Sin costo extra'
                                : isTruckOnly
                                  ? 'Camión del productor'
                                  : 'Flete por km o negociado'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              updateDispatch(group.producerKey, {
                                deliveryMethod: 'comprador_lleva',
                              })
                            }
                            className={`min-h-[48px] p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                              config.deliveryMethod === 'comprador_lleva'
                                ? 'border-[#1B3A6B] bg-[#EFF6FF] text-[#002452]'
                                : 'border-[#CBD5E1] bg-white text-[#44474F]'
                            }`}
                          >
                            <span className="block text-xs font-bold">
                              Yo lo llevo
                            </span>
                            <span className="block text-[11px] mt-0.5">
                              Retiro en finca · RD$ 0
                            </span>
                          </button>
                        </div>
                      )}
                    </div>

                    {config.deliveryMethod === 'camion_productor' && (
                      <div className="pt-2.5 border-t border-[#F1F5F9] space-y-2.5">
                        {isIncludedFree ? (
                          <div className="flex items-center justify-between text-xs bg-[#DCFCE7] text-[#14532D] px-3 py-2 rounded-lg font-semibold">
                            <span>Camión incluido en el precio</span>
                            <span>Gratis</span>
                          </div>
                        ) : (
                          <>
                            <span className="text-[11px] font-bold text-[#44474F] block">
                              ¿Cómo se paga el flete?
                            </span>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  updateDispatch(group.producerKey, {
                                    freightPricing: 'por_km',
                                  })
                                }
                                className={`min-h-[44px] px-2.5 py-2 rounded-lg border text-left text-xs font-semibold cursor-pointer ${
                                  config.freightPricing === 'por_km'
                                    ? 'border-[#0284C7] bg-[#F0F9FF] text-[#00476E]'
                                    : 'border-[#CBD5E1] bg-white text-[#44474F]'
                                }`}
                              >
                                <span className="block font-bold">
                                  Por kilómetro
                                </span>
                                <span className="block text-[11px] tabular-nums">
                                  RD$ {rate}/km
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  updateDispatch(group.producerKey, {
                                    freightPricing: 'negociar',
                                  })
                                }
                                className={`min-h-[44px] px-2.5 py-2 rounded-lg border text-left text-xs font-semibold cursor-pointer ${
                                  config.freightPricing === 'negociar'
                                    ? 'border-[#0284C7] bg-[#F0F9FF] text-[#00476E]'
                                    : 'border-[#CBD5E1] bg-white text-[#44474F]'
                                }`}
                              >
                                <span className="block font-bold">
                                  Negociar flete
                                </span>
                                <span className="block text-[11px]">
                                  Acordar en chat
                                </span>
                              </button>
                            </div>

                            {config.freightPricing === 'por_km' ? (
                              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-2.5 flex items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2">
                                  <label
                                    htmlFor={`drawer-km-${group.producerKey}`}
                                    className="font-semibold text-[#44474F] whitespace-nowrap"
                                  >
                                    Distancia (km):
                                  </label>
                                  <input
                                    id={`drawer-km-${group.producerKey}`}
                                    type="number"
                                    min={1}
                                    max={600}
                                    value={config.distanceKm}
                                    onChange={(e) =>
                                      updateDispatch(group.producerKey, {
                                        distanceKm: Math.max(
                                          1,
                                          Number(e.target.value) || 1
                                        ),
                                      })
                                    }
                                    className="w-20 h-9 px-2 rounded-md border border-[#CBD5E1] bg-white text-sm font-bold tabular-nums text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                                  />
                                </div>
                                <div className="text-right tabular-nums">
                                  <span className="text-[11px] text-[#44474F] block">
                                    {config.distanceKm} km × RD$ {rate}
                                  </span>
                                  <span className="font-bold text-[#002452]">
                                    {formatRD(fee)}
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <p className="text-[11px] text-[#0369A1] bg-[#F0F9FF] border border-[#BAE6FD] rounded-lg px-2.5 py-2 flex items-center gap-1.5">
                                <Handshake className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  El costo del flete se negocia directo con {group.producerName} luego de confirmar.
                                </span>
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {hasAnyTruckDelivery && (
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4">
                  <label className="block text-xs font-bold text-[#44474F] mb-1.5">
                    Dirección o mercado de destino
                  </label>
                  <input
                    type="text"
                    required
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                  />
                </div>
              )}

              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 space-y-2">
                <span className="text-xs font-bold text-[#44474F] block">
                  Condición de pago
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('contra_entrega')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      paymentMethod === 'contra_entrega'
                        ? 'border-[#0284C7] bg-[#F0F9FF] text-[#00476E]'
                        : 'border-[#CBD5E1] bg-white text-[#44474F]'
                    }`}
                  >
                    Pago Contra Entrega
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('transferencia')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      paymentMethod === 'transferencia'
                        ? 'border-[#0284C7] bg-[#F0F9FF] text-[#00476E]'
                        : 'border-[#CBD5E1] bg-white text-[#44474F]'
                    }`}
                  >
                    Transferencia Banco RD
                  </button>
                </div>
              </div>
            </div>

            {/* Sticky Checkout Footer */}
            <div className="p-5 border-t border-[#E2E8F0] bg-white space-y-3">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-[#44474F] tabular-nums">
                  <span>Subtotal cosechas</span>
                  <span>{formatRD(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#44474F] tabular-nums">
                  <span>Flete por km</span>
                  <span>{formatRD(totalDeliveryFee)}</span>
                </div>
                {negotiableFreightCount > 0 && (
                  <p className="text-[11px] font-semibold text-[#0369A1]">
                    + {negotiableFreightCount}{' '}
                    {negotiableFreightCount === 1
                      ? 'flete pendiente por negociar'
                      : 'fletes pendientes por negociar'}
                  </p>
                )}
              </div>

              <div className="flex items-baseline justify-between pt-2 border-t border-[#F1F5F9]">
                <span className="text-sm font-bold text-[#0F172A]">
                  {isMultiProducer ? 'Total General' : 'Total a Pagar'}
                </span>
                <span className="font-display text-2xl font-extrabold text-[#002452] tabular-nums">
                  {formatRD(grandTotal)}
                </span>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] px-5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] active:scale-[0.98] text-white text-sm sm:text-base font-semibold transition-all cursor-pointer"
              >
                {isMultiProducer
                  ? `Confirmar ${producerGroups.length} Pedidos Directos`
                  : 'Confirmar Pedido Directo'}
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
};
