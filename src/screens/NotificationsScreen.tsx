import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CalendarCheck2,
  CheckCheck,
  Home,
  Megaphone,
  MessageSquare,
  Trash2,
} from 'lucide-react';
import { useRoomee } from '../context/RoomeeContext';
import type { AppNotification, NotificationCategory } from '../types/roomee';
import { formatRelativeTime } from '../utils/helpers';
import { t } from '../utils/i18n';

interface NotificationsScreenProps {
  onClose: () => void;
  onSelectNotification: (notif: AppNotification) => void;
}

const CATEGORIES: Array<'All' | NotificationCategory> = [
  'All',
  'Bookings',
  'Messages',
  'New Stays',
  'Updates',
];

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({
  onClose,
  onSelectNotification,
}) => {
  const {
    notifications,
    markAllNotificationsRead,
    clearAllNotifications,
    markNotificationRead,
    language,
  } = useRoomee();

  const [category, setCategory] = useState<'All' | NotificationCategory>('All');

  const filtered = useMemo(() => {
    if (category === 'All') return notifications;
    return notifications.filter((n) => n.category === category);
  }, [notifications, category]);

  const iconForCategory = (cat: NotificationCategory) => {
    if (cat === 'Bookings') return <CalendarCheck2 className="w-4 h-4 text-[var(--accent)]" />;
    if (cat === 'Messages') return <MessageSquare className="w-4 h-4 text-[var(--verified-fg)]" />;
    if (cat === 'New Stays') return <Home className="w-4 h-4 text-[var(--secondary-accent)]" />;
    return <Megaphone className="w-4 h-4 text-[var(--pending-fg)]" />;
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-center roomee-canvas-bg">
      <div className="w-full max-w-[860px] h-full flex flex-col sm:px-4">
        {/* Header: Back button, "Updates & Alerts", icon-only DoneAll + DeleteSweep */}
        <div className="px-4 pt-5 pb-3 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={onClose}
              aria-label="Back"
              className="w-10 h-10 rounded-full glass-surface flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-display text-xl font-bold truncate">
              {t(language, 'updatesAndAlerts')}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={markAllNotificationsRead}
              aria-label="Mark all read"
              title="Mark all read"
              className="w-10 h-10 rounded-full glass-surface flex items-center justify-center text-[var(--accent)] cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
            </button>
            <button
              onClick={clearAllNotifications}
              aria-label="Clear all"
              title="Clear all"
              className="w-10 h-10 rounded-full glass-surface flex items-center justify-center text-[var(--rejected-fg)] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="px-4 pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`h-[34px] px-3.5 rounded-[20px] font-ui text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition ${
                category === c
                  ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                  : 'glass-surface text-[var(--text-primary)]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto px-4 pb-8 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="glass-surface rounded-[24px] p-8 text-center mt-4">
              <Bell className="w-10 h-10 mx-auto mb-2.5 text-[var(--accent)] opacity-70" />
              <h3 className="font-display text-base font-bold mb-1">
                All caught up
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                New booking passes, messages, and announcements will appear here.
              </p>
            </div>
          ) : (
            filtered.map((notif) => (
              <button
                key={notif.id}
                onClick={() => {
                  markNotificationRead(notif.id);
                  onSelectNotification(notif);
                }}
                className={`w-full text-left p-4 rounded-[22px] glass-surface flex items-start gap-3 cursor-pointer transition ${
                  !notif.read ? 'ring-1 ring-[var(--accent)]/40 bg-[var(--glass-elevated)]' : 'opacity-85'
                }`}
              >
                <div className="w-10 h-10 rounded-full glass-elevated flex items-center justify-center shrink-0 mt-0.5">
                  {iconForCategory(notif.category)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold truncate">
                      {notif.title}
                    </span>
                    <span className="text-[11px] text-[var(--text-secondary)] shrink-0">
                      {formatRelativeTime(notif.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 line-clamp-2">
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
