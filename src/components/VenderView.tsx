import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ImagePlus,
  MapPin,
  Minus,
  PackageCheck,
  Pencil,
  Plus,
  Sprout,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  FreightMode,
  HarvestLot,
  LotStatus,
  Order,
  RouteIncident,
  TruckOption,
} from '../types';
import {
  CATEGORY_LABELS,
  PHOTO_PRESETS,
  PROVINCES,
  formatRD,
} from '../data/initialData';
import {
  DEFAULT_FREIGHT_RATE_PER_KM,
  getLotLogisticsSummary,
} from '../utils/cartGrouping';
import {ResilientImage} from './ResilientImage';

interface VenderViewProps {
  lots: HarvestLot[];
  orders: Order[];
  producerName: string;
  cooperativeName: string;
  onPublishLot: (newLot: Omit<HarvestLot, 'id'>) => void;
  onEditLot: (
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
  ) => void;
  onAdjustStock: (lotId: string, delta: number) => void;
  onToggleLotStatus: (lotId: string, status: LotStatus) => void;
  onDeleteLot: (lotId: string) => void;
  onAdvanceOrderStage: (orderId: string) => void;
  onReportRouteIncident: (
    orderId: string,
    incident: Omit<RouteIncident, 'id' | 'reportedAt' | 'resolved'>
  ) => void;
  onResolveRouteIncident: (orderId: string) => void;
}

const UNITS = [
  'Racimo (50 uds)',
  'Saco (100 lb)',
  'Quintal (100 lb)',
  'Caja (45 lb)',
  'Caja (40 lb)',
  'Huacal (60 lb)',
  'Libra',
];

export const VenderView: React.FC<VenderViewProps> = ({
  lots,
  orders,
  producerName,
  cooperativeName,
  onPublishLot,
  onEditLot,
  onAdjustStock,
  onToggleLotStatus,
  onDeleteLot,
  onAdvanceOrderStage,
  onReportRouteIncident,
  onResolveRouteIncident,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] =
    useState<HarvestLot['category']>('platanos');
  const [province, setProvince] = useState('La Vega');
  const [municipality, setMunicipality] = useState('Constanza, La Vega');
  const [unit, setUnit] = useState(UNITS[0]);
  const [priceRD, setPriceRD] = useState('1400');
  const [availableQty, setAvailableQty] = useState('40');
  const [minOrderQty, setMinOrderQty] = useState('4');
  const [status, setStatus] = useState<LotStatus>('Disponible ahora');
  const [qualityGrade, setQualityGrade] = useState('Primera Selección');
  const [description, setDescription] = useState('');
  const [truckOption, setTruckOption] = useState<TruckOption>('ambos');
  const [freightMode, setFreightMode] = useState<FreightMode>('por_km');
  const [freightRatePerKmRD, setFreightRatePerKmRD] = useState(
    String(DEFAULT_FREIGHT_RATE_PER_KM)
  );
  const [imageUrl, setImageUrl] = useState(PHOTO_PRESETS[0].url);
  const [customPhotoName, setCustomPhotoName] = useState<string | null>(null);
  const [publishedBanner, setPublishedBanner] = useState<string | null>(null);

  // Inline edit state
  const [editingLotId, setEditingLotId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editUnit, setEditUnit] = useState(UNITS[0]);
  const [editMinOrder, setEditMinOrder] = useState('1');
  const [editGrade, setEditGrade] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editTruckOption, setEditTruckOption] = useState<TruckOption>('ambos');
  const [editFreightMode, setEditFreightMode] = useState<FreightMode>('por_km');
  const [editFreightRate, setEditFreightRate] = useState(
    String(DEFAULT_FREIGHT_RATE_PER_KM)
  );

  // Route incident report form state (per order)
  const [incidentOrderId, setIncidentOrderId] = useState<string | null>(null);
  const [incidentTitle, setIncidentTitle] = useState(
    'Demora por lluvia o tráfico en carretera'
  );
  const [incidentLocation, setIncidentLocation] = useState(
    'Autopista Duarte, tramo intermedio'
  );
  const [incidentDelay, setIncidentDelay] = useState('30');
  const [incidentDetail, setIncidentDetail] = useState(
    'El camión redujo velocidad por condiciones en la vía. La cosecha permanece protegida y en buen estado.'
  );

  const myLots = useMemo(() => lots.filter((l) => l.isMine), [lots]);
  const myLotIds = useMemo(() => new Set(myLots.map((l) => l.id)), [myLots]);

  const incomingOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.producerId != null
            ? o.items.some((item) => myLotIds.has(item.lotId)) ||
              o.items.every((item) => item.producerName === producerName)
            : o.items.some((item) => myLotIds.has(item.lotId))
      ),
    [orders, myLotIds, producerName]
  );

  const totalUnits = myLots.reduce((sum, l) => sum + l.availableQty, 0);
  const totalValueRD = myLots.reduce(
    (sum, l) => sum + l.availableQty * l.priceRD,
    0
  );

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
        setCustomPhotoName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const numericPrice = Math.max(1, Number(priceRD) || 100);
    const numericQty = Math.max(1, Number(availableQty) || 1);
    const numericMin = Math.max(1, Number(minOrderQty) || 1);

    onPublishLot({
      name: name.trim(),
      category,
      province,
      municipality: municipality.trim() || province,
      producerName,
      cooperativeName,
      verified: true,
      priceRD: numericPrice,
      unit,
      availableQty: numericQty,
      minOrderQty: numericMin,
      status,
      harvestDate:
        status === 'En Cosecha' ? 'Corte esta semana' : 'Cosecha de hoy',
      qualityGrade: qualityGrade.trim() || 'Primera Calidad',
      description:
        description.trim() ||
        'Cosecha fresca directa de parcela, seleccionada y empacada para entrega inmediata o retiro en finca.',
      imageUrl,
      isMine: true,
      truckOption,
      freightMode: truckOption === 'solo_comprador' ? 'negociable' : freightMode,
      freightRatePerKmRD:
        truckOption === 'solo_comprador' || freightMode !== 'por_km'
          ? 0
          : Math.max(1, Number(freightRatePerKmRD) || DEFAULT_FREIGHT_RATE_PER_KM),
    });

    setPublishedBanner(name.trim());
    setName('');
    setDescription('');
    setCustomPhotoName(null);
  };

  const startEditLot = (lot: HarvestLot) => {
    setEditingLotId(lot.id);
    setEditName(lot.name);
    setEditPrice(String(lot.priceRD));
    setEditUnit(lot.unit);
    setEditMinOrder(String(lot.minOrderQty));
    setEditGrade(lot.qualityGrade);
    setEditDescription(lot.description);
    setEditTruckOption(lot.truckOption ?? 'ambos');
    setEditFreightMode(lot.freightMode ?? 'por_km');
    setEditFreightRate(
      String(lot.freightRatePerKmRD ?? DEFAULT_FREIGHT_RATE_PER_KM)
    );
  };

  const handleSaveEdit = (e: React.FormEvent, lotId: string) => {
    e.preventDefault();
    if (!editName.trim()) return;
    onEditLot(lotId, {
      name: editName.trim(),
      priceRD: Math.max(1, Number(editPrice) || 100),
      unit: editUnit,
      minOrderQty: Math.max(1, Number(editMinOrder) || 1),
      qualityGrade: editGrade.trim() || 'Primera Calidad',
      description: editDescription.trim(),
      truckOption: editTruckOption,
      freightMode:
        editTruckOption === 'solo_comprador' ? 'negociable' : editFreightMode,
      freightRatePerKmRD:
        editTruckOption === 'solo_comprador' || editFreightMode !== 'por_km'
          ? 0
          : Math.max(1, Number(editFreightRate) || DEFAULT_FREIGHT_RATE_PER_KM),
    });
    setEditingLotId(null);
  };

  return (
    <div className="space-y-8 pb-24 md:pb-12">
      {/* Page Title & Producer Metrics Strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#002452]">
            Vender y Gestionar Lotes
          </h1>
          <p className="text-sm text-[#44474F] mt-1">
            Publica tus cosechas disponibles en el catálogo nacional sin intermediarios.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 bg-white border border-[#E2E8F0] rounded-2xl p-3.5 shadow-agro-1">
          <div className="px-2">
            <span className="text-[11px] font-semibold text-[#44474F] block">
              Mis Lotes
            </span>
            <span className="font-display text-lg font-extrabold text-[#1B3A6B] tabular-nums">
              {myLots.length}
            </span>
          </div>
          <div className="px-2 border-l border-[#E2E8F0]">
            <span className="text-[11px] font-semibold text-[#44474F] block">
              Unidades
            </span>
            <span className="font-display text-lg font-extrabold text-[#1B3A6B] tabular-nums">
              {totalUnits}
            </span>
          </div>
          <div className="px-2 border-l border-[#E2E8F0]">
            <span className="text-[11px] font-semibold text-[#44474F] block">
              Valor Inventario
            </span>
            <span className="font-display text-lg font-extrabold text-[#15803D] tabular-nums">
              {formatRD(totalValueRD)}
            </span>
          </div>
        </div>
      </div>

      {publishedBanner && (
        <div className="bg-[#DCFCE7] border border-[#86EFAC] rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" />
            <p className="text-sm font-semibold text-[#14532D]">
              ¡Lote «{publishedBanner}» publicado! Ya aparece visible para compradores en el Mercado.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPublishedBanner(null)}
            className="text-xs font-bold text-[#15803D] hover:underline cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Publish Harvest Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-agro-1 space-y-5"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#F1F5F9]">
            <Sprout className="w-5 h-5 text-[#16A34A]" />
            <h2 className="font-display text-lg font-bold text-[#002452]">
              Publicar Nueva Cosecha
            </h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                Nombre del producto / variedad *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Yuca Mocana Blanca o Papa Roja Constanza"
                className="w-full h-12 px-3.5 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B] focus:ring-4 focus:ring-[#0284C7]/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Categoría
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as HarvestLot['category'])
                  }
                  className="w-full h-12 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                >
                  {CATEGORY_LABELS.filter((c) => c.id !== 'todos').map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Provincia
                </label>
                <select
                  value={province}
                  onChange={(e) => {
                    setProvince(e.target.value);
                    setMunicipality(e.target.value);
                  }}
                  className="w-full h-12 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                >
                  {PROVINCES.filter((p) => p !== 'Todas las provincias').map(
                    (p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Unidad de venta
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full h-12 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Precio por unidad (RD$) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={priceRD}
                  onChange={(e) => setPriceRD(e.target.value)}
                  className="w-full h-12 px-3.5 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm font-bold tabular-nums text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Cantidad disponible
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={availableQty}
                  onChange={(e) => setAvailableQty(e.target.value)}
                  className="w-full h-12 px-3.5 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm font-bold tabular-nums text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Pedido mínimo
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={minOrderQty}
                  onChange={(e) => setMinOrderQty(e.target.value)}
                  className="w-full h-12 px-3.5 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm font-bold tabular-nums text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Disponibilidad
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as LotStatus)}
                  className="w-full h-12 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                >
                  <option value="Disponible ahora">Disponible ahora</option>
                  <option value="En Cosecha">En Cosecha</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Municipio o zona
                </label>
                <input
                  type="text"
                  value={municipality}
                  onChange={(e) => setMunicipality(e.target.value)}
                  className="w-full h-12 px-3.5 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Grado / Empaque
                </label>
                <input
                  type="text"
                  value={qualityGrade}
                  onChange={(e) => setQualityGrade(e.target.value)}
                  className="w-full h-12 px-3.5 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                />
              </div>
            </div>

            {/* Photo Preset Selector + Custom Upload */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F172A]">
                  Fotografía del lote
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer">
                  <ImagePlus className="w-4 h-4" />
                  <span>
                    {customPhotoName ? `Foto: ${customPhotoName}` : 'Subir foto propia'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {PHOTO_PRESETS.map((preset) => {
                  const selected = imageUrl === preset.url;
                  return (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => {
                        setImageUrl(preset.url);
                        setCustomPhotoName(null);
                      }}
                      title={preset.label}
                      className={`aspect-square rounded-lg overflow-hidden border-2 cursor-pointer transition-all ${
                        selected
                          ? 'border-[#EA580C] ring-2 ring-[#EA580C]/30'
                          : 'border-[#E2E8F0] opacity-75 hover:opacity-100'
                      }`}
                    >
                      <ResilientImage
                        src={preset.url}
                        alt={preset.label}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Logistics: Truck & Freight Options */}
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3.5">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#0284C7] shrink-0" />
                <span className="text-xs font-bold text-[#002452]">
                  Transporte y Flete · ¿Incluye camión o el comprador lo lleva?
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  {
                    id: 'incluido_flete' as TruckOption,
                    title: 'Incluye camión',
                    sub: 'Flete del productor',
                  },
                  {
                    id: 'solo_comprador' as TruckOption,
                    title: 'Comprador lo lleva',
                    sub: 'Retiro en finca',
                  },
                  {
                    id: 'ambos' as TruckOption,
                    title: 'Ambas opciones',
                    sub: 'Camión o retiro',
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTruckOption(opt.id)}
                    className={`min-h-[48px] p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      truckOption === opt.id
                        ? 'border-[#1B3A6B] bg-[#EFF6FF] text-[#002452]'
                        : 'border-[#CBD5E1] bg-white text-[#44474F]'
                    }`}
                  >
                    <span className="block text-xs font-bold">{opt.title}</span>
                    <span className="block text-[11px] opacity-80">
                      {opt.sub}
                    </span>
                  </button>
                ))}
              </div>

              {truckOption !== 'solo_comprador' && (
                <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0]">
                  <span className="block text-xs font-bold text-[#0F172A]">
                    ¿Cómo se cobra el flete del camión?
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setFreightMode('por_km')}
                      className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold text-left cursor-pointer ${
                        freightMode === 'por_km'
                          ? 'border-[#0284C7] bg-[#F0F9FF] text-[#00476E]'
                          : 'border-[#CBD5E1] bg-white text-[#44474F]'
                      }`}
                    >
                      Pagado por km
                    </button>
                    <button
                      type="button"
                      onClick={() => setFreightMode('negociable')}
                      className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold text-left cursor-pointer ${
                        freightMode === 'negociable'
                          ? 'border-[#0284C7] bg-[#F0F9FF] text-[#00476E]'
                          : 'border-[#CBD5E1] bg-white text-[#44474F]'
                      }`}
                    >
                      Flete a negociar
                    </button>
                    <button
                      type="button"
                      onClick={() => setFreightMode('incluido')}
                      className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold text-left cursor-pointer ${
                        freightMode === 'incluido'
                          ? 'border-[#16A34A] bg-[#DCFCE7] text-[#14532D]'
                          : 'border-[#CBD5E1] bg-white text-[#44474F]'
                      }`}
                    >
                      Incluido en precio
                    </button>
                  </div>

                  {freightMode === 'por_km' && (
                    <div className="flex items-center gap-3 pt-1">
                      <label className="text-xs font-semibold text-[#0F172A] whitespace-nowrap">
                        Tarifa por kilómetro (RD$/km):
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={freightRatePerKmRD}
                        onChange={(e) => setFreightRatePerKmRD(e.target.value)}
                        className="w-28 h-10 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm font-bold tabular-nums text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                Notas de la cosecha
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detalles de tamaño, punto de maduración y horarios de entrega..."
                className="w-full p-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-lg bg-[#EA580C] hover:bg-[#C2410C] active:scale-[0.98] text-white text-base font-semibold transition-all cursor-pointer"
          >
            Publicar Cosecha en Mercado
          </button>
        </form>

        {/* Published Lots Management */}
        <section
          aria-label="Mis lotes publicados"
          className="lg:col-span-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#002452]">
            Mis Lotes Activos ({myLots.length})
          </h2>

          {myLots.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center text-sm text-[#44474F]">
              Aún no tienes lotes propios publicados. Usa el formulario para agregar tu primera cosecha.
            </div>
          ) : (
            myLots.map((lot) => {
              const isEditing = editingLotId === lot.id;

              return (
                <div
                  key={lot.id}
                  className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-agro-1 space-y-4"
                >
                  {isEditing ? (
                    <form
                      onSubmit={(e) => handleSaveEdit(e, lot.id)}
                      className="space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#0284C7]">
                          Editando lote
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingLotId(null)}
                          className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-[#F1F5F9] flex items-center justify-center text-[#44474F] cursor-pointer"
                          aria-label="Cancelar edición"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <input
                        type="text"
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full h-11 px-3 rounded-lg border-[1.5px] border-[#CBD5E1] text-sm font-semibold text-[#0F172A]"
                        placeholder="Nombre del producto"
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-bold text-[#44474F] mb-1">
                            Precio (RD$)
                          </label>
                          <input
                            type="number"
                            min={1}
                            required
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            className="w-full h-11 px-3 rounded-lg border-[1.5px] border-[#CBD5E1] text-sm font-bold tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[#44474F] mb-1">
                            Unidad
                          </label>
                          <select
                            value={editUnit}
                            onChange={(e) => setEditUnit(e.target.value)}
                            className="w-full h-11 px-2.5 rounded-lg border-[1.5px] border-[#CBD5E1] text-xs font-semibold bg-white"
                          >
                            {UNITS.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[#44474F] mb-1">
                            Pedido mínimo
                          </label>
                          <input
                            type="number"
                            min={1}
                            required
                            value={editMinOrder}
                            onChange={(e) => setEditMinOrder(e.target.value)}
                            className="w-full h-11 px-3 rounded-lg border-[1.5px] border-[#CBD5E1] text-sm font-bold tabular-nums"
                          />
                        </div>
                      </div>

                      <input
                        type="text"
                        value={editGrade}
                        onChange={(e) => setEditGrade(e.target.value)}
                        className="w-full h-11 px-3 rounded-lg border-[1.5px] border-[#CBD5E1] text-xs text-[#0F172A]"
                        placeholder="Grado / Calidad"
                      />

                      <textarea
                        rows={2}
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className="w-full p-2.5 rounded-lg border-[1.5px] border-[#CBD5E1] text-xs text-[#0F172A]"
                      />

                      <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
                        <span className="block text-[11px] font-bold text-[#002452]">
                          Camión y Flete
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            {id: 'incluido_flete' as TruckOption, label: 'Incluye camión'},
                            {id: 'solo_comprador' as TruckOption, label: 'Comprador lleva'},
                            {id: 'ambos' as TruckOption, label: 'Ambas opciones'},
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setEditTruckOption(opt.id)}
                              className={`min-h-[38px] px-2 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                                editTruckOption === opt.id
                                  ? 'border-[#1B3A6B] bg-[#EFF6FF] text-[#002452]'
                                  : 'border-[#CBD5E1] bg-white text-[#44474F]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>

                        {editTruckOption !== 'solo_comprador' && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <select
                              value={editFreightMode}
                              onChange={(e) =>
                                setEditFreightMode(e.target.value as FreightMode)
                              }
                              className="h-9 px-2.5 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A]"
                            >
                              <option value="por_km">Flete por km</option>
                              <option value="negociable">Flete a negociar</option>
                              <option value="incluido">Camión incluido</option>
                            </select>

                            {editFreightMode === 'por_km' && (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min={1}
                                  value={editFreightRate}
                                  onChange={(e) => setEditFreightRate(e.target.value)}
                                  className="w-20 h-9 px-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-bold tabular-nums"
                                />
                                <span className="text-[11px] text-[#44474F]">
                                  RD$/km
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingLotId(null)}
                          className="min-h-[40px] px-4 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#44474F] cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="min-h-[40px] px-4 rounded-lg bg-[#1B3A6B] hover:bg-[#002452] text-white text-xs font-semibold cursor-pointer"
                        >
                          Guardar Cambios
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex gap-4">
                        <div className="w-24 aspect-[4/3] rounded-xl overflow-hidden bg-[#EFF6FF] shrink-0">
                          <ResilientImage
                            src={lot.imageUrl}
                            alt={lot.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs text-[#44474F] truncate">
                                {lot.municipality} · {lot.qualityGrade}
                              </p>
                              <h3 className="font-display text-base font-bold text-[#0F172A] truncate">
                                {lot.name}
                              </h3>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => startEditLot(lot)}
                                aria-label={`Editar ${lot.name}`}
                                className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-[#EFF6FF] text-[#44474F] hover:text-[#1B3A6B] flex items-center justify-center cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteLot(lot.id)}
                                aria-label={`Eliminar ${lot.name}`}
                                className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-[#FEE2E2] text-[#747780] hover:text-[#BA1A1A] flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          <p className="text-sm font-extrabold text-[#1B3A6B] tabular-nums mt-1">
                            {formatRD(lot.priceRD)}{' '}
                            <span className="font-normal text-xs text-[#44474F]">
                              / {lot.unit}
                            </span>
                          </p>
                          <p className="text-[11px] font-semibold text-[#0284C7] mt-1 flex items-center gap-1">
                            <Truck className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              {getLotLogisticsSummary(lot)}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Quick Inventory & Status Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#F1F5F9]">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onAdjustStock(lot.id, -5)}
                            aria-label="Reducir inventario en 5"
                            className="min-h-[44px] px-3 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] text-xs font-bold text-[#1B3A6B] flex items-center gap-1 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />5
                          </button>
                          <span className="text-sm font-bold text-[#0F172A] tabular-nums px-1">
                            {lot.availableQty} disp.
                          </span>
                          <button
                            type="button"
                            onClick={() => onAdjustStock(lot.id, 5)}
                            aria-label="Aumentar inventario en 5"
                            className="min-h-[44px] px-3 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] text-xs font-bold text-[#1B3A6B] flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />5
                          </button>
                        </div>

                        <select
                          value={lot.status}
                          onChange={(e) =>
                            onToggleLotStatus(
                              lot.id,
                              e.target.value as LotStatus
                            )
                          }
                          aria-label={`Estado de ${lot.name}`}
                          className="h-11 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] cursor-pointer"
                        >
                          <option value="Disponible ahora">
                            Disponible ahora
                          </option>
                          <option value="En Cosecha">En Cosecha</option>
                          <option value="Agotado">Agotado</option>
                        </select>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </section>
      </div>

      {/* Incoming Producer Orders / Dispatch Management */}
      <section
        aria-label="Pedidos recibidos sobre mis lotes"
        className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-agro-1 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <PackageCheck className="w-5 h-5 text-[#1B3A6B]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#002452]">
                Pedidos Recibidos de Mis Lotes ({incomingOrders.length})
              </h2>
              <p className="text-xs text-[#44474F]">
                Gestiona el empaque y despacho de compras hechas por comerciantes.
              </p>
            </div>
          </div>
        </div>

        {incomingOrders.length === 0 ? (
          <p className="text-sm text-[#44474F] py-4">
            Aún no hay pedidos registrados para tus lotes publicados.
          </p>
        ) : (
          <div className="divide-y divide-[#F1F5F9]">
            {incomingOrders.map((order) => {
              const myItems = order.items.filter((i) =>
                myLotIds.has(i.lotId)
              );
              const mySubtotal = myItems.reduce(
                (sum, i) => sum + i.unitPriceRD * i.quantity,
                0
              );

              const isReportingHere = incidentOrderId === order.id;
              const hasActiveIncident = Boolean(
                order.routeIncident && !order.routeIncident.resolved
              );

              return (
                <div
                  key={order.id}
                  className="py-4 first:pt-2 last:pb-0 space-y-3"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-display text-sm font-extrabold text-[#002452] tabular-nums">
                          Pedido #{order.id}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            order.stage === 'Entregado'
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : order.stage === 'En Camino'
                                ? 'bg-[#E0F2FE] text-[#0369A1]'
                                : 'bg-[#F3E8FF] text-[#6B21A8]'
                          }`}
                        >
                          {order.stage}
                        </span>
                        {hasActiveIncident && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FEE2E2] text-[#DC2626] flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            Percance activo
                          </span>
                        )}
                        <span className="text-xs text-[#44474F]">
                          {order.createdAt}
                        </span>
                      </div>

                      <p className="text-xs text-[#44474F] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                        <span>{order.destination}</span>
                      </p>

                      <div className="text-xs text-[#0F172A] font-medium pt-1">
                        {myItems.map((i) => (
                          <span key={i.lotId} className="mr-3 tabular-nums">
                            • {i.quantity} × {i.lotName} (
                            {formatRD(i.unitPriceRD * i.quantity)})
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5 shrink-0">
                      <div className="text-left md:text-right mr-2">
                        <span className="text-[11px] text-[#44474F] block">
                          Ingreso lote
                        </span>
                        <span className="font-display text-base font-extrabold text-[#15803D] tabular-nums">
                          {formatRD(mySubtotal)}
                        </span>
                      </div>

                      {order.stage !== 'Entregado' && (
                        <>
                          {hasActiveIncident ? (
                            <button
                              type="button"
                              onClick={() => onResolveRouteIncident(order.id)}
                              className="min-h-[44px] px-3.5 rounded-lg border border-[#16A34A] text-[#15803D] hover:bg-[#DCFCE7] text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Marcar percance resuelto
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setIncidentOrderId(
                                  isReportingHere ? null : order.id
                                )
                              }
                              className="min-h-[44px] px-3.5 rounded-lg border border-[#FCA5A5] text-[#DC2626] hover:bg-[#FEF2F2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Reportar percance
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onAdvanceOrderStage(order.id)}
                            className="min-h-[44px] px-4 rounded-lg bg-[#1B3A6B] hover:bg-[#002452] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
                          >
                            <Truck className="w-4 h-4" />
                            {order.stage === 'En Proceso'
                              ? 'Pasar a En Camino'
                              : 'Marcar Entregado'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Active incident preview */}
                  {hasActiveIncident && order.routeIncident && (
                    <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B] flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong>Percance notificado al comprador:</strong>{' '}
                        {order.routeIncident.title} ({order.routeIncident.location})
                      </span>
                      <span className="font-semibold">
                        {order.routeIncident.reportedAt}
                      </span>
                    </div>
                  )}

                  {/* Inline Report Route Incident Form */}
                  {isReportingHere && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!incidentTitle.trim()) return;
                        onReportRouteIncident(order.id, {
                          title: incidentTitle.trim(),
                          location:
                            incidentLocation.trim() || 'En carretera hacia destino',
                          detail:
                            incidentDetail.trim() ||
                            'Demora temporal reportada por el transportista.',
                          delayMinutes: Math.max(5, Number(incidentDelay) || 20),
                          severity: 'demora',
                        });
                        setIncidentOrderId(null);
                      }}
                      className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#991B1B] flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4" />
                          Notificar percance en ruta al comprador
                        </span>
                        <button
                          type="button"
                          onClick={() => setIncidentOrderId(null)}
                          className="text-xs font-semibold text-[#991B1B] hover:underline cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {[
                          'Demora por lluvia o tráfico en carretera',
                          'Desperfecto mecánico en el camión',
                          'Desvío o derrumbe en tramo vial',
                          'Retraso en empaque o carga en finca',
                        ].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setIncidentTitle(preset)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer border ${
                              incidentTitle === preset
                                ? 'bg-[#DC2626] text-white border-[#DC2626]'
                                : 'bg-white text-[#7F1D1D] border-[#FCA5A5]'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          required
                          value={incidentTitle}
                          onChange={(e) => setIncidentTitle(e.target.value)}
                          placeholder="Motivo del percance"
                          className="sm:col-span-2 h-10 px-3 rounded-lg bg-white border border-[#FCA5A5] text-xs font-semibold text-[#0F172A]"
                        />
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={5}
                            value={incidentDelay}
                            onChange={(e) => setIncidentDelay(e.target.value)}
                            className="w-20 h-10 px-2.5 rounded-lg bg-white border border-[#FCA5A5] text-xs font-bold tabular-nums"
                          />
                          <span className="text-[11px] text-[#7F1D1D]">
                            min demora
                          </span>
                        </div>
                      </div>

                      <input
                        type="text"
                        required
                        value={incidentLocation}
                        onChange={(e) => setIncidentLocation(e.target.value)}
                        placeholder="Tramo o ubicación (ej. Autopista Duarte Km 75)"
                        className="w-full h-10 px-3 rounded-lg bg-white border border-[#FCA5A5] text-xs text-[#0F172A]"
                      />

                      <textarea
                        rows={2}
                        value={incidentDetail}
                        onChange={(e) => setIncidentDetail(e.target.value)}
                        placeholder="Explica al comprador cómo está la carga y el tiempo estimado..."
                        className="w-full p-2.5 rounded-lg bg-white border border-[#FCA5A5] text-xs text-[#0F172A]"
                      />

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="min-h-[40px] px-4 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold cursor-pointer"
                        >
                          Enviar Alerta al Comprador
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
