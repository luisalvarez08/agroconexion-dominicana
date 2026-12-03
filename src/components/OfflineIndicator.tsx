import React from 'react';
import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

interface OfflineIndicatorProps {
  onOpenOfflineScreen?: () => void;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({
  onOpenOfflineScreen,
}) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-[#FFF7ED] border-b border-[#FDBA74] text-[#9A3412]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-2 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold">
        <div className="flex items-center gap-2">
          <WifiOff className="w-4 h-4 text-[#EA580C] shrink-0" />
          <span>
            Sin conexión a internet · Mostrando datos disponibles en este dispositivo.
          </span>
        </div>
        {onOpenOfflineScreen && (
          <button
            type="button"
            onClick={onOpenOfflineScreen}
            className="text-xs font-bold text-[#EA580C] hover:underline whitespace-nowrap cursor-pointer"
          >
            Estado sin conexión →
          </button>
        )}
      </div>
    </div>
  );
};
