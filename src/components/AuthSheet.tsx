import React, { useState } from 'react';
import { Mail, Lock, User as UserIcon, Phone, CheckCircle2, RefreshCw } from 'lucide-react';
import { GlassBottomSheet } from './GlassBottomSheet';
import { useRoomee } from '../context/RoomeeContext';
import type { UserRole } from '../types/roomee';

interface AuthSheetProps {
  open: boolean;
  onClose: () => void;
}

export const AuthSheet: React.FC<AuthSheetProps> = ({ open, onClose }) => {
  const {
    firebaseUser,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resendVerification,
    refreshAuthUser,
    showToast,
  } = useRoomee();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [role, setRole] = useState<UserRole>('Room Finder');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle(role);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
        onClose();
      } else {
        await signUpWithEmail({ name, email, password, phone, role });
        showToast('Verify your email via the link sent to your inbox.', 'info');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const needsEmailVerification =
    firebaseUser &&
    firebaseUser.providerData.some((p) => p.providerId === 'password') &&
    !firebaseUser.emailVerified;

  return (
    <GlassBottomSheet
      open={open}
      onClose={onClose}
      title={mode === 'signin' ? 'Welcome to Rumly' : 'Create Rumly Account'}
      subtitle="Access verified stays, bookings, and real-time host chat"
    >
      {needsEmailVerification ? (
        <div className="space-y-4 py-2 text-center">
          <div className="w-12 h-12 rounded-full mx-auto bg-[var(--pending-bg)] text-[var(--pending-fg)] flex items-center justify-center">
            <Mail className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-display text-lg font-bold">Verify Your Email</h4>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              We sent a verification link to <strong>{firebaseUser.email}</strong>. Click it and tap refresh below.
            </p>
          </div>
          <div className="flex gap-2.5">
            <button
              onClick={resendVerification}
              className="flex-1 h-11 rounded-full glass-surface font-ui text-xs font-semibold cursor-pointer"
            >
              Resend Email
            </button>
            <button
              onClick={async () => {
                await refreshAuthUser();
                onClose();
              }}
              className="flex-1 h-11 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              I&apos;ve Verified
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Role selector */}
          <div>
            <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-2">
              I am joining as
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['Room Finder', 'Room Lister'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`h-10 rounded-[18px] font-ui text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                    role === r
                      ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                      : 'glass-surface text-[var(--text-primary)]'
                  }`}
                >
                  {role === r && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Google Sign-In */}
          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            className="w-full h-12 rounded-full glass-elevated font-ui text-sm font-semibold flex items-center justify-center gap-2.5 cursor-pointer hover:opacity-95 disabled:opacity-50"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
            <div className="flex-1 h-px bg-black/10 dark:bg-white/10" />
            <span>or with email</span>
            <div className="flex-1 h-px bg-black/10 dark:bg-white/10" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'signup' && (
              <>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full h-11 pl-10 pr-4 rounded-[16px] glass-surface text-sm outline-none"
                  />
                </div>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone Number (Optional)"
                    className="w-full h-11 pl-10 pr-4 rounded-[16px] glass-surface text-sm outline-none"
                  />
                </div>
              </>
            )}

            <div className="relative">
              <Mail className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full h-11 pl-10 pr-4 rounded-[16px] glass-surface text-sm outline-none"
              />
            </div>

            <div className="relative">
              <Lock className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="w-full h-11 pl-10 pr-4 rounded-[16px] glass-surface text-sm outline-none"
              />
            </div>

            {error && (
              <div className="p-3 rounded-[14px] bg-[var(--rejected-bg)] text-[var(--rejected-fg)] text-xs font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {loading
                ? 'Please wait…'
                : mode === 'signin'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setMode((m) => (m === 'signin' ? 'signup' : 'signin'));
              setError('');
            }}
            className="w-full text-center text-xs font-ui font-semibold text-[var(--accent)] cursor-pointer py-1"
          >
            {mode === 'signin'
              ? "Don't have an account? Sign Up"
              : 'Already have an account? Sign In'}
          </button>
        </div>
      )}
    </GlassBottomSheet>
  );
};
