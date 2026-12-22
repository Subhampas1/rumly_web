import React from 'react';
import { Compass, CalendarCheck2, MessageSquare, User } from 'lucide-react';
import type { AppLanguage, MainTab } from '../types/roomee';
import { t } from '../utils/i18n';

interface BottomDockProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  bookingsBadge: number;
  inboxBadge: number;
  language: AppLanguage;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  activeTab,
  onSelectTab,
  bookingsBadge,
  inboxBadge,
  language,
}) => {
  const items: Array<{
    id: MainTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'explore', label: t(language, 'explore'), icon: Compass },
    { id: 'bookings', label: t(language, 'bookings'), icon: CalendarCheck2, badge: bookingsBadge },
    { id: 'inbox', label: t(language, 'inbox'), icon: MessageSquare, badge: inboxBadge },
    { id: 'profile', label: t(language, 'profile'), icon: User },
  ];

  return (
    <div className="fixed bottom-0 inset-x-0 z-30 pointer-events-none px-4 pb-4 pt-6 flex justify-center">
      {/* Bottom fade scrim */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
        style={{
          background:
            'linear-gradient(180deg, transparent 0%, var(--bg-bot) 88%)',
        }}
      />
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto relative w-full max-w-[460px] h-[66px] rounded-[32px] glass-dock px-2 grid grid-cols-4 items-center"
      >
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`relative h-[50px] rounded-[24px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all duration-200 ${
                active
                  ? 'bg-[var(--accent-container)] text-[var(--on-accent-container)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <div className="relative">
                <Icon
                  className={`w-[20px] h-[20px] transition-transform duration-200 ${
                    active ? 'scale-105 stroke-[2.3]' : 'stroke-[1.9]'
                  }`}
                />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[var(--accent)] text-[var(--on-accent)] text-[10px] font-ui font-bold flex items-center justify-center tabular-nums shadow">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </div>
              <span className="font-ui text-[11px] font-semibold tracking-tight leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
