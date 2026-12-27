import React from 'react';
import {
  Compass,
  CalendarCheck2,
  MessageSquare,
  User,
  Home,
  Plus,
  LogIn,
} from 'lucide-react';
import type { AppLanguage, MainTab, UserRole } from '../types/roomee';
import { t } from '../utils/i18n';
import { RoomeeLogo } from './RoomeeLogo';

interface BottomDockProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  bookingsBadge: number;
  inboxBadge: number;
  language: AppLanguage;
  userName?: string | null;
  userEmail?: string | null;
  userRole?: UserRole | null;
  isSignedIn?: boolean;
  onOpenAuth?: () => void;
  onOpenAddProperty?: () => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  activeTab,
  onSelectTab,
  bookingsBadge,
  inboxBadge,
  language,
  userName,
  userEmail,
  userRole,
  isSignedIn = false,
  onOpenAuth,
  onOpenAddProperty,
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

  const isHostOrAdmin = userRole === 'Room Lister' || userRole === 'Admin';
  const avatarInitial = (userName || userEmail || 'R')[0].toUpperCase();

  return (
    <>
      {/* Desktop / Large Screen Glass Sidebar (lg+) */}
      <aside
        aria-label="Primary navigation"
        className="hidden lg:flex w-[248px] xl:w-[264px] shrink-0 h-full p-4 pr-0 z-30"
      >
        <div className="w-full h-full rounded-[28px] glass-dock flex flex-col p-4">
          {/* Brand Header */}
          <button
            type="button"
            onClick={() => onSelectTab('explore')}
            className="flex items-center gap-3 px-2 py-1.5 mb-6 text-left cursor-pointer group"
          >
            <RoomeeLogo size={38} radius={12} />
            <div className="min-w-0">
              <div className="font-display text-[21px] font-bold tracking-tight text-[var(--text-primary)] leading-none">
                Rumly
              </div>
              <div className="text-[11px] font-ui font-medium text-[var(--text-secondary)] mt-0.5 truncate">
                Curated stays &amp; rooms
              </div>
            </div>
          </button>

          {/* Navigation Links */}
          <nav className="flex-1 space-y-1.5">
            {items.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full h-[46px] px-3.5 rounded-[18px] flex items-center justify-between gap-3 cursor-pointer transition-all duration-200 border ${
                    active
                      ? 'liquid-active-tab'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/25 dark:hover:bg-white/8'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-[19px] h-[19px] shrink-0 transition-transform duration-200 ${
                        active ? 'scale-105 stroke-[2.3]' : 'stroke-[1.9]'
                      }`}
                    />
                    <span className="font-ui text-[14px] font-semibold tracking-tight truncate">
                      {item.label}
                    </span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-[var(--accent)] text-[var(--on-accent)] text-[11px] font-ui font-bold flex items-center justify-center tabular-nums shadow-sm shrink-0">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Host CTA & Account Footer */}
          <div className="pt-4 mt-4 border-t border-black/8 dark:border-white/10 space-y-2.5">
            {isHostOrAdmin && onOpenAddProperty && (
              <button
                type="button"
                onClick={onOpenAddProperty}
                className="w-full h-11 px-4 rounded-[18px] bg-[var(--accent)] text-[var(--on-accent)] font-ui text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-md hover:opacity-95 transition"
              >
                <span className="relative flex items-center">
                  <Home className="w-4 h-4" />
                  <Plus className="w-2.5 h-2.5 absolute -top-1 -right-1.5 stroke-[3]" />
                </span>
                <span>{t(language, 'listNewStay')}</span>
              </button>
            )}

            {isSignedIn ? (
              <button
                type="button"
                onClick={() => onSelectTab('profile')}
                className="w-full p-2.5 rounded-[18px] glass-surface flex items-center gap-2.5 text-left cursor-pointer hover:opacity-95 transition"
              >
                <div className="w-9 h-9 rounded-full bg-[var(--accent-container)] text-[var(--on-accent-container)] flex items-center justify-center shrink-0 font-display text-sm font-bold">
                  {avatarInitial}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-ui text-xs font-bold text-[var(--text-primary)] truncate">
                    {userName || userEmail || 'Rumly User'}
                  </div>
                  <div className="font-ui text-[11px] text-[var(--text-secondary)] truncate">
                    {userRole || 'Room Finder'}
                  </div>
                </div>
              </button>
            ) : (
              onOpenAuth && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="w-full h-11 px-4 rounded-[18px] bg-[var(--accent)] text-[var(--on-accent)] font-ui text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-md hover:opacity-95 transition"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t(language, 'signIn')}</span>
                </button>
              )
            )}
          </div>
        </div>
      </aside>

      {/* Mobile & Tablet Floating Bottom Dock (< lg) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 pointer-events-none px-4 pb-4 pt-6 flex justify-center">
        {/* Ultra-subtle bottom fade scrim so scrolling content visibly refracts through the dock */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
          style={{
            background:
              'linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--bg-bot) 18%, transparent) 100%)',
          }}
        />
        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto relative w-full max-w-[460px] h-[66px] rounded-[34px] glass-dock px-2 grid grid-cols-4 items-center gap-1"
        >
          {items.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`relative h-[50px] rounded-[26px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all duration-200 border ${
                  active
                    ? 'liquid-active-tab'
                    : 'border-transparent bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
    </>
  );
};
