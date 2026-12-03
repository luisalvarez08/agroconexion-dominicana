import React, {useState} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  MessageSquare,
  Navigation,
  Package,
  PackageCheck,
  Printer,
  ShieldAlert,
  Truck,
  X,
} from 'lucide-react';
import {Order, OrderStage} from '../types';
import {formatRD} from '../data/initialData';
import {ResilientImage} from './ResilientImage';

interface PedidosViewProps {
  orders: Order[];
  userRole: 'comprador' | 'productor' | 'admin';
  recentConfirmedOrders: Order[];
  onDismissRecentOrders: () => void;
  onAdvanceOrderStage: (orderId: string) => void;
  onCancelOrder: (orderId: string) => void;
  onContactProducer: (lotId: string) => void;
  onBrowseMarket: () => void;
  requestedSubTab?: 'activos' | 'historial' | null;
}

const ORDER_STAGES: OrderStage[] = ['En Proceso', 'En Camino', 'Entregado'];

function getOrderDeliveryLabel(order: Order): string {
  if (
    order.deliveryMethod === 'comprador_lleva' ||
    order.deliveryMethod === 'finca'
  ) {
    return 'Comprador lo lleva (Retiro en finca)';
  }
  if (order.freightPricing === 'negociar') {
    return 'Camión del productor · Flete por negociar';
  }
  if (
    order.freightPricing === 'por_km' &&
    order.distanceKm &&
    order.ratePerKmRD
  ) {
    return `Camión del productor · ${order.distanceKm} km × RD$ ${order.ratePerKmRD}/km`;
  }
  if (order.freightPricing === 'gratis_incluido' && order.deliveryFeeRD === 0) {
    return 'Camión incluido (sin costo extra)';
  }
  return 'Camión del productor';
}

function getStageDescription(stage: OrderStage): string {
  if (stage === 'En Proceso') {
    return 'Cosecha y empaque en finca';
  }
  if (stage === 'En Camino') {
    return 'Transporte en ruta al destino';
  }
  return 'Carga recibida conforme';
}

export const PedidosView: React.FC<PedidosViewProps> = ({
  orders,
  userRole,
  recentConfirmedOrders,
  onDismissRecentOrders,
  onAdvanceOrderStage,
  onCancelOrder,
  onContactProducer,
  onBrowseMarket,
  requestedSubTab,
}) => {
  const [subTab, setSubTab] = useState<'activos' | 'historial'>(
    requestedSubTab || 'activos'
  );
  const [stageFilter, setStageFilter] = useState<
    'todos' | 'En Proceso' | 'En Camino'
  >('todos');
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  React.useEffect(() => {
    if (requestedSubTab) {
      setSubTab(requestedSubTab);
    }
  }, [requestedSubTab]);

  // El productor es quien gestiona el flete (En Proceso → En Camino);
  // el comprador solo confirma la entrega final (En Camino → Entregado).
  const canManageFreight = userRole === 'productor' || userRole === 'admin';
  const canConfirmDelivery = userRole === 'comprador' || userRole === 'admin';

  const activeOrders = orders.filter((o) => o.stage !== 'Entregado');
  const completedOrders = orders.filter((o) => o.stage === 'Entregado');
  const activeIncidents = activeOrders.filter(
    (o) => o.routeIncident && !o.routeIncident.resolved
  );

  const filteredActiveOrders =
    stageFilter === 'todos'
      ? activeOrders
      : activeOrders.filter((o) => o.stage === stageFilter);

  const visibleOrders =
    subTab === 'activos' ? filteredActiveOrders : completedOrders;

  const confirmedGrandTotal = recentConfirmedOrders.reduce(
    (sum, o) => sum + o.totalRD,
    0
  );
  const confirmedHasNegotiable = recentConfirmedOrders.some(
    (o) => o.freightPricing === 'negociar'
  );

  return (
    <div className="space-y-6 pb-24 md:pb-12">
      {/* Header & Segmented Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#002452]">
            Ruta y Seguimiento de Pedidos
          </h1>
          <p className="text-sm text-[#44474F] mt-1">
            Visualiza si tu carga está en proceso, en camino o entregada, y entérate de cualquier percance en ruta.
          </p>
        </div>

        <div
          className="inline-flex p-1 bg-[#F1F5F9] rounded-xl self-start"
          role="tablist"
          aria-label="Estado de pedidos"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'activos'}
            onClick={() => setSubTab('activos')}
            className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
              subTab === 'activos'
                ? 'bg-white text-[#1B3A6B] shadow-sm'
                : 'text-[#44474F] hover:text-[#1B3A6B]'
            }`}
          >
            En Curso ({activeOrders.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'historial'}
            onClick={() => setSubTab('historial')}
            className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
              subTab === 'historial'
                ? 'bg-white text-[#1B3A6B] shadow-sm'
                : 'text-[#44474F] hover:text-[#1B3A6B]'
            }`}
          >
            Entregados ({completedOrders.length})
          </button>
        </div>
      </div>

      {/* Prominent Alert Summary if any active order has a route incident */}
      {activeIncidents.length > 0 && (
        <div
          role="alert"
          className="bg-[#FEF2F2] border-[1.5px] border-[#FCA5A5] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display text-sm sm:text-base font-extrabold text-[#991B1B]">
                {activeIncidents.length === 1
                  ? `Atención: Percance reportado en la ruta del pedido #${activeIncidents[0].id}`
                  : `Atención: ${activeIncidents.length} pedidos con percances reportados en camino`}
              </p>
              <p className="text-xs sm:text-sm text-[#7F1D1D] mt-0.5">
                {activeIncidents[0].routeIncident?.title} ·{' '}
                {activeIncidents[0].routeIncident?.location}
                {activeIncidents[0].routeIncident?.delayMinutes
                  ? ` (+${activeIncidents[0].routeIncident.delayMinutes} min estimados)`
                  : ''}
              </p>
            </div>
          </div>

          {subTab !== 'activos' && (
            <button
              type="button"
              onClick={() => {
                setSubTab('activos');
                setStageFilter('En Camino');
              }}
              className="min-h-[40px] px-4 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold whitespace-nowrap cursor-pointer self-start sm:self-center"
            >
              Ver ruta afectada
            </button>
          )}
        </div>
      )}

      {/* Confirmation Receipt Alert */}
      {recentConfirmedOrders.length > 0 && (
        <div className="bg-[#DCFCE7] border border-[#86EFAC] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-[#15803D] shrink-0 mt-0.5" />
            <div>
              <p className="font-display text-base font-bold text-[#14532D]">
                {recentConfirmedOrders.length === 1
                  ? `Pedido #${recentConfirmedOrders[0].id} En Proceso — Preparando despacho`
                  : `${recentConfirmedOrders.length} pedidos En Proceso (${recentConfirmedOrders
                      .map((o) => `#${o.id}`)
                      .join(', ')}) — 1 despacho por finca`}
              </p>
              <p className="text-xs sm:text-sm text-[#166534] tabular-nums">
                Total acordado: {formatRD(confirmedGrandTotal)} ·{' '}
                {recentConfirmedOrders[0].paymentMethod === 'contra_entrega'
                  ? 'Pago contra entrega'
                  : 'Transferencia Bancaria RD'}
                {confirmedHasNegotiable &&
                  ' · Flete por negociar en el chat del productor'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissRecentOrders}
            className="text-xs font-bold text-[#15803D] hover:underline self-end sm:self-center cursor-pointer"
          >
            Ocultar recibo
          </button>
        </div>
      )}

      {/* Stage Sub-filter inside En Curso */}
      {subTab === 'activos' && activeOrders.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {[
            {id: 'todos' as const, label: `Todos (${activeOrders.length})`},
            {
              id: 'En Proceso' as const,
              label: `En Proceso (${activeOrders.filter((o) => o.stage === 'En Proceso').length})`,
            },
            {
              id: 'En Camino' as const,
              label: `En Camino (${activeOrders.filter((o) => o.stage === 'En Camino').length})`,
            },
          ].map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setStageFilter(chip.id)}
              className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                stageFilter === chip.id
                  ? 'bg-[#1B3A6B] text-white'
                  : 'bg-white border border-[#CBD5E1] text-[#44474F] hover:bg-[#F8FAFC]'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      )}

      {/* Orders List */}
      <div className="space-y-4">
        {visibleOrders.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center shadow-agro-1">
            <PackageCheck className="w-10 h-10 text-[#1B3A6B] mx-auto mb-3" />
            <p className="font-display text-lg font-bold text-[#1B3A6B]">
              No hay pedidos en esta sección
            </p>
            <p className="text-sm text-[#44474F] mt-1">
              Cuando confirmes una compra aparecerá aquí su ruta paso a paso.
            </p>
            <button
              type="button"
              onClick={onBrowseMarket}
              className="mt-5 h-12 px-6 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold cursor-pointer"
            >
              Ir al Mercado
            </button>
          </div>
        ) : (
          visibleOrders.map((order) => {
            const stageIndex = Math.max(0, ORDER_STAGES.indexOf(order.stage));
            const originProvinces = Array.from(
              new Set(order.items.map((i) => i.province))
            ).join(' / ');
            const uniqueProducers = Array.from(
              new Map(
                order.items.map((item) => [
                  item.producerName,
                  {producerName: item.producerName, lotId: item.lotId},
                ])
              ).values()
            );
            const hasUnresolvedIncident = Boolean(
              order.routeIncident && !order.routeIncident.resolved
            );
            const hasResolvedIncident = Boolean(
              order.routeIncident && order.routeIncident.resolved
            );

            return (
              <article
                key={order.id}
                className={`bg-white rounded-2xl p-5 sm:p-6 shadow-agro-1 space-y-5 border ${
                  hasUnresolvedIncident
                    ? 'border-[#FCA5A5] ring-2 ring-[#FEE2E2]'
                    : 'border-[#E2E8F0]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F1F5F9]">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-display text-lg font-extrabold text-[#002452] tabular-nums">
                        Pedido #{order.id}
                      </h3>
                      <span
                        className={`px-3 py-0.5 rounded-full text-xs font-bold ${
                          order.stage === 'Entregado'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : order.stage === 'En Camino'
                              ? 'bg-[#E0F2FE] text-[#0369A1]'
                              : 'bg-[#F3E8FF] text-[#6B21A8]'
                        }`}
                      >
                        {order.stage}
                      </span>
                      {hasUnresolvedIncident && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FEE2E2] text-[#DC2626] flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Percance en camino
                        </span>
                      )}
                      {order.freightPricing === 'negociar' && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#92400E]">
                          Flete a negociar
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#44474F] mt-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                      <span>
                        {order.createdAt} · {order.destination}
                      </span>
                    </p>
                    <p className="text-xs font-semibold text-[#1B3A6B] mt-1 flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                      <span>{getOrderDeliveryLabel(order)}</span>
                      {order.deliveryFeeRD > 0 && (
                        <span className="tabular-nums text-[#44474F]">
                          ({formatRD(order.deliveryFeeRD)})
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <span className="text-xs text-[#44474F] block">
                      Total del pedido
                    </span>
                    <span className="font-display text-xl font-extrabold text-[#1B3A6B] tabular-nums">
                      {formatRD(order.totalRD)}
                    </span>
                  </div>
                </div>

                {/* Visual Route Path: Origen -> En Proceso -> En Camino -> Entregado -> Destino */}
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#002452] flex items-center gap-1.5">
                      <Navigation className="w-3.5 h-3.5 text-[#0284C7]" />
                      Ruta: {originProvinces} → {order.destination}
                    </span>
                    <span className="text-[#44474F] font-medium">
                      {hasUnresolvedIncident
                        ? 'Demora reportada en tránsito'
                        : getStageDescription(order.stage)}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 relative">
                    {ORDER_STAGES.map((stage, idx) => {
                      const reached = idx <= stageIndex;
                      const isCurrent = idx === stageIndex;
                      const isIncidentHere =
                        isCurrent &&
                        stage === 'En Camino' &&
                        hasUnresolvedIncident;

                      const StageIcon =
                        stage === 'En Proceso'
                          ? Package
                          : stage === 'En Camino'
                            ? isIncidentHere
                              ? AlertTriangle
                              : Truck
                            : CheckCircle2;

                      return (
                        <div key={stage} className="space-y-2">
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border-2 transition-colors ${
                                isIncidentHere
                                  ? 'bg-[#FEE2E2] border-[#DC2626] text-[#DC2626]'
                                  : reached
                                    ? 'bg-[#16A34A] border-[#16A34A] text-white'
                                    : 'bg-white border-[#CBD5E1] text-[#94A3B8]'
                              }`}
                            >
                              <StageIcon className="w-4 h-4" />
                            </div>
                            <div
                              className={`h-1.5 flex-1 rounded-full ${
                                isIncidentHere
                                  ? 'bg-[#FCA5A5]'
                                  : reached
                                    ? 'bg-[#16A34A]'
                                    : 'bg-[#E2E8F0]'
                              }`}
                            />
                          </div>

                          <div>
                            <p
                              className={`text-xs font-bold leading-tight ${
                                isIncidentHere
                                  ? 'text-[#DC2626]'
                                  : reached
                                    ? 'text-[#002452]'
                                    : 'text-[#747780]'
                              }`}
                            >
                              {stage}
                            </p>
                            <p className="text-[11px] text-[#44474F] leading-snug mt-0.5 hidden sm:block">
                              {getStageDescription(stage)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Active Route Incident Alert inside the order */}
                {hasUnresolvedIncident && order.routeIncident && (
                  <div
                    role="alert"
                    className="bg-[#FEF2F2] border border-[#FCA5A5] rounded-xl p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[#B91C1C]">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span className="font-display text-sm font-extrabold">
                          Percance en el camino: {order.routeIncident.title}
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-[#991B1B] bg-[#FEE2E2] px-2.5 py-0.5 rounded-full">
                        {order.routeIncident.reportedAt}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-[#7F1D1D] leading-relaxed">
                      {order.routeIncident.detail}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#991B1B]">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="flex items-center gap-1 font-semibold">
                          <MapPin className="w-3.5 h-3.5" />
                          {order.routeIncident.location}
                        </span>
                        {order.routeIncident.delayMinutes && (
                          <span className="flex items-center gap-1 font-semibold tabular-nums">
                            <Clock className="w-3.5 h-3.5" />+
                            {order.routeIncident.delayMinutes} min de retraso aprox.
                          </span>
                        )}
                      </div>

                      {uniqueProducers[0] && (
                        <button
                          type="button"
                          onClick={() =>
                            onContactProducer(uniqueProducers[0].lotId)
                          }
                          className="font-bold underline hover:text-[#7F1D1D] cursor-pointer"
                        >
                          Escribir al productor / chofer →
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {hasResolvedIncident && order.routeIncident && (
                  <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl px-4 py-2.5 flex items-center gap-2 text-xs text-[#166534]">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                    <span>
                      <strong>Percance superado:</strong>{' '}
                      {order.routeIncident.title} ({order.routeIncident.location})
                      — Ruta normalizada.
                    </span>
                  </div>
                )}

                {/* Order Items */}
                <div className="space-y-2.5">
                  {order.items.map((item) => (
                    <div
                      key={item.lotId}
                      className="flex items-center justify-between gap-3 py-2 border-t border-[#F8FAFC]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#EFF6FF] shrink-0">
                          <ResilientImage
                            src={item.imageUrl}
                            alt={item.lotName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0F172A] truncate">
                            {item.lotName}
                          </p>
                          <p className="text-xs text-[#44474F] tabular-nums truncate">
                            {item.quantity} × {formatRD(item.unitPriceRD)} (
                            {item.unit}) · {item.producerName}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-bold text-[#1B3A6B] tabular-nums shrink-0">
                        {formatRD(item.quantity * item.unitPriceRD)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#F1F5F9]">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {uniqueProducers.map((prod) => (
                      <button
                        key={prod.producerName}
                        type="button"
                        onClick={() => onContactProducer(prod.lotId)}
                        className="min-h-[44px] px-4 rounded-lg border-[1.5px] border-[#0284C7] text-[#0284C7] hover:bg-[#F0F9FF] text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer"
                      >
                        <MessageSquare className="w-4 h-4 shrink-0" />
                        <span>
                          {uniqueProducers.length === 1
                            ? order.freightPricing === 'negociar'
                              ? 'Negociar Flete / Chat'
                              : 'Contactar Productor'
                            : `Chat: ${prod.producerName}`}
                        </span>
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => setReceiptOrder(order)}
                      className="min-h-[44px] px-4 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#1B3A6B] text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer"
                    >
                      <FileText className="w-4 h-4" />
                      Comprobante
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {order.stage === 'En Proceso' && (
                      <button
                        type="button"
                        onClick={() => onCancelOrder(order.id)}
                        className="min-h-[44px] px-3.5 rounded-lg border border-[#FECACA] text-[#BA1A1A] hover:bg-[#FEE2E2] text-xs sm:text-sm font-semibold cursor-pointer"
                      >
                        Cancelar Pedido
                      </button>
                    )}
                    {order.stage !== 'Entregado' && (
                      <>
                        {/* El flete lo gestiona el productor (o admin):
                            En Proceso → En Camino. El comprador no ve este botón. */}
                        {order.stage === 'En Proceso' && canManageFreight && (
                          <button
                            type="button"
                            onClick={() => onAdvanceOrderStage(order.id)}
                            className="min-h-[44px] px-4 rounded-lg bg-[#1B3A6B] hover:bg-[#002452] text-white text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer"
                          >
                            <Truck className="w-4 h-4" />
                            Marcar En Camino
                          </button>
                        )}
                        {/* La entrega final la confirma el comprador (o admin):
                            En Camino → Entregado. */}
                        {order.stage === 'En Camino' && canConfirmDelivery && (
                          <button
                            type="button"
                            onClick={() => onAdvanceOrderStage(order.id)}
                            className="min-h-[44px] px-4 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer"
                          >
                            <PackageCheck className="w-4 h-4" />
                            Confirmar Entregado
                          </button>
                        )}
                        {/* Estados intermedios visibles mientras la otra
                            parte completa su acción. */}
                        {order.stage === 'En Proceso' && !canManageFreight && (
                          <span className="min-h-[44px] px-3 rounded-lg bg-[#F1F5F9] text-[#44474F] text-xs sm:text-sm font-medium flex items-center">
                            Esperando despacho del productor
                          </span>
                        )}
                        {order.stage === 'En Camino' && !canConfirmDelivery && (
                          <span className="min-h-[44px] px-3 rounded-lg bg-[#F1F5F9] text-[#44474F] text-xs sm:text-sm font-medium flex items-center">
                            En ruta · Esperando confirmación del comprador
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Order Receipt Modal */}
      {receiptOrder && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Comprobante de pedido"
          onClick={() => setReceiptOrder(null)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl border border-[#E2E8F0] shadow-agro-3 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#1B3A6B] text-white flex items-center justify-between">
              <div>
                <p className="text-xs text-[#ACC7FF] font-semibold">
                  De Mano en Mano Marketplace
                </p>
                <h2 className="font-display text-lg font-extrabold tabular-nums">
                  Comprobante #{receiptOrder.id}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                aria-label="Cerrar comprobante"
                className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 text-xs bg-[#F8FAFC] p-3.5 rounded-xl border border-[#E2E8F0]">
                <div>
                  <span className="text-[#44474F] block">Fecha</span>
                  <span className="font-semibold text-[#0F172A]">
                    {receiptOrder.createdAt}
                  </span>
                </div>
                <div>
                  <span className="text-[#44474F] block">Estado</span>
                  <span className="font-semibold text-[#15803D]">
                    {receiptOrder.stage}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-[#44474F] block">
                    Transporte y flete
                  </span>
                  <span className="font-semibold text-[#0F172A]">
                    {getOrderDeliveryLabel(receiptOrder)}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-[#44474F] block">Destino / Retiro</span>
                  <span className="font-semibold text-[#0F172A]">
                    {receiptOrder.destination}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-[#44474F] block">Pago</span>
                  <span className="font-semibold text-[#0F172A]">
                    {receiptOrder.paymentMethod === 'contra_entrega'
                      ? 'Pago Contra Entrega'
                      : 'Transferencia Bancaria RD'}
                  </span>
                </div>
              </div>

              <div className="divide-y divide-[#F1F5F9]">
                {receiptOrder.items.map((item) => (
                  <div
                    key={item.lotId}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-[#0F172A]">
                        {item.lotName}
                      </p>
                      <p className="text-xs text-[#44474F] tabular-nums">
                        {item.quantity} × {formatRD(item.unitPriceRD)} (
                        {item.unit}) · {item.producerName}
                      </p>
                    </div>
                    <span className="font-bold text-[#1B3A6B] tabular-nums">
                      {formatRD(item.quantity * item.unitPriceRD)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] space-y-1.5">
                <div className="flex justify-between text-xs text-[#44474F] tabular-nums">
                  <span>Flete logístico</span>
                  <span>
                    {receiptOrder.freightPricing === 'negociar'
                      ? 'Por negociar en chat'
                      : receiptOrder.deliveryFeeRD === 0
                        ? 'Gratis'
                        : formatRD(receiptOrder.deliveryFeeRD)}
                  </span>
                </div>
                <div className="flex justify-between items-baseline">
                  <span className="font-bold text-[#0F172A]">Total RD$</span>
                  <span className="font-display text-xl font-extrabold text-[#002452] tabular-nums">
                    {formatRD(receiptOrder.totalRD)}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 min-h-[44px] rounded-lg border border-[#1B3A6B] text-[#1B3A6B] hover:bg-[#EFF6FF] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptOrder(null)}
                  className="flex-1 min-h-[44px] rounded-lg bg-[#1B3A6B] text-white text-sm font-semibold cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
