import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CalendarCheck2,
  Check,
  Clock,
  Copy,
  MessageSquare,
  PhoneCall,
  Search,
  X,
  Building2,
} from 'lucide-react';
import { addDoc, collection, doc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import { useRoomee } from '../context/RoomeeContext';
import type { BookingStatus, Listing, VisitRequest } from '../types/roomee';
import { formatINR, generateBookingCode } from '../utils/helpers';
import { GlassBottomSheet } from '../components/GlassBottomSheet';
import { t } from '../utils/i18n';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { sanitizePhoneForTel, sanitizeSearchInput } from '../utils/security';

interface BookingsScreenProps {
  onRequireAuth: () => void;
  onOpenChat: (params: {
    propertyId: string;
    propertyTitle: string;
    finderEmail: string;
    ownerEmail: string;
  }) => void;
  onOpenListing: (listing: Listing) => void;
}

const STATUS_BADGE: Record<BookingStatus, { bg: string; fg: string }> = {
  Pending: { bg: 'var(--pending-bg)', fg: 'var(--pending-fg)' },
  Accepted: { bg: 'var(--verified-bg)', fg: 'var(--verified-fg)' },
  Rejected: { bg: 'var(--rejected-bg)', fg: 'var(--rejected-fg)' },
  Cancelled: { bg: 'var(--full-bg)', fg: 'var(--full-fg)' },
};

export const BookingsScreen: React.FC<BookingsScreenProps> = ({
  onRequireAuth,
  onOpenChat,
  onOpenListing,
}) => {
  const { firebaseUser, userProfile, visitRequests, listingsById, language, showToast } =
    useRoomee();

  const myEmail = firebaseUser?.email?.toLowerCase() ?? '';
  const isHostOrAdmin =
    userProfile?.role === 'Room Lister' || userProfile?.role === 'Admin';

  const [deskMode, setDeskMode] = useState<'my' | 'desk'>('my');
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');
  const [searchCode, setSearchCode] = useState('');

  // Host confirm/decline sheet
  const [decisionTarget, setDecisionTarget] = useState<{
    req: VisitRequest;
    nextStatus: 'Accepted' | 'Rejected';
  } | null>(null);
  const [hostNote, setHostNote] = useState('');
  const [updating, setUpdating] = useState(false);

  // Exclude Callback Request (those belong in Inbox -> Calls)
  const bookingItems = useMemo(() => {
    return visitRequests.filter(
      (r) => r.bookingType === 'Book Room' || r.bookingType === 'Schedule Visit'
    );
  }, [visitRequests]);

  const myBookings = useMemo(
    () => bookingItems.filter((r) => r.requesterEmail === myEmail),
    [bookingItems, myEmail]
  );

  const deskBookings = useMemo(
    () =>
      userProfile?.role === 'Admin'
        ? bookingItems
        : bookingItems.filter((r) => r.ownerEmail === myEmail),
    [bookingItems, myEmail, userProfile?.role]
  );

  const activeList = deskMode === 'desk' && isHostOrAdmin ? deskBookings : myBookings;

  const debouncedSearchCode = useDebouncedValue(searchCode, 200);

  const filteredList = useMemo(() => {
    const q = sanitizeSearchInput(debouncedSearchCode);
    return activeList.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (q) {
        const hay = `${item.bookingCode} ${item.propertyTitle} ${item.locality} ${item.requesterName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeList, statusFilter, debouncedSearchCode]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(`Copied booking code ${code}`, 'success');
    } catch {
      showToast(code, 'info');
    }
  };

  const handleFinderCancel = async (req: VisitRequest) => {
    try {
      await updateDoc(doc(db, 'visit_requests', req.id), {
        status: 'Cancelled',
        updatedAt: Date.now(),
      });
      showToast('Booking cancelled', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `visit_requests/${req.id}`);
    }
  };

  const handleQuickCallback = async (req: VisitRequest) => {
    if (!myEmail) return;
    try {
      await addDoc(collection(db, 'visit_requests'), {
        propertyId: req.propertyId,
        propertyTitle: req.propertyTitle,
        locality: req.locality,
        propertyImageUrl: req.propertyImageUrl,
        bookingType: 'Callback Request',
        date: new Date().toISOString().slice(0, 10),
        timeSlot: 'As soon as possible',
        roomsRequested: 1,
        stayDurationMonths: 1,
        monthlyRent: req.monthlyRent,
        securityDeposit: req.securityDeposit,
        notes: `Callback regarding booking ${req.bookingCode}`,
        hostResponseNote: '',
        bookingCode: generateBookingCode(),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        status: 'Pending',
        requesterEmail: myEmail,
        requesterName: userProfile?.name || myEmail.split('@')[0],
        requesterPhone: userProfile?.phone || req.requesterPhone || '',
        requesterUid: firebaseUser?.uid || '',
        ownerEmail: req.ownerEmail,
      });
      showToast('Callback request sent to Inbox → Calls', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'visit_requests');
    }
  };

  const submitHostDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionTarget) return;
    setUpdating(true);
    try {
      await updateDoc(doc(db, 'visit_requests', decisionTarget.req.id), {
        status: decisionTarget.nextStatus,
        hostResponseNote: hostNote.trim(),
        updatedAt: Date.now(),
      });
      showToast(`Request ${decisionTarget.nextStatus.toLowerCase()}`, 'success');
      setDecisionTarget(null);
      setHostNote('');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `visit_requests/${decisionTarget.req.id}`
      );
    } finally {
      setUpdating(false);
    }
  };

  if (!firebaseUser) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center pb-28 lg:pb-10">
        <div className="glass-elevated rounded-[26px] p-7 max-w-sm w-full">
          <CalendarCheck2 className="w-11 h-11 mx-auto mb-3 text-[var(--accent)]" />
          <h2 className="font-display text-xl font-bold mb-1.5">
            Track Visits &amp; Bookings
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mb-5">
            Sign in to view your booking passes, visit slots, and host responses.
          </p>
          <button
            onClick={onRequireAuth}
            className="w-full h-12 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-sm font-semibold cursor-pointer"
          >
            Sign In to Continue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto no-scrollbar pb-28 lg:pb-10 px-4 sm:px-6 lg:px-10 pt-5 max-w-[1200px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight">
            {t(language, 'bookings')}
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Room bookings &amp; scheduled visits
          </p>
        </div>

        {/* Separated My Bookings vs Booking Desk switcher */}
        {isHostOrAdmin && (
          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-[22px] glass-surface sm:w-[320px]">
            <button
              onClick={() => setDeskMode('my')}
              className={`h-10 rounded-[18px] font-ui text-xs font-semibold cursor-pointer transition ${
                deskMode === 'my'
                  ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {t(language, 'myBookings')} ({myBookings.length})
            </button>
            <button
              onClick={() => setDeskMode('desk')}
              className={`h-10 rounded-[18px] font-ui text-xs font-semibold cursor-pointer transition ${
                deskMode === 'desk'
                  ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {t(language, 'bookingDesk')} ({deskBookings.length})
            </button>
          </div>
        )}
      </div>

      {/* Search & Status chips */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <div className="relative h-11 rounded-full glass-surface flex items-center px-4 gap-2.5 md:w-[360px]">
          <Search className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
          <input
            type="text"
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            placeholder="Search by booking code or stay…"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--text-secondary)]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {(['All', 'Pending', 'Accepted', 'Rejected', 'Cancelled'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`h-[34px] px-3.5 rounded-[20px] font-ui text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition ${
                statusFilter === s
                  ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                  : 'glass-surface text-[var(--text-primary)]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Booking Pass Cards */}
      <div className={filteredList.length === 0 ? '' : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'}>
        {filteredList.length === 0 ? (
          <div className="glass-surface rounded-[24px] p-8 text-center max-w-md mx-auto">
            <CalendarCheck2 className="w-10 h-10 mx-auto mb-2.5 text-[var(--accent)] opacity-70" />
            <h3 className="font-display text-base font-bold mb-1">No bookings yet</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {deskMode === 'desk'
                ? 'Incoming visit and booking passes from students will appear here.'
                : 'Explore verified stays to book a room or schedule a visit.'}
            </p>
          </div>
        ) : (
          filteredList.map((req) => {
            const badge = STATUS_BADGE[req.status] || STATUS_BADGE.Pending;
            const matchedListing = listingsById.get(req.propertyId);
            const isHostView = deskMode === 'desk' && isHostOrAdmin;
            const safePhone = sanitizePhoneForTel(req.requesterPhone);

            return (
              <div
                key={req.id}
                className="glass-elevated rounded-[24px] p-4 space-y-3"
              >
                {/* Pass Header */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleCopyCode(req.bookingCode)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full glass-surface text-[11px] font-ui font-bold tracking-wide cursor-pointer tabular-nums"
                  >
                    <span>{req.bookingCode || 'PASS'}</span>
                    <Copy className="w-3 h-3 text-[var(--text-secondary)]" />
                  </button>
                  <span
                    style={{ background: badge.bg, color: badge.fg }}
                    className="px-2.5 py-1 rounded-full text-[11px] font-ui font-semibold"
                  >
                    {req.status}
                  </span>
                </div>

                {/* Property Thumbnail + Details */}
                <div
                  onClick={() => matchedListing && onOpenListing(matchedListing)}
                  className={`flex items-center gap-3 ${matchedListing ? 'cursor-pointer' : ''}`}
                >
                  {req.propertyImageUrl ? (
                    <img
                      src={req.propertyImageUrl}
                      alt={req.propertyTitle}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="w-16 h-16 rounded-[16px] object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-[16px] bg-[var(--accent-container)] flex items-center justify-center shrink-0">
                      <Building2 className="w-6 h-6 text-[var(--accent)]" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-ui font-semibold text-[var(--accent)]">
                      {req.bookingType}
                    </div>
                    <h3 className="font-display text-base font-bold truncate">
                      {req.propertyTitle}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] truncate">
                      {req.locality} · {formatINR(req.monthlyRent)}/mo
                    </p>
                  </div>
                </div>

                {/* Schedule / Meta */}
                <div className="grid grid-cols-2 gap-2 p-3 rounded-[16px] glass-surface text-xs">
                  <div className="flex items-center gap-1.5 text-[var(--text-primary)]">
                    <Calendar className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    <span className="truncate">{req.date || 'Flexible'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[var(--text-primary)]">
                    <Clock className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    <span className="truncate">{req.timeSlot || 'Daytime'}</span>
                  </div>
                  {req.bookingType === 'Book Room' && (
                    <>
                      <div className="text-[var(--text-secondary)]">
                        Rooms: <strong className="text-[var(--text-primary)] tabular-nums">{req.roomsRequested}</strong>
                      </div>
                      <div className="text-[var(--text-secondary)]">
                        Stay: <strong className="text-[var(--text-primary)] tabular-nums">{req.stayDurationMonths} mo</strong>
                      </div>
                    </>
                  )}
                </div>

                {isHostView && (
                  <div className="text-xs text-[var(--text-secondary)]">
                    Guest: <strong className="text-[var(--text-primary)]">{req.requesterName || req.requesterEmail}</strong>
                  </div>
                )}

                {req.notes && (
                  <p className="text-xs text-[var(--text-secondary)] italic">
                    "{req.notes}"
                  </p>
                )}

                {req.hostResponseNote && (
                  <div className="p-2.5 rounded-[14px] bg-[var(--accent-container)]/60 text-xs text-[var(--on-accent-container)]">
                    Host note: {req.hostResponseNote}
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        onOpenChat({
                          propertyId: req.propertyId,
                          propertyTitle: req.propertyTitle,
                          finderEmail: req.requesterEmail,
                          ownerEmail: req.ownerEmail,
                        })
                      }
                      className="h-9 px-3.5 rounded-full glass-surface font-ui text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[var(--accent)]" />
                      Message
                    </button>
                    {isHostView && safePhone ? (
                      <a
                        href={`tel:${safePhone}`}
                        className="h-9 px-3.5 rounded-full glass-surface font-ui text-xs font-semibold flex items-center gap-1.5 text-[var(--verified-fg)]"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        Call
                      </a>
                    ) : (
                      !isHostView && (
                        <button
                          onClick={() => handleQuickCallback(req)}
                          className="h-9 px-3.5 rounded-full glass-surface font-ui text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <PhoneCall className="w-3.5 h-3.5 text-[var(--verified-fg)]" />
                          Callback
                        </button>
                      )
                    )}
                  </div>

                  {isHostView && req.status === 'Pending' && (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          setHostNote('');
                          setDecisionTarget({ req, nextStatus: 'Rejected' });
                        }}
                        className="h-9 px-3 rounded-full bg-[var(--rejected-bg)] text-[var(--rejected-fg)] font-ui text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Decline
                      </button>
                      <button
                        onClick={() => {
                          setHostNote('');
                          setDecisionTarget({ req, nextStatus: 'Accepted' });
                        }}
                        className="h-9 px-3.5 rounded-full bg-[var(--verified-bg)] text-[var(--verified-fg)] font-ui text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Confirm
                      </button>
                    </div>
                  )}

                  {!isHostView && req.status === 'Pending' && (
                    <button
                      onClick={() => handleFinderCancel(req)}
                      className="h-9 px-3.5 rounded-full bg-[var(--rejected-bg)] text-[var(--rejected-fg)] font-ui text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <GlassBottomSheet
        open={decisionTarget !== null}
        onClose={() => setDecisionTarget(null)}
        title={
          decisionTarget?.nextStatus === 'Accepted'
            ? 'Confirm Booking Pass'
            : 'Decline Request'
        }
        subtitle={decisionTarget?.req.propertyTitle}
      >
        <form onSubmit={submitHostDecision} className="space-y-4">
          <div>
            <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Optional Response Note
            </label>
            <textarea
              rows={3}
              value={hostNote}
              onChange={(e) => setHostNote(e.target.value)}
              placeholder="Gate instructions, landmark, or reason…"
              className="w-full p-3.5 rounded-[16px] glass-surface text-sm outline-none resize-none"
            />
          </div>
          <button
            type="submit"
            disabled={updating}
            className="w-full h-12 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-sm font-semibold cursor-pointer"
          >
            {updating
              ? 'Updating…'
              : decisionTarget?.nextStatus === 'Accepted'
              ? 'Confirm Request'
              : 'Decline Request'}
          </button>
        </form>
      </GlassBottomSheet>
    </div>
  );
};
