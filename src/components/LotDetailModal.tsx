import React, {useState} from 'react';
import {
  CheckCircle2,
  MapPin,
  MessageSquare,
  Minus,
  Plus,
  Truck,
  X,
} from 'lucide-react';
import {HarvestLot} from '../types';
import {formatRD} from '../data/initialData';
import {getLotLogisticsSummary} from '../utils/cartGrouping';
import {ResilientImage} from './ResilientImage';

interface LotDetailModalProps {
  lot: HarvestLot;
  onClose: () => void;
  onAddToCart: (lot: HarvestLot, quantity: number) => void;
  onSendOffer: (
    lot: HarvestLot,
    proposedPriceRD: number,
    quantity: number,
    note: string
  ) => void;
}

export const LotDetailModal: React.FC<LotDetailModalProps> = ({
  lot,
  onClose,
  onAddToCart,
  onSendOffer,
}) => {
  const isSoldOut = lot.status === 'Agotado' || lot.availableQty <= 0;
  const initialQty = Math.min(lot.minOrderQty, Math.max(1, lot.availableQty));

  const [quantity, setQuantity] = useState<number>(initialQty);
  const [showOfferForm, setShowOfferForm] = useState<boolean>(false);
  const [offerPrice, setOfferPrice] = useState<number>(
    Math.round(lot.priceRD * 0.92)
  );
  const [offerNote, setOfferNote] = useState<string>(
    'Me interesa este volumen con retiro o entrega esta semana.'
  );

  const subtotal = quantity * lot.priceRD;

  const handleDecrement = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleIncrement = () => {
    setQuantity((prev) => Math.min(Math.max(1, lot.availableQty), prev + 1));
  };

  const handleOfferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (offerPrice <= 0) return;
    onSendOffer(lot, offerPrice, quantity, offerNote.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lot-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-4xl max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl md:rounded-2xl shadow-agro-3 border border-[#E2E8F0]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="md:hidden pt-3 pb-1 flex justify-center">
          <span className="w-10 h-1.5 rounded-full bg-[#CBD5E1]" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="px-5 py-3.5 md:px-7 md:py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#44474F] truncate">
            <MapPin className="w-4 h-4 text-[#0284C7] shrink-0" />
            <span className="truncate">{lot.municipality}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{lot.cooperativeName}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalles del lote"
            className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-[#F1F5F9] flex items-center justify-center text-[#44474F] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body: 2-Column Contiguous Purchase Module */}
        <div className="p-5 md:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8">
          {/* Left: Media + Provenance */}
          <div className="md:col-span-6 space-y-4">
            <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#F1F5F9] border border-[#E2E8F0]">
              <ResilientImage
                src={lot.imageUrl}
                alt={lot.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#44474F]">Productor</span>
                <span className="font-semibold text-[#0F172A] flex items-center gap-1.5">
                  {lot.producerName}
                  {lot.verified && (
                    <CheckCircle2
                      className="w-4 h-4 text-[#16A34A]"
                      aria-label="Verificado"
                    />
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#44474F]">Calidad</span>
                <span className="font-semibold text-[#0F172A]">
                  {lot.qualityGrade}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#44474F]">Cosecha</span>
                <span className="font-semibold text-[#0F172A]">
                  {lot.harvestDate}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#44474F]">Pedido mínimo</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {lot.minOrderQty} {lot.unit}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
                <span className="text-[#44474F] flex items-center gap-1 shrink-0">
                  <Truck className="w-3.5 h-3.5 text-[#0284C7]" />
                  Transporte
                </span>
                <span className="font-semibold text-[#002452] text-right">
                  {getLotLogisticsSummary(lot)}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Contiguous Purchase & Offer Controls */}
          <div className="md:col-span-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold text-[#15803D]">
                  {lot.status} · {lot.availableQty} disponibles
                </p>
                <h2
                  id="lot-detail-title"
                  className="mt-1 font-display text-2xl font-extrabold text-[#002452] leading-tight"
                >
                  {lot.name}
                </h2>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="font-display text-3xl font-extrabold text-[#1B3A6B] tabular-nums">
                  {formatRD(lot.priceRD)}
                </span>
                <span className="text-sm text-[#44474F]">/ {lot.unit}</span>
              </div>

              <p className="text-sm text-[#44474F] leading-relaxed">
                {lot.description}
              </p>

              {/* Quantity Stepper */}
              <div className="pt-2 space-y-2">
                <label className="block text-sm font-semibold text-[#0F172A]">
                  Cantidad a solicitar ({lot.unit})
                </label>
                <div className="flex items-center justify-between gap-4 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl p-2">
                  <button
                    type="button"
                    onClick={handleDecrement}
                    disabled={quantity <= 1 || isSoldOut}
                    aria-label="Disminuir cantidad"
                    className="w-12 h-12 rounded-lg bg-white border border-[#CBD5E1] flex items-center justify-center text-[#1B3A6B] hover:bg-[#EFF6FF] disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-5 h-5" />
                  </button>

                  <div className="text-center">
                    <span className="font-display text-xl font-extrabold text-[#0F172A] tabular-nums">
                      {quantity}
                    </span>
                    <p className="text-xs text-[#44474F] tabular-nums">
                      Subtotal: <strong className="text-[#002452]">{formatRD(subtotal)}</strong>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleIncrement}
                    disabled={quantity >= lot.availableQty || isSoldOut}
                    aria-label="Aumentar cantidad"
                    className="w-12 h-12 rounded-lg bg-white border border-[#CBD5E1] flex items-center justify-center text-[#1B3A6B] hover:bg-[#EFF6FF] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Optional Direct Offer Form */}
              {showOfferForm && (
                <form
                  onSubmit={handleOfferSubmit}
                  className="p-4 rounded-xl bg-[#F0F9FF] border border-[#93CCFF] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#00476E]">
                      Proponer oferta al productor
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowOfferForm(false)}
                      className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Tu oferta por unidad (RD$)
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={offerPrice}
                        onChange={(e) => setOfferPrice(Number(e.target.value))}
                        className="w-full h-12 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm font-bold tabular-nums text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                      />
                    </div>
                    <div className="flex flex-col justify-end">
                      <p className="text-xs text-[#44474F] tabular-nums">
                        Total ofertado ({quantity} uds):
                      </p>
                      <p className="text-base font-extrabold text-[#002452] tabular-nums">
                        {formatRD((offerPrice || 0) * quantity)}
                      </p>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Mensaje para {lot.producerName}
                    </label>
                    <input
                      type="text"
                      value={offerNote}
                      onChange={(e) => setOfferNote(e.target.value)}
                      className="w-full h-12 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full min-h-[48px] rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-semibold cursor-pointer transition-colors"
                  >
                    Enviar Oferta a Mensajes
                  </button>
                </form>
              )}
            </div>

            {/* Primary & Secondary Action Buttons */}
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={isSoldOut}
                onClick={() => onAddToCart(lot, quantity)}
                className="w-full min-h-[48px] px-5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] active:scale-[0.98] disabled:bg-[#E2E8F0] disabled:text-[#6B7280] text-white text-base font-semibold transition-all cursor-pointer disabled:cursor-not-allowed"
              >
                {isSoldOut
                  ? 'Lote Agotado'
                  : `Comprar Ahora · ${formatRD(subtotal)}`}
              </button>

              {!showOfferForm && !isSoldOut && (
                <button
                  type="button"
                  onClick={() => setShowOfferForm(true)}
                  className="w-full min-h-[48px] px-5 rounded-lg border-[1.5px] border-[#0284C7] bg-white text-[#0284C7] hover:bg-[#F0F9FF] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  Hacer Oferta / Negociar Precio
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
