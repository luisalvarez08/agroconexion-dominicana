import React from 'react';
import {RefreshCw, Store, WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {BRAND_LOGO_URL} from './BrandMark';

interface OfflineViewProps {
  cachedLotsCount: number;
  onRetry: () => void;
  onGoToMarket: () => void;
}

export const OfflineView: React.FC<OfflineViewProps> = ({
  cachedLotsCount,
  onRetry,
  onGoToMarket,
}) => {
  const isOnline = useOnlineStatus();

  return (
    <div className="py-10 px-4 max-w-lg mx-auto text-center space-y-6">
      <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-[#FFF7ED] border border-[#FDBA74] text-[#EA580C] mx-auto">
        <WifiOff className="w-9 h-9" />
      </div>

      <div className="space-y-2">
        <img
          src={BRAND_LOGO_URL}
          alt="De Mano en Mano"
          className="w-24 h-auto mx-auto rounded-xl border border-[#E2E8F0]"
        />
        <h1 className="font-display text-2xl font-extrabold text-[#002452]">
          {isOnline ? 'Conexión restablecida' : 'Modo sin conexión'}
        </h1>
        <p className="text-sm text-[#44474F] leading-relaxed">
          {isOnline
            ? 'Ya cuentas con acceso a internet. Puedes volver al mercado para sincronizar lotes y pedidos.'
            : `No detectamos conexión en este momento. Tienes ${cachedLotsCount} lotes guardados localmente para consulta rápida; las compras nuevas y mensajes se sincronizarán al recuperar señal.`}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[48px] px-5 rounded-lg bg-[#1B3A6B] hover:bg-[#002452] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Reintentar conexión
        </button>
        <button
          type="button"
          onClick={onGoToMarket}
          className="min-h-[48px] px-5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[#1B3A6B] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Store className="w-4 h-4" />
          Ver catálogo disponible
        </button>
      </div>
    </div>
  );
};
