import React from 'react';
import {Bell, ShoppingCart} from 'lucide-react';
import {TabId, UserRole} from '../types';
import {BrandMark} from './BrandMark';
import {PWAInstallButton} from './PWAInstallButton';

interface TopBarProps {
  activeTab: TabId;
  userRole: UserRole;
  onSelectTab: (tab: TabId) => void;
  onOpenCart: () => void;
  onOpenNotifications: () => void;
  cartCount: number;
  unreadMessages: number;
  unreadNotifications: number;
}

const BASE_NAV_ITEMS: {id: TabId; label: string}[] = [
  {id: 'mercado', label: 'Mercado'},
  {id: 'vender', label: 'Vender Lotes'},
  {id: 'mensajes', label: 'Mensajes'},
  {id: 'perfil', label: 'Perfil'},
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  userRole,
  onSelectTab,
  onOpenCart,
  onOpenNotifications,
  cartCount,
  unreadMessages,
  unreadNotifications,
}) => {
  const navItems =
    userRole === 'admin'
      ? [...BASE_NAV_ITEMS, {id: 'admin' as TabId, label: 'Admin'}]
      : BASE_NAV_ITEMS;

  return (
    <header className="sticky top-0 z-30 bg-[#1B3A6B] border-b border-[#002452] text-[#FFFFFF]">
      {/* Desktop Top Bar */}
      <div className="hidden md:flex max-w-7xl mx-auto px-6 lg:px-10 h-16 items-center justify-between gap-6">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('mercado')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#93CCFF] rounded-lg py-1 cursor-pointer"
        >
          <BrandMark className="w-10 h-9 shrink-0" />
          <span className="font-display text-lg font-extrabold tracking-tight text-[#FFFFFF]">
            De Mano en Mano
          </span>
        </button>

        {/* Zone 2: concise single-line nav links */}
        <nav className="flex items-center gap-6" aria-label="Navegación principal">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const countHint =
              item.id === 'mensajes' && unreadMessages > 0
                ? ` (${unreadMessages})`
                : '';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#93CCFF] cursor-pointer ${
                  isActive
                    ? 'text-[#93CCFF]'
                    : 'text-[#FFFFFF] hover:text-[#93CCFF]'
                }`}
              >
                {item.label}
                {countHint && (
                  <span className="tabular-nums text-[#93CCFF] font-bold">
                    {countHint}
                  </span>
                )}
                {isActive && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#93CCFF] rounded-full"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: PWA Install + Notifications + Carrito + Publicar Lote */}
        <div className="flex items-center gap-2.5 shrink-0">
          <PWAInstallButton variant="header" />

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={`Notificaciones (${unreadNotifications} sin leer)`}
            className="relative h-11 w-11 rounded-lg border border-[#93CCFF]/35 bg-[#002452] hover:bg-[#001B3D] text-[#FFFFFF] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Bell className="w-4 h-4 text-[#93CCFF]" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EA580C] text-white text-[10px] font-bold tabular-nums flex items-center justify-center leading-none">
                {unreadNotifications}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Abrir carrito de compra (${cartCount} unidades)`}
            className="h-11 px-3.5 rounded-lg border border-[#93CCFF]/35 bg-[#002452] hover:bg-[#001B3D] text-[#FFFFFF] text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4 text-[#93CCFF]" />
            <span className="tabular-nums">Carrito ({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('vender')}
            className="h-11 px-5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] active:scale-[0.98] text-[#FFFFFF] text-sm font-semibold whitespace-nowrap shrink-0 transition-all duration-150 shadow-agro-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#93CCFF]"
          >
            Publicar Lote
          </button>
        </div>
      </div>

      {/* Mobile Compact Sticky Header (52px) */}
      <div className="flex md:hidden h-[52px] px-4 items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelectTab('mercado')}
          className="flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <BrandMark className="w-9 h-8 shrink-0" />
          <span className="font-display text-base font-extrabold tracking-tight text-[#FFFFFF]">
            De Mano en Mano
          </span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={`Notificaciones (${unreadNotifications} sin leer)`}
            className="relative min-h-[44px] min-w-[44px] rounded-lg border border-[#93CCFF]/35 bg-[#002452] text-[#FFFFFF] flex items-center justify-center active:bg-[#001B3D]"
          >
            <Bell className="w-4 h-4 text-[#93CCFF]" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EA580C] text-white text-[10px] font-bold tabular-nums flex items-center justify-center leading-none">
                {unreadNotifications}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="min-h-[44px] px-3 rounded-lg border border-[#93CCFF]/35 bg-[#002452] text-[#FFFFFF] flex items-center gap-2 text-xs font-semibold whitespace-nowrap shrink-0 active:bg-[#001B3D]"
            aria-label="Abrir carrito de compra"
          >
            <ShoppingCart className="w-4 h-4 text-[#93CCFF]" />
            <span className="tabular-nums">Carrito ({cartCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
};
