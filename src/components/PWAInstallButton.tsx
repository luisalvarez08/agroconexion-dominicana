import React, {useState} from 'react';
import {Download, Share, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
}) => {
  const {isInstallable, isInstalled, triggerInstall} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || !isInstallable) {
    return null;
  }

  const handleClick = async () => {
    const result = await triggerInstall();
    if (result === 'ios_guide') {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={handleClick}
          className="min-h-[40px] px-3 rounded-lg border border-[#93CCFF]/35 bg-[#002452] hover:bg-[#001B3D] text-[#FFFFFF] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          title="Instalar De Mano en Mano en este dispositivo"
        >
          <Download className="w-3.5 h-3.5 text-[#93CCFF]" />
          <span className="hidden lg:inline">Instalar App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full min-h-[44px] px-4 rounded-xl bg-[#1B3A6B] hover:bg-[#002452] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Download className="w-4 h-4 text-[#93CCFF]" />
          <span>Instalar aplicación en este dispositivo</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Instrucciones de instalación en iPhone o iPad"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-sm w-full p-5 shadow-agro-3 space-y-3 text-[#0F172A]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#002452]">
                Instalar en iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-9 h-9 rounded-lg hover:bg-[#F1F5F9] flex items-center justify-center text-[#44474F] cursor-pointer"
                aria-label="Cerrar instrucciones"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-[#44474F] leading-relaxed">
              Para usar <strong>De Mano en Mano</strong> en pantalla completa:
            </p>
            <ol className="text-xs sm:text-sm text-[#0F172A] space-y-2 list-decimal pl-4">
              <li>
                Toca el botón{' '}
                <span className="inline-flex items-center gap-1 font-bold text-[#0284C7]">
                  <Share className="w-3.5 h-3.5" /> Compartir
                </span>{' '}
                en la barra de Safari.
              </li>
              <li>
                Selecciona <strong>&ldquo;Agregar a inicio&rdquo;</strong>.
              </li>
              <li>Confirma tocando <strong>Agregar</strong>.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[44px] rounded-lg bg-[#1B3A6B] text-white text-sm font-semibold cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
