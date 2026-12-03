import React from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  MessageSquare,
  PackageCheck,
  X,
} from 'lucide-react';
import {AppNotification} from '../types';

interface NotificationsDrawerProps {
  isOpen: boolean;
  notifications: AppNotification[];
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigateFromNotification: (notif: AppNotification) => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  isOpen,
  notifications,
  onClose,
  onMarkRead,
  onMarkAllRead,
  onNavigateFromNotification,
}) => {
  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const renderIcon = (category: AppNotification['category']) => {
    if (category === 'percance') {
      return <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" />;
    }
    if (category === 'pedido') {
      return <PackageCheck className="w-4 h-4 text-[#16A34A] shrink-0" />;
    }
    if (category === 'oferta') {
      return <MessageSquare className="w-4 h-4 text-[#0284C7] shrink-0" />;
    }
    return <Bell className="w-4 h-4 text-[#1B3A6B] shrink-0" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Centro de notificaciones"
    >
      <div className="bg-white w-full max-w-md h-full flex flex-col shadow-agro-3 border-l border-[#E2E8F0]">
        <div className="px-5 py-4 bg-[#1B3A6B] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#93CCFF]" />
            <div>
              <h2 className="font-display text-base font-bold">Notificaciones</h2>
              <p className="text-xs text-[#DAE2FD]">
                {unreadCount > 0
                  ? `${unreadCount} sin leer`
                  : 'Estás al día con tus pedidos y rutas'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar notificaciones"
            className="w-10 h-10 rounded-lg hover:bg-[#002452] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {unreadCount > 0 && (
          <div className="px-5 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex justify-end">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs font-bold text-[#0284C7] hover:underline flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Marcar todas como leídas
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-[#F1F5F9]">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#44474F]">
              No tienes notificaciones registradas todavía.
            </div>
          ) : (
            notifications.map((notif) => (
              <button
                key={notif.id}
                type="button"
                onClick={() => {
                  onMarkRead(notif.id);
                  onNavigateFromNotification(notif);
                }}
                className={`w-full text-left px-5 py-4 flex items-start gap-3 transition-colors hover:bg-[#F8FAFC] cursor-pointer ${
                  notif.isRead ? 'bg-white' : 'bg-[#EFF6FF]/60'
                }`}
              >
                <div className="mt-0.5">{renderIcon(notif.category)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#0F172A] truncate">
                      {notif.title}
                    </p>
                    {!notif.isRead && (
                      <span className="w-2 h-2 rounded-full bg-[#EA580C] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-[#44474F] mt-1 leading-relaxed">
                    {notif.body}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
