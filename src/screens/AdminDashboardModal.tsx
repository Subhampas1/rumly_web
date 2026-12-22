import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Megaphone,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import { useRoomee } from '../context/RoomeeContext';
import type { Listing, UserRole } from '../types/roomee';
import { formatINR } from '../utils/helpers';

interface AdminDashboardModalProps {
  open: boolean;
  onClose: () => void;
  onEditListing: (listing: Listing) => void;
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  open,
  onClose,
  onEditListing,
}) => {
  const { userProfile, listings, visitRequests, adminUsers, showToast } = useRoomee();
  const [tab, setTab] = useState<'listings' | 'users' | 'broadcast'>('listings');
  const [listingFilter, setListingFilter] = useState<'all' | 'pending'>('pending');

  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annCategory, setAnnCategory] = useState('Updates');
  const [broadcasting, setBroadcasting] = useState(false);

  const pendingCount = useMemo(
    () => listings.filter((l) => !l.isVerified).length,
    [listings]
  );

  const filteredListings = useMemo(() => {
    if (listingFilter === 'pending') return listings.filter((l) => !l.isVerified);
    return listings;
  }, [listings, listingFilter]);

  if (!open || userProfile?.role !== 'Admin') return null;

  const toggleVerify = async (listing: Listing) => {
    try {
      await updateDoc(doc(db, 'listings', listing.id), {
        isVerified: !listing.isVerified,
      });
      showToast(
        !listing.isVerified ? 'Listing verified' : 'Listing unverified',
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `listings/${listing.id}`);
    }
  };

  const handleDeleteListing = async (listing: Listing) => {
    try {
      await deleteDoc(doc(db, 'listings', listing.id));
      showToast('Listing removed', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `listings/${listing.id}`);
    }
  };

  const updateUserRole = async (targetDocId: string, email: string, role: UserRole) => {
    try {
      await updateDoc(doc(db, 'users', targetDocId), { role });
      showToast(`Updated ${email} to ${role}`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetDocId}`);
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) return;
    setBroadcasting(true);
    try {
      await addDoc(collection(db, 'announcements'), {
        title: annTitle.trim(),
        message: annMessage.trim(),
        category: annCategory,
        createdAt: Date.now(),
        createdBy: userProfile.email,
      });
      setAnnTitle('');
      setAnnMessage('');
      showToast('Announcement broadcasted to all users', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'announcements');
    } finally {
      setBroadcasting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-center roomee-canvas-bg">
      <div className="w-full max-w-[1200px] h-full flex flex-col sm:px-4">
        <div className="px-4 pt-5 pb-3 flex items-center gap-3 shrink-0">
          <button
            onClick={onClose}
            aria-label="Back"
            className="w-10 h-10 rounded-full glass-surface flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-xl font-bold">Admin Dashboard</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Verification, user governance &amp; broadcasts
            </p>
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="px-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-3 shrink-0">
          <div className="glass-surface rounded-[18px] p-2.5 text-center">
            <div className="font-display text-lg font-bold tabular-nums">{listings.length}</div>
            <div className="text-[10px] font-ui text-[var(--text-secondary)]">Stays</div>
          </div>
          <div className="glass-surface rounded-[18px] p-2.5 text-center">
            <div className="font-display text-lg font-bold text-[var(--pending-fg)] tabular-nums">
              {pendingCount}
            </div>
            <div className="text-[10px] font-ui text-[var(--text-secondary)]">Pending</div>
          </div>
          <div className="glass-surface rounded-[18px] p-2.5 text-center">
            <div className="font-display text-lg font-bold text-[var(--accent)] tabular-nums">
              {visitRequests.length}
            </div>
            <div className="text-[10px] font-ui text-[var(--text-secondary)]">Requests</div>
          </div>
          <div className="glass-surface rounded-[18px] p-2.5 text-center">
            <div className="font-display text-lg font-bold tabular-nums">{adminUsers.length}</div>
            <div className="text-[10px] font-ui text-[var(--text-secondary)]">Users</div>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="px-4 mb-3 shrink-0">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-[20px] glass-surface">
            {[
              { id: 'listings', label: 'Listings', icon: ShieldCheck },
              { id: 'users', label: 'Users', icon: Users },
              { id: 'broadcast', label: 'Broadcast', icon: Megaphone },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as typeof tab)}
                  className={`h-9 rounded-[16px] font-ui text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    tab === item.id
                      ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-8 space-y-3">
          {tab === 'listings' && (
            <>
              <div className="flex gap-2">
                <button
                  onClick={() => setListingFilter('pending')}
                  className={`h-8 px-3.5 rounded-full font-ui text-xs font-semibold cursor-pointer ${
                    listingFilter === 'pending'
                      ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                      : 'glass-surface text-[var(--text-primary)]'
                  }`}
                >
                  Pending Verification ({pendingCount})
                </button>
                <button
                  onClick={() => setListingFilter('all')}
                  className={`h-8 px-3.5 rounded-full font-ui text-xs font-semibold cursor-pointer ${
                    listingFilter === 'all'
                      ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                      : 'glass-surface text-[var(--text-primary)]'
                  }`}
                >
                  All Stays ({listings.length})
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredListings.map((l) => (
                <div key={l.id} className="glass-elevated rounded-[20px] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold truncate">{l.title}</h3>
                      <p className="text-xs text-[var(--text-secondary)] truncate">
                        {l.locality} · {formatINR(l.rentPerMonth)}/mo
                      </p>
                    </div>
                    <span
                      className="px-2.5 py-1 rounded-full text-[11px] font-ui font-semibold shrink-0"
                      style={{
                        background: l.isVerified ? 'var(--verified-bg)' : 'var(--pending-bg)',
                        color: l.isVerified ? 'var(--verified-fg)' : 'var(--pending-fg)',
                      }}
                    >
                      {l.isVerified ? 'Verified' : 'Unverified'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-[var(--text-secondary)] truncate">
                      Host: {l.ownerEmail}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => toggleVerify(l)}
                        className="h-8 px-3 rounded-full glass-surface font-ui text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        {l.isVerified ? (
                          <>
                            <ShieldAlert className="w-3.5 h-3.5 text-[var(--pending-fg)]" />
                            Unverify
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--verified-fg)]" />
                            Verify
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => onEditListing(l)}
                        aria-label="Edit listing"
                        className="w-8 h-8 rounded-full glass-surface flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteListing(l)}
                        aria-label="Delete listing"
                        className="w-8 h-8 rounded-full bg-[var(--rejected-bg)] text-[var(--rejected-fg)] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              </div>
            </>
          )}

          {tab === 'users' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {adminUsers.map((u) => (
                <div
                  key={u.docId || u.email}
                  className="glass-elevated rounded-[20px] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold truncate">
                      {u.name || 'Unnamed User'}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] truncate">{u.email}</div>
                  </div>
                  <select
                    value={u.role}
                    onChange={(e) => updateUserRole(u.docId || u.email.toLowerCase(), u.email, e.target.value as UserRole)}
                    className="h-9 px-3 rounded-full glass-surface font-ui text-xs font-semibold outline-none shrink-0"
                  >
                    <option value="Room Finder">Room Finder</option>
                    <option value="Room Lister">Room Lister</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
              ))}
            </div>
          )}

          {tab === 'broadcast' && (
            <form onSubmit={handleBroadcast} className="max-w-xl mx-auto glass-elevated rounded-[24px] p-4 sm:p-5 space-y-3.5">
              <div>
                <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Announcement Title
                </label>
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="e.g. New Verified Stays Near St. Columba’s"
                  className="w-full h-11 px-3.5 rounded-[16px] glass-surface text-sm outline-none"
                />
              </div>

              <div>
                <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Category
                </label>
                <select
                  value={annCategory}
                  onChange={(e) => setAnnCategory(e.target.value)}
                  className="w-full h-11 px-3 rounded-[16px] glass-surface text-sm outline-none"
                >
                  <option value="Updates">Updates</option>
                  <option value="New Stays">New Stays</option>
                  <option value="Bookings">Bookings</option>
                </select>
              </div>

              <div>
                <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Message
                </label>
                <textarea
                  rows={4}
                  required
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  placeholder="Write platform announcement…"
                  className="w-full p-3.5 rounded-[16px] glass-surface text-sm outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={broadcasting}
                className="w-full h-12 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-sm font-semibold cursor-pointer"
              >
                {broadcasting ? 'Broadcasting…' : 'Broadcast Announcement'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
