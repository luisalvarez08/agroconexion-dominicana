import React, {useMemo, useState} from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  ShoppingBag,
  ShieldCheck,
  SlidersHorizontal,
  Truck,
} from 'lucide-react';
import {CartItem, CategoryId, HarvestLot} from '../types';
import {
  CATEGORY_LABELS,
  HERO_IMAGE,
  PROVINCES,
  formatRD,
} from '../data/initialData';
import {getLotLogisticsSummary} from '../utils/cartGrouping';
import {ResilientImage} from './ResilientImage';

type SortOption = 'destacados' | 'precio_asc' | 'precio_desc' | 'stock_desc';

interface MercadoViewProps {
  lots: HarvestLot[];
  cart: CartItem[];
  cartCount: number;
  onOpenLot: (lot: HarvestLot) => void;
  onQuickAdd: (lot: HarvestLot) => void;
  onGoToCart: () => void;
  onGoToSell: () => void;
}

export const MercadoView: React.FC<MercadoViewProps> = ({
  lots,
  cart,
  cartCount,
  onOpenLot,
  onQuickAdd,
  onGoToCart,
  onGoToSell,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('todos');
  const [selectedProvince, setSelectedProvince] = useState<string>('Todas las provincias');
  const [sortBy, setSortBy] = useState<SortOption>('destacados');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const filteredLots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = lots.filter((lot) => {
      const matchesCategory =
        selectedCategory === 'todos' || lot.category === selectedCategory;
      const matchesProvince =
        selectedProvince === 'Todas las provincias' ||
        lot.province === selectedProvince;
      const matchesAvailability =
        !onlyAvailable || (lot.status !== 'Agotado' && lot.availableQty > 0);
      const matchesQuery =
        !q ||
        lot.name.toLowerCase().includes(q) ||
        lot.municipality.toLowerCase().includes(q) ||
        lot.producerName.toLowerCase().includes(q) ||
        lot.cooperativeName.toLowerCase().includes(q);
      return (
        matchesCategory &&
        matchesProvince &&
        matchesAvailability &&
        matchesQuery
      );
    });

    if (sortBy === 'precio_asc') {
      return [...list].sort((a, b) => a.priceRD - b.priceRD);
    }
    if (sortBy === 'precio_desc') {
      return [...list].sort((a, b) => b.priceRD - a.priceRD);
    }
    if (sortBy === 'stock_desc') {
      return [...list].sort((a, b) => b.availableQty - a.availableQty);
    }
    return list;
  }, [lots, searchQuery, selectedCategory, selectedProvince, sortBy, onlyAvailable]);

  const activeLotsCount = lots.filter((l) => l.status !== 'Agotado').length;

  return (
    <div className="space-y-8 pb-24 md:pb-12">
      {/* Hero Campaign Split Banner */}
      <section className="bg-gradient-to-br from-[#1B3A6B] to-[#002452] border border-[#002452] rounded-2xl overflow-hidden shadow-agro-2">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#93CCFF] tracking-wide mb-2">
              Red Directa Campo–Comercio · República Dominicana
            </p>
            <h1 className="font-display text-[28px] sm:text-[34px] lg:text-[36px] font-extrabold text-[#FFFFFF] leading-[1.15] tracking-[-0.02em] text-balance max-w-xl">
              Cosecha fresca directa del productor a tu negocio
            </h1>
            <p className="mt-3 text-base text-[#DAE2FD] max-w-xl leading-relaxed">
              Compra lotes agrícolas verificados por cooperativas de Constanza, Barahona, La Vega y Baní con precios claros en pesos dominicanos y trato directo.
            </p>

            {/* Integrated Search Input */}
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search
                  className="w-5 h-5 text-[#44474F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar plátano, aguacate, arroz, Constanza..."
                  aria-label="Buscar cosechas o productores"
                  className="w-full h-12 pl-11 pr-4 rounded-lg bg-[#FFFFFF] border-[1.5px] border-[#FFFFFF] text-sm text-[#0F172A] placeholder:text-[#44474F] focus:outline-none focus:border-[#93CCFF] focus:ring-4 focus:ring-[#93CCFF]/30"
                />
              </div>
              <button
                type="button"
                onClick={onGoToSell}
                className="h-12 px-5 rounded-lg border-[1.5px] border-[#FFFFFF] bg-[#FFFFFF] text-[#1B3A6B] hover:bg-[#EFF6FF] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                Soy Productor · Publicar
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full bg-[#002452]">
            <ResilientImage
              src={HERO_IMAGE}
              alt="Cosecha fresca en el valle de Constanza, República Dominicana"
              className="w-full h-full object-cover aspect-video lg:aspect-auto lg:h-full"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#002452]/75 via-[#002452]/20 to-transparent flex items-end p-5"
              aria-hidden="true"
            >
              <div className="text-white">
                <p className="text-sm font-semibold tabular-nums">
                  {activeLotsCount} lotes activos hoy
                </p>
                <p className="text-xs text-white/90">
                  Entrega directa o retiro en finca · Cosecha semanal verificada
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Toolbar */}
      <section aria-label="Filtros de mercado" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Category Filter Chips */}
          <div
            className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
            role="tablist"
            aria-label="Categorías de productos"
          >
            {CATEGORY_LABELS.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`min-h-[40px] px-4 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#1B3A6B] text-white'
                      : 'bg-[#F1F5F9] text-[#334155] hover:bg-[#E2E8F0]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Province Selector, Sort & Quick Cart Access */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setOnlyAvailable((v) => !v)}
              aria-pressed={onlyAvailable}
              className={`h-11 px-3.5 rounded-lg border-[1.5px] text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                onlyAvailable
                  ? 'border-[#16A34A] bg-[#DCFCE7] text-[#15803D]'
                  : 'border-[#CBD5E1] bg-white text-[#334155]'
              }`}
            >
              Solo disponibles
            </button>

            <div className="relative flex-1 sm:flex-initial">
              <SlidersHorizontal
                className="w-4 h-4 text-[#44474F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                value={selectedProvince}
                onChange={(e) => setSelectedProvince(e.target.value)}
                aria-label="Filtrar por provincia"
                className="h-11 pl-9 pr-8 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#1B3A6B] focus:ring-4 focus:ring-[#0284C7]/20 cursor-pointer w-full sm:w-auto"
              >
                {PROVINCES.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Ordenar lotes"
              className="h-11 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#1B3A6B] cursor-pointer"
            >
              <option value="destacados">Orden: Destacados</option>
              <option value="precio_asc">Menor precio</option>
              <option value="precio_desc">Mayor precio</option>
              <option value="stock_desc">Mayor inventario</option>
            </select>

            {cartCount > 0 && (
              <button
                type="button"
                onClick={onGoToCart}
                className="hidden md:inline-flex h-11 px-4 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="tabular-nums">Ver Carrito ({cartCount})</span>
              </button>
            )}
          </div>
        </div>

        {/* Results Header */}
        <div className="flex items-center justify-between text-sm text-[#44474F]">
          <p className="tabular-nums">
            Mostrando <strong className="text-[#0F172A]">{filteredLots.length}</strong>{' '}
            {filteredLots.length === 1 ? 'lote disponible' : 'lotes disponibles'}
          </p>
          {(searchQuery ||
            selectedCategory !== 'todos' ||
            selectedProvince !== 'Todas las provincias' ||
            onlyAvailable ||
            sortBy !== 'destacados') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('todos');
                setSelectedProvince('Todas las provincias');
                setOnlyAvailable(false);
                setSortBy('destacados');
              }}
              className="text-sm font-semibold text-[#0284C7] hover:underline cursor-pointer min-h-[40px] px-2"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </section>

      {/* Product Grid */}
      {filteredLots.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center shadow-agro-1">
          <p className="font-display text-lg font-bold text-[#1B3A6B]">
            No encontramos lotes con esos filtros
          </p>
          <p className="text-sm text-[#44474F] mt-1 max-w-md mx-auto">
            Prueba seleccionando otra provincia o limpiando el buscador para ver todas las cosechas disponibles hoy.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('todos');
              setSelectedProvince('Todas las provincias');
              setOnlyAvailable(false);
              setSortBy('destacados');
            }}
            className="mt-5 h-12 px-6 rounded-lg bg-[#1B3A6B] text-white text-sm font-semibold cursor-pointer"
          >
            Ver todos los lotes
          </button>
        </div>
      ) : (
        <section
          aria-label="Catálogo de cosechas"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {filteredLots.map((lot) => {
            const isSoldOut = lot.status === 'Agotado' || lot.availableQty <= 0;
            const inCartQty =
              cart.find((c) => c.lotId === lot.id)?.quantity ?? 0;

            return (
              <article
                key={lot.id}
                className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-agro-1 flex flex-col transition-transform duration-150 hover:-translate-y-0.5"
              >
                {/* 4:3 Image with single upper-left availability indicator */}
                <button
                  type="button"
                  onClick={() => onOpenLot(lot)}
                  className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFF6FF] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0284C7]"
                >
                  <ResilientImage
                    src={lot.imageUrl}
                    alt={lot.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3">
                    {lot.status === 'Disponible ahora' && !isSoldOut && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-bold shadow-sm">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Disponible ahora
                      </span>
                    )}
                    {lot.status === 'En Cosecha' && !isSoldOut && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0F2FE] text-[#0369A1] text-xs font-bold shadow-sm">
                        <Clock className="w-3.5 h-3.5" />
                        En Cosecha
                      </span>
                    )}
                    {isSoldOut && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3F4F6] text-[#6B7280] text-xs font-bold shadow-sm">
                        Agotado
                      </span>
                    )}
                  </div>
                </button>

                {/* Card Body */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs text-[#44474F]">
                      <MapPin className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                      <span className="truncate">{lot.municipality}</span>
                      {lot.verified && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#15803D] font-semibold shrink-0">
                            Verificado
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="mt-1.5 font-display text-lg font-semibold text-[#0F172A] leading-snug">
                      <button
                        type="button"
                        onClick={() => onOpenLot(lot)}
                        className="text-left hover:text-[#0284C7] transition-colors cursor-pointer"
                      >
                        {lot.name}
                      </button>
                    </h2>

                    <p className="mt-1 text-xs text-[#44474F] truncate">
                      {lot.producerName} · {lot.cooperativeName}
                    </p>
                    <p className="mt-1.5 text-[11px] font-semibold text-[#0284C7] flex items-center gap-1.5 truncate">
                      <Truck className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{getLotLogisticsSummary(lot)}</span>
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#F1F5F9] space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="font-display text-xl font-extrabold text-[#002452] tabular-nums">
                          {formatRD(lot.priceRD)}
                        </span>
                        <span className="text-xs text-[#44474F] ml-1">
                          / {lot.unit}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[#44474F] tabular-nums">
                        {isSoldOut
                          ? 'Sin existencias'
                          : inCartQty > 0
                            ? `${lot.availableQty} disp. · ${inCartQty} en carrito`
                            : `${lot.availableQty} disp.`}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenLot(lot)}
                        className="min-h-[48px] px-3 rounded-lg border-[1.5px] border-[#0284C7] bg-white text-[#0284C7] hover:bg-[#F0F9FF] text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
                      >
                        Ver Detalles
                      </button>
                      <button
                        type="button"
                        disabled={isSoldOut}
                        onClick={() => onQuickAdd(lot)}
                        className="min-h-[48px] px-3 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] active:scale-[0.98] disabled:bg-[#E2E8F0] disabled:text-[#6B7280] text-white text-sm font-semibold whitespace-nowrap transition-all cursor-pointer disabled:cursor-not-allowed"
                      >
                        {isSoldOut
                          ? 'Agotado'
                          : inCartQty > 0
                            ? '+ Agregar más'
                            : 'Comprar'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Adjacent Cooperative Trust Proof Strip */}
      <section
        aria-label="Garantías comerciales"
        className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-6 grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-[#1B3A6B]">
              Productores y Cooperativas Verificadas
            </h3>
            <p className="text-xs text-[#44474F] mt-1 leading-relaxed">
              Cada finca registrada valida su ubicación, calidad de cosecha y capacidad de despacho semanal.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-[#1B3A6B]">
              Transporte Rural o Retiro en Finca
            </h3>
            <p className="text-xs text-[#44474F] mt-1 leading-relaxed">
              Coordina camiones de cooperativa hacia Santo Domingo y Santiago o retira directo en parcela.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[#FFDBCE] text-[#EA580C] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-[#1B3A6B]">
              Trato Directo sin Intermediarios
            </h3>
            <p className="text-xs text-[#44474F] mt-1 leading-relaxed">
              Negocia precios por volumen en pesos dominicanos (RD$) y confirma pago contra entrega.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
