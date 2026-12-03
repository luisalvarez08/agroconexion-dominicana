import React from 'react';
import {
  MessageSquare,
  PlusCircle,
  ShieldCheck,
  Store,
  UserCircle,
} from 'lucide-react';
import {TabId, UserRole} from '../types';

interface BottomNavProps {
  activeTab: TabId;
  userRole: UserRole;
  onSelectTab: (tab: TabId) => void;
  unreadMessages: number;
}

const BASE_TABS: {
  id: TabId;
  label: string;
  Icon: React.ComponentType<{className?: string}>;
}[] = [
  {id: 'mercado', label: 'Mercado', Icon: Store},
  {id: 'vender', label: 'Vender', Icon: PlusCircle},
  {id: 'mensajes', label: 'Mensajes', Icon: MessageSquare},
  {id: 'perfil', label: 'Perfil', Icon: UserCircle},
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  userRole,
  onSelectTab,
  unreadMessages,
}) => {
  const tabs =
    userRole === 'admin'
      ? [...BASE_TABS, {id: 'admin' as TabId, label: 'Admin', Icon: ShieldCheck}]
      : BASE_TABS;

  return (
    <nav
      className={`md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] shadow-agro-2 grid ${
        tabs.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
      } items-center`}
      aria-label="Menú inferior"
    >
      {tabs.map(({id, label, Icon}) => {
        const isActive = activeTab === id;
        const badgeCount = id === 'mensajes' ? unreadMessages : 0;

        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTab(id)}
            className={`relative h-full min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 ${
              isActive ? 'text-[#0284C7]' : 'text-[#44474F]'
            }`}
          >
            {isActive && (
              <span
                className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-[#0284C7] rounded-full"
                aria-hidden="true"
              />
            )}
            <div className="relative flex items-center justify-center">
              <Icon className="w-[22px] h-[22px]" />
              {badgeCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EA580C] text-white text-[10px] font-bold tabular-nums flex items-center justify-center leading-none">
                  {badgeCount}
                </span>
              )}
            </div>
            <span className="text-[11px] font-semibold tracking-tight leading-none mt-0.5">
              {label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
