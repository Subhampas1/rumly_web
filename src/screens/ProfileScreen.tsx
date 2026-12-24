import React, { useState } from 'react';
import {
  Bell,
  CalendarCheck2,
  ChevronRight,
  Edit3,
  FileText,
  Globe,
  Heart,
  HelpCircle,
  Home,
  LogOut,
  Moon,
  Shield,
  Sun,
  Monitor,
  User as UserIcon,
} from 'lucide-react';
import { useRoomee } from '../context/RoomeeContext';
import type { ThemeMode } from '../types/roomee';
import { GlassBottomSheet } from '../components/GlassBottomSheet';
import { t } from '../utils/i18n';

interface ProfileScreenProps {
  onOpenAuth: () => void;
  onGoBookings: () => void;
  onGoSavedExplore: () => void;
  onOpenAddProperty: () => void;
  onOpenAdmin: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  onOpenAuth,
  onGoBookings,
  onGoSavedExplore,
  onOpenAddProperty,
  onOpenAdmin,
}) => {
  const {
    firebaseUser,
    userProfile,
    savedIds,
    themeMode,
    setThemeMode,
    language,
    setLanguage,
    notificationPrefs,
    setNotificationPrefs,
    signOutUser,
    updateUserProfile,
  } = useRoomee();

  const [editOpen, setEditOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [university, setUniversity] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);

  const openEdit = () => {
    setName(userProfile?.name || firebaseUser?.displayName || '');
    setPhone(userProfile?.phone || '');
    setUniversity(userProfile?.universityOrWorkplace || '');
    setBio(userProfile?.bio || '');
    setEditOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateUserProfile({
        name: name.trim(),
        phone: phone.trim(),
        universityOrWorkplace: university.trim(),
        bio: bio.trim(),
      });
      setEditOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const isHostOrAdmin =
    userProfile?.role === 'Room Lister' || userProfile?.role === 'Admin';
  const isAdmin = userProfile?.role === 'Admin';

  return (
    <div className="h-full overflow-y-auto no-scrollbar pb-28 lg:pb-10 px-4 sm:px-6 lg:px-10 pt-5 max-w-[1040px] mx-auto space-y-4">
      <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight">
        {t(language, 'profile')}
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
        <div className="space-y-4">
          {/* User Card */}
          {firebaseUser ? (
            <div className="glass-elevated rounded-[24px] p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-14 h-14 rounded-full bg-[var(--accent-container)] text-[var(--on-accent-container)] flex items-center justify-center shrink-0 font-display text-xl font-bold">
                  {(userProfile?.name || firebaseUser.email || 'R')[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-bold truncate">
                      {userProfile?.name || firebaseUser.displayName || 'Rumly User'}
                    </h2>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] truncate">
                    {firebaseUser.email}
                  </p>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-[var(--accent-container)] text-[var(--on-accent-container)] font-ui text-[11px] font-semibold">
                    {userProfile?.role || 'Room Finder'}
                  </span>
                </div>
              </div>
              <button
                onClick={openEdit}
                aria-label="Edit profile"
                className="w-10 h-10 rounded-full glass-surface flex items-center justify-center text-[var(--accent)] shrink-0 cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="glass-elevated rounded-[24px] p-5 text-center">
              <div className="w-12 h-12 rounded-full mx-auto mb-3 bg-[var(--accent-container)] text-[var(--on-accent-container)] flex items-center justify-center">
                <UserIcon className="w-6 h-6" />
              </div>
              <h2 className="font-display text-lg font-bold mb-1">Sign in to Rumly</h2>
              <p className="text-xs text-[var(--text-secondary)] mb-4">
                Save favorite stays, book visits, and message verified hosts.
              </p>
              <button
                onClick={onOpenAuth}
                className="w-full h-11 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-sm font-semibold cursor-pointer"
              >
                {t(language, 'signIn')}
              </button>
            </div>
          )}

          {/* Quick Actions */}
          <div className="glass-surface rounded-[24px] divide-y divide-black/5 dark:divide-white/10 overflow-hidden">
            <button
              onClick={onGoSavedExplore}
              className="w-full px-4 py-3.5 flex items-center justify-between cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition"
            >
              <div className="flex items-center gap-3">
                <Heart className="w-4 h-4 text-[var(--favorite-rose)]" />
                <span className="font-ui text-sm font-semibold">Saved Stays</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-ui font-bold text-[var(--text-secondary)] tabular-nums">
                <span>{savedIds.length}</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </button>

            <button
              onClick={onGoBookings}
              className="w-full px-4 py-3.5 flex items-center justify-between cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition"
            >
              <div className="flex items-center gap-3">
                <CalendarCheck2 className="w-4 h-4 text-[var(--accent)]" />
                <span className="font-ui text-sm font-semibold">
                  {t(language, 'myBookings')}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--text-secondary)]" />
            </button>

            {isHostOrAdmin && (
              <button
                onClick={onOpenAddProperty}
                className="w-full px-4 py-3.5 flex items-center justify-between cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition"
              >
                <div className="flex items-center gap-3">
                  <Home className="w-4 h-4 text-[var(--verified-fg)]" />
                  <span className="font-ui text-sm font-semibold">
                    {t(language, 'listNewStay')}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--text-secondary)]" />
              </button>
            )}

            {isAdmin && (
              <button
                onClick={onOpenAdmin}
                className="w-full px-4 py-3.5 flex items-center justify-between cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition"
              >
                <div className="flex items-center gap-3">
                  <Shield className="w-4 h-4 text-[var(--pending-fg)]" />
                  <span className="font-ui text-sm font-semibold">
                    {t(language, 'adminDashboard')}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--text-secondary)]" />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {/* Appearance & Language */}
          <div className="glass-surface rounded-[24px] p-4 space-y-4">
            <div>
              <label className="block font-ui text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                {t(language, 'appearance')}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'auto', label: 'Auto', icon: Monitor },
                    { id: 'light', label: 'Light', icon: Sun },
                    { id: 'dark', label: 'Dark', icon: Moon },
                  ] as Array<{ id: ThemeMode; label: string; icon: React.FC<{ className?: string }> }>
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = themeMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => setThemeMode(opt.id)}
                      className={`h-10 rounded-[18px] font-ui text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                        active
                          ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                          : 'glass-elevated text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-ui text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                {t(language, 'language')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'en', label: 'English' },
                    { id: 'hi', label: 'हिन्दी (Hindi)' },
                  ] as const
                ).map((l) => (
                  <button
                    key={l.id}
                    onClick={() => setLanguage(l.id)}
                    className={`h-10 rounded-[18px] font-ui text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                      language === l.id
                        ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                        : 'glass-elevated text-[var(--text-primary)]'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Notification Preferences */}
          <div className="glass-surface rounded-[24px] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[var(--accent)]" />
              <span className="font-ui text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                {t(language, 'notifications')}
              </span>
            </div>
            {(
              [
                { key: 'bookings', label: 'Booking & Visit Updates' },
                { key: 'messages', label: 'Chat Messages' },
                { key: 'newStays', label: 'New Verified Stays' },
                { key: 'updates', label: 'Platform Announcements' },
              ] as const
            ).map((item) => {
              const enabled = notificationPrefs[item.key];
              return (
                <div key={item.key} className="flex items-center justify-between py-1">
                  <span className="text-sm font-medium">{item.label}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setNotificationPrefs((p) => ({ ...p, [item.key]: !p[item.key] }))
                    }
                    aria-pressed={enabled}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                      enabled ? 'bg-[var(--accent)]' : 'bg-slate-400/40'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Support & Legal */}
          <div className="glass-surface rounded-[24px] divide-y divide-black/5 dark:divide-white/10 overflow-hidden">
            <button
              onClick={() => setHelpOpen(true)}
              className="w-full px-4 py-3.5 flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <HelpCircle className="w-4 h-4 text-[var(--accent)]" />
                <span className="font-ui text-sm font-semibold">
                  {t(language, 'helpSupport')}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--text-secondary)]" />
            </button>
            <button
              onClick={() => setTermsOpen(true)}
              className="w-full px-4 py-3.5 flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <FileText className="w-4 h-4 text-[var(--text-secondary)]" />
                <span className="font-ui text-sm font-semibold">
                  {t(language, 'termsPrivacy')}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--text-secondary)]" />
            </button>
          </div>
        </div>
      </div>

      {firebaseUser && (
        <button
          onClick={signOutUser}
          className="w-full h-12 rounded-full bg-[var(--rejected-bg)] text-[var(--rejected-fg)] font-ui text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          {t(language, 'signOut')}
        </button>
      )}

      {/* Edit Profile Sheet */}
      <GlassBottomSheet open={editOpen} onClose={() => setEditOpen(false)} title="Edit Profile">
        <form onSubmit={handleSaveProfile} className="space-y-3.5">
          <div>
            <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-[16px] glass-surface text-sm outline-none"
            />
          </div>
          <div>
            <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXXXXXXX"
              className="w-full h-11 px-3.5 rounded-[16px] glass-surface text-sm outline-none"
            />
          </div>
          <div>
            <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1">
              University or Workplace
            </label>
            <input
              type="text"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder="e.g. St. Columba’s College"
              className="w-full h-11 px-3.5 rounded-[16px] glass-surface text-sm outline-none"
            />
          </div>
          <div>
            <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full p-3.5 rounded-[16px] glass-surface text-sm outline-none resize-none"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full h-12 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-sm font-semibold cursor-pointer"
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </form>
      </GlassBottomSheet>

      <GlassBottomSheet open={helpOpen} onClose={() => setHelpOpen(false)} title="Help & Support">
        <div className="space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
          <p>
            Need help with a booking pass, visit slot, or property verification? Message the host directly in the Inbox tab or request a callback from any Property Details page.
          </p>
          <p>
            For platform verification inquiries, reach out to our verification desk at{' '}
            <strong className="text-[var(--text-primary)]">support@rumly.in</strong>.
          </p>
        </div>
      </GlassBottomSheet>

      <GlassBottomSheet open={termsOpen} onClose={() => setTermsOpen(false)} title="Terms & Privacy">
        <div className="space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
          <p>
            Rumly keeps host phone numbers private on public listings. Phone details are shared only when you explicitly initiate a Callback Request or Confirmed Booking Pass.
          </p>
          <p>
            All listings, booking passes, and messages synchronize securely with your Rumly account on Firebase.
          </p>
        </div>
      </GlassBottomSheet>
    </div>
  );
};
