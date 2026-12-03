import React, {useState} from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Handshake,
  Send,
} from 'lucide-react';
import {NegotiationThread} from '../types';
import {formatRD} from '../data/initialData';
import {ResilientImage} from './ResilientImage';

interface MensajesViewProps {
  threads: NegotiationThread[];
  activeThreadId: string;
  onSelectThread: (threadId: string) => void;
  onSendMessage: (
    threadId: string,
    text: string,
    offer?: {proposedPriceRD: number; quantity: number}
  ) => void;
  onRespondOffer: (
    threadId: string,
    messageId: string,
    decision: 'aceptada' | 'rechazada'
  ) => void;
}

export const MensajesView: React.FC<MensajesViewProps> = ({
  threads,
  activeThreadId,
  onSelectThread,
  onSendMessage,
  onRespondOffer,
}) => {
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [showCounterForm, setShowCounterForm] = useState(false);
  const [counterPrice, setCounterPrice] = useState('1320');
  const [counterQty, setCounterQty] = useState('20');

  const activeThread =
    threads.find((t) => t.id === activeThreadId) || threads[0] || null;

  const handleThreadPick = (threadId: string) => {
    onSelectThread(threadId);
    setMobileShowChat(true);
    setShowCounterForm(false);
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draftText.trim()) return;
    onSendMessage(activeThread.id, draftText.trim());
    setDraftText('');
  };

  const handleSendCounterOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread) return;
    const price = Math.max(1, Number(counterPrice) || activeThread.listPriceRD);
    const qty = Math.max(1, Number(counterQty) || 1);
    onSendMessage(
      activeThread.id,
      `Te envío una contraoferta formal para cerrar trato hoy:`,
      {proposedPriceRD: price, quantity: qty}
    );
    setShowCounterForm(false);
  };

  return (
    <div className="space-y-4 pb-24 md:pb-12">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#002452]">
          Mensajes y Negociación Directa
        </h1>
        <p className="text-sm text-[#44474F] mt-1">
          Acuerda precios por volumen y horarios de despacho directo con productores verificados.
        </p>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-agro-1 overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px]">
        {/* Conversation List */}
        <aside
          className={`md:col-span-4 border-r border-[#E2E8F0] bg-[#F8FAFC] ${
            mobileShowChat ? 'hidden md:block' : 'block'
          }`}
          aria-label="Lista de conversaciones"
        >
          <div className="p-4 border-b border-[#E2E8F0]">
            <h2 className="text-xs font-bold text-[#44474F]">
              Conversaciones ({threads.length})
            </h2>
          </div>

          <div className="divide-y divide-[#E2E8F0]">
            {threads.map((thread) => {
              const isSelected = activeThread?.id === thread.id;
              const lastMsg = thread.messages[thread.messages.length - 1];

              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => handleThreadPick(thread.id)}
                  className={`w-full p-4 text-left flex items-start gap-3 transition-colors cursor-pointer min-h-[72px] ${
                    isSelected
                      ? 'bg-[#EFF6FF]'
                      : 'bg-white hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#E2E8F0] shrink-0">
                    <ResilientImage
                      src={thread.lotImageUrl}
                      alt={thread.lotName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[#0F172A] truncate">
                        {thread.producerName}
                      </span>
                      <span className="text-[11px] text-[#747780] shrink-0">
                        {lastMsg?.timestamp}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#0284C7] truncate">
                      {thread.lotName}
                    </p>
                    <p className="text-xs text-[#44474F] truncate mt-0.5">
                      {lastMsg?.text}
                    </p>
                  </div>
                  {thread.unreadCount > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#EA580C] text-white text-[11px] font-bold tabular-nums flex items-center justify-center shrink-0">
                      {thread.unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Chat Thread */}
        <section
          className={`md:col-span-8 flex flex-col justify-between bg-white ${
            mobileShowChat ? 'flex' : 'hidden md:flex'
          }`}
          aria-label="Hilo de negociación"
        >
          {activeThread ? (
            <>
              {/* Thread Header with Lot Context */}
              <div className="p-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3 bg-white">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowChat(false)}
                    aria-label="Volver a conversaciones"
                    className="md:hidden min-h-[44px] min-w-[44px] rounded-lg hover:bg-[#F1F5F9] flex items-center justify-center text-[#1B3A6B] cursor-pointer"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-display text-base font-bold text-[#002452] truncate">
                        {activeThread.producerName}
                      </h3>
                      {activeThread.verified && (
                        <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[#44474F] truncate tabular-nums">
                      {activeThread.lotName} · Lista: {formatRD(activeThread.listPriceRD)} /{' '}
                      {activeThread.unit}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCounterPrice(
                      String(Math.round(activeThread.listPriceRD * 0.93))
                    );
                    setShowCounterForm((v) => !v);
                  }}
                  className="min-h-[44px] px-3.5 rounded-lg border-[1.5px] border-[#0284C7] text-[#0284C7] hover:bg-[#F0F9FF] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Handshake className="w-4 h-4" />
                  Contraofertar
                </button>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 p-4 sm:p-5 space-y-4 overflow-y-auto max-h-[420px] bg-[#F8FAFC]">
                {activeThread.messages.map((msg) => {
                  const isMine = msg.sender === 'yo';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isMine ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                          isMine
                            ? 'bg-[#1B3A6B] text-white'
                            : 'bg-white border border-[#E2E8F0] text-[#0F172A] shadow-agro-1'
                        }`}
                      >
                        <p>{msg.text}</p>

                        {msg.offer && (
                          <div
                            className={`mt-3 p-3 rounded-xl border ${
                              isMine
                                ? 'bg-[#002452] border-[#425E91] text-white'
                                : 'bg-[#F0F9FF] border-[#93CCFF] text-[#001D31]'
                            }`}
                          >
                            <p className="text-xs font-bold uppercase tracking-wide opacity-80">
                              Oferta Directa
                            </p>
                            <p className="font-display text-lg font-extrabold tabular-nums mt-0.5">
                              {formatRD(msg.offer.proposedPriceRD)} /{' '}
                              {msg.offer.unit}
                            </p>
                            <p className="text-xs tabular-nums mt-0.5">
                              Volumen: {msg.offer.quantity} unidades · Total:{' '}
                              <strong>
                                {formatRD(
                                  msg.offer.proposedPriceRD * msg.offer.quantity
                                )}
                              </strong>
                            </p>

                            {msg.offer.offerStatus === 'pendiente' && !isMine && (
                              <div className="mt-3 flex gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onRespondOffer(
                                      activeThread.id,
                                      msg.id,
                                      'aceptada'
                                    )
                                  }
                                  className="min-h-[40px] flex-1 px-3 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold cursor-pointer"
                                >
                                  Aceptar y Comprar
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onRespondOffer(
                                      activeThread.id,
                                      msg.id,
                                      'rechazada'
                                    )
                                  }
                                  className="min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] bg-white text-[#44474F] text-xs font-semibold cursor-pointer"
                                >
                                  Rechazar
                                </button>
                              </div>
                            )}

                            {msg.offer.offerStatus !== 'pendiente' && (
                              <p
                                className={`mt-2 text-xs font-bold ${
                                  msg.offer.offerStatus === 'aceptada'
                                    ? 'text-[#15803D]'
                                    : 'text-[#BA1A1A]'
                                }`}
                              >
                                Oferta {msg.offer.offerStatus}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                      <span className="text-[11px] text-[#747780] mt-1 px-1">
                        {msg.timestamp}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Optional Inline Counter-Offer Panel */}
              {showCounterForm && (
                <form
                  onSubmit={handleSendCounterOffer}
                  className="p-4 bg-[#F0F9FF] border-t border-[#93CCFF] flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
                >
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-[#00476E] mb-1">
                      Precio ofertado (RD$)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={counterPrice}
                      onChange={(e) => setCounterPrice(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg bg-white border border-[#93CCFF] text-sm font-bold tabular-nums"
                    />
                  </div>
                  <div className="w-full sm:w-28">
                    <label className="block text-xs font-bold text-[#00476E] mb-1">
                      Cantidad
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={counterQty}
                      onChange={(e) => setCounterQty(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg bg-white border border-[#93CCFF] text-sm font-bold tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-11 px-4 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    Enviar Oferta
                  </button>
                </form>
              )}

              {/* Message Composer */}
              <form
                onSubmit={handleSendText}
                className="p-3 sm:p-4 border-t border-[#E2E8F0] bg-white flex items-center gap-2.5"
              >
                <input
                  type="text"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder="Escribe al productor sobre entrega o precio..."
                  aria-label="Escribir mensaje"
                  className="flex-1 h-12 px-4 rounded-lg bg-[#F8FAFC] border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                />
                <button
                  type="submit"
                  className="min-h-[48px] px-4 sm:px-5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold flex items-center gap-2 shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">Enviar</span>
                </button>
              </form>
            </>
          ) : (
            <div className="p-10 text-center text-sm text-[#44474F]">
              Selecciona una conversación para ver los detalles de la negociación.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
