import React, {useEffect, useState} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Package,
  ShieldCheck,
  Sprout,
  Truck,
  Users,
  XCircle,
} from 'lucide-react';
import {AdminOverview, HarvestLot, Order, UserProfile} from '../types';
import {formatRD} from '../data/initialData';
import {marketplaceApi} from '../services/marketplaceApi';
import {apiClient} from '../services/apiClient';

interface AdminViewProps {
  lots: HarvestLot[];
  orders: Order[];
  currentUser: UserProfile;
  onDeleteLot: (lotId: string) => void;
  onResolveIncident: (orderId: string) => void;
  onAdvanceOrderStage: (orderId: string) => void;
}

export const AdminView: React.FC<AdminViewProps> = ({
  lots,
  orders,
  currentUser,
  onDeleteLot,
  onResolveIncident,
  onAdvanceOrderStage,
}) => {
  const [users, setUsers] = useState<UserProfile[]>([currentUser]);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<
    'resumen' | 'usuarios' | 'lotes' | 'pedidos'
  >('resumen');

  useEffect(() => {
    if (!apiClient.hasToken()) return;
    let active = true;
    Promise.all([
      marketplaceApi.getAdminOverview(),
      marketplaceApi.adminListUsers(),
    ])
      .then(([ov, usrList]) => {
        if (!active) return;
        setOverview(ov);
        setUsers(usrList);
      })
      .catch(() => {
        // Fallback to local snapshot when backend isn't reachable
      });
    return () => {
      active = false;
    };
  }, []);

  const computedOverview: AdminOverview = overview ?? {
    totalUsers: Math.max(users.length, 4),
    verifiedProducers: new Set(
      lots.filter((l) => l.verified).map((l) => l.producerName)
    ).size,
    totalProducts: lots.length,
    activeOrders: orders.filter((o) => o.stage !== 'Entregado').length,
    openIncidents: orders.filter(
      (o) => o.routeIncident && !o.routeIncident.resolved
    ).length,
    totalVolumeRD: orders.reduce((acc, o) => acc + o.totalRD, 0),
  };

  const handleToggleVerify = async (target: UserProfile) => {
    if (!target.id) return;
    try {
      const updated = await marketplaceApi.adminVerifyUser(
        target.id,
        !target.verified,
        target.isActive
      );
      setUsers((prev) =>
        prev.map((u) => (u.id === updated.id ? updated : u))
      );
    } catch {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === target.id ? {...u, verified: !target.verified} : u
        )
      );
    }
  };

  return (
    <div className="space-y-6 pb-24 md:pb-12">
      <section className="bg-gradient-to-r from-[#1B3A6B] to-[#002452] rounded-2xl p-6 sm:p-8 text-white shadow-agro-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#93CCFF]">
              Panel Administrativo · De Mano en Mano
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold mt-1">
              Control Operativo y Verificación
            </h1>
            <p className="text-sm text-[#DAE2FD] mt-1">
              Supervisión de productores verificados, catálogo activo, despachos e incidencias en carretera.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-[#002452] border border-[#93CCFF]/30 px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0">
            <ShieldCheck className="w-4 h-4 text-[#93CCFF]" />
            <span>Rol: Administrador</span>
          </div>
        </div>
      </section>

      {/* KPI Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-agro-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[#44474F]">
            <span>Productores Verificados</span>
            <Users className="w-4 h-4 text-[#0284C7]" />
          </div>
          <p className="font-display text-2xl font-extrabold text-[#002452] tabular-nums mt-2">
            {computedOverview.verifiedProducers}
          </p>
          <p className="text-xs text-[#44474F] mt-1 tabular-nums">
            {computedOverview.totalUsers} cuentas totales
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-agro-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[#44474F]">
            <span>Lotes en Catálogo</span>
            <Sprout className="w-4 h-4 text-[#16A34A]" />
          </div>
          <p className="font-display text-2xl font-extrabold text-[#002452] tabular-nums mt-2">
            {computedOverview.totalProducts}
          </p>
          <p className="text-xs text-[#15803D] mt-1 font-semibold">
            Oferta agrícola activa
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-agro-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[#44474F]">
            <span>Despachos Activos</span>
            <Truck className="w-4 h-4 text-[#EA580C]" />
          </div>
          <p className="font-display text-2xl font-extrabold text-[#002452] tabular-nums mt-2">
            {computedOverview.activeOrders}
          </p>
          <p className="text-xs text-[#DC2626] mt-1 font-semibold tabular-nums">
            {computedOverview.openIncidents} percance(s) en ruta
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-agro-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[#44474F]">
            <span>Volumen Transado</span>
            <Package className="w-4 h-4 text-[#1B3A6B]" />
          </div>
          <p className="font-display text-2xl font-extrabold text-[#002452] tabular-nums mt-2">
            {formatRD(computedOverview.totalVolumeRD)}
          </p>
          <p className="text-xs text-[#44474F] mt-1">Pedidos registrados</p>
        </div>
      </section>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
        {(
          [
            {id: 'resumen', label: 'Incidencias en Ruta'},
            {id: 'usuarios', label: 'Directorio y Verificación'},
            {id: 'lotes', label: 'Moderación de Lotes'},
            {id: 'pedidos', label: 'Todos los Pedidos'},
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSubTab(tab.id)}
            className={`min-h-[42px] px-4 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
              activeSubTab === tab.id
                ? 'bg-[#1B3A6B] text-white'
                : 'bg-white border border-[#E2E8F0] text-[#44474F] hover:text-[#1B3A6B]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeSubTab === 'resumen' && (
        <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-agro-1 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#002452]">
            Alertas y Percances en Carretera
          </h2>
          {orders.filter((o) => o.routeIncident).length === 0 ? (
            <p className="text-sm text-[#44474F]">
              No hay percances registrados en este momento.
            </p>
          ) : (
            <div className="space-y-3">
              {orders
                .filter((o) => o.routeIncident)
                .map((order) => {
                  const inc = order.routeIncident!;
                  return (
                    <div
                      key={order.id}
                      className={`p-4 rounded-xl border ${
                        inc.resolved
                          ? 'bg-[#F8FAFC] border-[#E2E8F0]'
                          : 'bg-[#FEF2F2] border-[#FCA5A5]'
                      } flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <AlertTriangle
                            className={`w-4 h-4 ${
                              inc.resolved ? 'text-[#16A34A]' : 'text-[#DC2626]'
                            }`}
                          />
                          <span className="text-sm font-bold text-[#0F172A]">
                            Pedido #{order.id} · {inc.title}
                          </span>
                        </div>
                        <p className="text-xs text-[#44474F]">{inc.detail}</p>
                        <p className="text-xs font-semibold text-[#002452]">
                          Ubicación: {inc.location} · {inc.reportedAt}
                        </p>
                      </div>
                      {!inc.resolved ? (
                        <button
                          type="button"
                          onClick={() => onResolveIncident(order.id)}
                          className="min-h-[40px] px-3.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold shrink-0 cursor-pointer"
                        >
                          Marcar Resuelto
                        </button>
                      ) : (
                        <span className="text-xs font-bold text-[#15803D] shrink-0">
                          Resuelto
                        </span>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </section>
      )}

      {activeSubTab === 'usuarios' && (
        <section className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-agro-1">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-bold text-[#44474F]">
                <tr>
                  <th className="px-4 py-3">Nombre</th>
                  <th className="px-4 py-3">Organización</th>
                  <th className="px-4 py-3">Rol</th>
                  <th className="px-4 py-3">Provincia</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {users.map((u, idx) => (
                  <tr key={u.id ?? u.email ?? idx}>
                    <td className="px-4 py-3 font-semibold text-[#0F172A]">
                      {u.name}
                    </td>
                    <td className="px-4 py-3 text-[#44474F]">{u.organization}</td>
                    <td className="px-4 py-3 capitalize font-semibold text-[#1B3A6B]">
                      {u.role}
                    </td>
                    <td className="px-4 py-3 text-[#44474F]">{u.province}</td>
                    <td className="px-4 py-3">
                      {u.verified ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Verificado
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#EA580C]">
                          <XCircle className="w-3.5 h-3.5" />
                          Pendiente
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.id && (
                        <button
                          type="button"
                          onClick={() => handleToggleVerify(u)}
                          className="min-h-[36px] px-3 rounded-lg border border-[#CBD5E1] hover:bg-[#F1F5F9] text-xs font-semibold text-[#1B3A6B] cursor-pointer"
                        >
                          {u.verified ? 'Quitar verificación' : 'Verificar'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeSubTab === 'lotes' && (
        <section className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-agro-1">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-bold text-[#44474F]">
                <tr>
                  <th className="px-4 py-3">Producto</th>
                  <th className="px-4 py-3">Productor</th>
                  <th className="px-4 py-3">Provincia</th>
                  <th className="px-4 py-3">Precio</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Moderación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {lots.map((lot) => (
                  <tr key={lot.id}>
                    <td className="px-4 py-3 font-semibold text-[#0F172A]">
                      {lot.name}
                    </td>
                    <td className="px-4 py-3 text-[#44474F]">
                      {lot.producerName}
                    </td>
                    <td className="px-4 py-3 text-[#44474F]">{lot.province}</td>
                    <td className="px-4 py-3 font-semibold tabular-nums text-[#002452]">
                      {formatRD(lot.priceRD)}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[#44474F]">
                      {lot.availableQty} {lot.unit}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteLot(lot.id)}
                        className="min-h-[36px] px-3 rounded-lg border border-[#FECACA] text-[#BA1A1A] hover:bg-[#FEE2E2] text-xs font-semibold cursor-pointer"
                      >
                        Retirar lote
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeSubTab === 'pedidos' && (
        <section className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-agro-1">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-bold text-[#44474F]">
                <tr>
                  <th className="px-4 py-3">Pedido</th>
                  <th className="px-4 py-3">Destino</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3 text-right">Ruta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-4 py-3 font-bold text-[#002452]">
                      #{order.id}
                    </td>
                    <td className="px-4 py-3 text-[#44474F] max-w-xs truncate">
                      {order.destination}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#1B3A6B]">
                      {order.stage}
                    </td>
                    <td className="px-4 py-3 font-bold tabular-nums text-[#002452]">
                      {formatRD(order.totalRD)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {order.stage !== 'Entregado' && (
                        <button
                          type="button"
                          onClick={() => onAdvanceOrderStage(order.id)}
                          className="min-h-[36px] px-3 rounded-lg bg-[#1B3A6B] hover:bg-[#002452] text-white text-xs font-semibold cursor-pointer"
                        >
                          Avanzar etapa
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
