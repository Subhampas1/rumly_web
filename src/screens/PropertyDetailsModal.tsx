import React, { Suspense, lazy, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  MapPin,
  MessageSquare,
  PhoneCall,
  ShieldCheck,
  User,
  Maximize2,
  X,
  Building2,
} from 'lucide-react';
import { addDoc, collection } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import { useRoomee } from '../context/RoomeeContext';
import type { BookingType, Listing } from '../types/roomee';
import {
  CITY_LOCALITY_SUGGESTIONS,
  formatINR,
  generateBookingCode,
  haversineKm,
  isFlatType,
  isFullListing,
  parseAmenities,
  parseImageUrls,
} from '../utils/helpers';
import { buildSafeGoogleMapsUrl, clampNumber, sanitizeText } from '../utils/security';
import { useBackButton } from '../hooks/useBackButton';
import { GlassBottomSheet } from '../components/GlassBottomSheet';

const LeafletMap = lazy(() =>
  import('../components/LeafletMap').then((m) => ({ default: m.LeafletMap }))
);

interface PropertyDetailsModalProps {
  listing: Listing | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onOpenChat: (listing: Listing) => void;
  onBookingCreated: () => void;
}

export const PropertyDetailsModal: React.FC<PropertyDetailsModalProps> = ({
  listing,
  onClose,
  onRequireAuth,
  onOpenChat,
  onBookingCreated,
}) => {
  const { firebaseUser, userProfile, savedIds, toggleSaved, showToast } = useRoomee();
  const [photoIndex, setPhotoIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [mapExpanded, setMapExpanded] = useState(false);

  useBackButton(lightboxOpen, () => setLightboxOpen(false), 'lightbox');

  // Booking / Visit / Callback sheet state
  const [actionType, setActionType] = useState<BookingType | null>(null);
  const [date, setDate] = useState(() => new Date(Date.now() + 86400_000).toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState('11:00 AM - 01:00 PM');
  const [roomsRequested, setRoomsRequested] = useState(1);
  const [stayDurationMonths, setStayDurationMonths] = useState(6);
  const [phoneInput, setPhoneInput] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!listing) return null;

  const photos = parseImageUrls(listing);
  const amenities = parseAmenities(listing.amenities);
  const full = isFullListing(listing);
  const upcoming = !full && listing.roomsAvailable <= 0 && listing.availableInDays > 0;
  const isSaved = savedIds.includes(listing.id);
  const isFlat = isFlatType(listing.roomType);

  const nearbyHub =
    listing.lat && listing.lng
      ? CITY_LOCALITY_SUGGESTIONS.reduce((closest, candidate) => {
          const dBest = haversineKm(closest.lat, closest.lng, listing.lat, listing.lng);
          const dCand = haversineKm(candidate.lat, candidate.lng, listing.lat, listing.lng);
          return dCand < dBest ? candidate : closest;
        }, CITY_LOCALITY_SUGGESTIONS[0])
      : CITY_LOCALITY_SUGGESTIONS[0];
  const distKm =
    listing.lat && listing.lng
      ? haversineKm(nearbyHub.lat, nearbyHub.lng, listing.lat, listing.lng).toFixed(1)
      : null;

  const startAction = (type: BookingType) => {
    if (!firebaseUser) {
      onRequireAuth();
      return;
    }
    setPhoneInput(userProfile?.phone || '');
    setActionType(type);
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser?.email || !actionType) return;
    if (actionType === 'Callback Request' && !phoneInput.trim()) {
      showToast('Please enter a phone number for the callback', 'error');
      return;
    }
    setSubmitting(true);
    const now = Date.now();
    const cleanPhone = sanitizeText(phoneInput || userProfile?.phone || '', 20);
    const cleanNotes = sanitizeText(notes, 400);
    const maxRooms = Math.max(1, listing.roomsAvailable || 1);
    const safeRooms = clampNumber(roomsRequested, 1, maxRooms, 1);
    const safeDuration = clampNumber(stayDurationMonths, 1, 36, 6);
    const payload = {
      propertyId: listing.id,
      propertyTitle: listing.title,
      locality: listing.locality,
      propertyImageUrl: photos[0] || '',
      bookingType: actionType,
      date: actionType === 'Callback Request' ? new Date().toISOString().slice(0, 10) : date,
      timeSlot: actionType === 'Callback Request' ? 'As soon as possible' : timeSlot,
      roomsRequested: actionType === 'Book Room' ? safeRooms : 1,
      stayDurationMonths: actionType === 'Book Room' ? safeDuration : 1,
      monthlyRent: listing.rentPerMonth,
      securityDeposit: isFlat ? listing.deposit : 0,
      notes: cleanNotes,
      hostResponseNote: '',
      bookingCode: generateBookingCode(),
      createdAt: now,
      updatedAt: now,
      status: 'Pending',
      requesterEmail: firebaseUser.email.toLowerCase(),
      requesterName: sanitizeText(
        userProfile?.name || firebaseUser.displayName || firebaseUser.email.split('@')[0],
        80
      ),
      requesterPhone: cleanPhone,
      requesterUid: firebaseUser.uid,
      ownerEmail: listing.ownerEmail.toLowerCase(),
    };

    try {
      await addDoc(collection(db, 'visit_requests'), payload);
      showToast(
        actionType === 'Callback Request'
          ? 'Callback request sent to host'
          : `${actionType} submitted (${payload.bookingCode})`,
        'success'
      );
      setActionType(null);
      setNotes('');
      onBookingCreated();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'visit_requests');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-center roomee-canvas-bg">
      <div className="relative w-full max-w-[1160px] h-full flex flex-col bg-[var(--bg-top)] lg:bg-transparent overflow-y-auto no-scrollbar pb-28 lg:pb-10 lg:px-8 lg:pt-6">
        <div className="lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
          {/* Left Column (Photo Carousel + Map + About on lg+) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Top Photo Carousel */}
            <div className="relative h-[280px] sm:h-[360px] lg:h-[420px] w-full bg-slate-900 lg:rounded-[26px] overflow-hidden shrink-0 shadow-lg">
              {photos.length > 0 ? (
                <img
                  src={photos[photoIndex] || photos[0]}
                  alt={listing.title}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  onClick={() => setLightboxOpen(true)}
                  className="w-full h-full object-cover cursor-zoom-in"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#27325B] to-[#5558F5]">
                  <Building2 className="w-12 h-12 text-white/40" />
                </div>
              )}

              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(10,14,28,0.5) 0%, transparent 35%, rgba(10,14,28,0.6) 100%)',
                }}
              />

              {/* Top Bar Controls */}
              <div className="absolute top-4 inset-x-4 flex items-center justify-between">
                <button
                  onClick={onClose}
                  aria-label="Back"
                  className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/25 text-white flex items-center justify-center cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-2">
                  {photos.length > 0 && (
                    <button
                      onClick={() => setLightboxOpen(true)}
                      aria-label="Zoom photo"
                      className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/25 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => toggleSaved(listing.id)}
                    aria-label="Save stay"
                    className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/25 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isSaved ? 'fill-[#FF4D67] text-[#FF4D67]' : 'text-white'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {photos.length > 1 && (
                <>
                  <button
                    onClick={() => setPhotoIndex((i) => (i - 1 + photos.length) % photos.length)}
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setPhotoIndex((i) => (i + 1) % photos.length)}
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-sm">
                    {photos.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setPhotoIndex(idx)}
                        aria-label={`Photo ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === photoIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/45'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Map Preview & About on Desktop Left */}
            <div className="hidden lg:block space-y-4">
              <div className="glass-surface rounded-[24px] p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-display text-base font-bold">Location &amp; Nearby</h3>
                    {distKm && (
                      <p className="text-xs text-[var(--text-secondary)]">
                        ~{distKm} km from {nearbyHub.name} Center
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setMapExpanded((v) => !v)}
                      className="px-3 py-1.5 rounded-full bg-[var(--accent-container)] text-[var(--on-accent-container)] font-ui text-xs font-semibold cursor-pointer"
                    >
                      {mapExpanded ? 'Compact Map' : 'View in Map'}
                    </button>
                    <a
                      href={buildSafeGoogleMapsUrl(listing.lat || 23.9924, listing.lng || 85.3637)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-full glass-elevated font-ui text-xs font-semibold inline-flex items-center gap-1 text-[var(--text-primary)]"
                    >
                      Open in Maps
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
                <Suspense fallback={<div className={`${mapExpanded ? 'h-72' : 'h-48'} rounded-[18px] skeleton-shimmer`} />}>
                  <LeafletMap
                    lat={listing.lat || 23.9924}
                    lng={listing.lng || 85.3637}
                    interactive={mapExpanded}
                    heightClass={mapExpanded ? 'h-72' : 'h-48'}
                    markerTitle={listing.title}
                  />
                </Suspense>
              </div>

              {listing.description && (
                <div className="glass-surface rounded-[24px] p-5">
                  <h3 className="font-display text-base font-bold mb-2">About This Stay</h3>
                  <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                    {listing.description}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column (Info, Specs, Amenities, Hosted By, Desktop Actions) */}
          <div className="px-4 sm:px-6 lg:px-0 -mt-5 lg:mt-0 relative z-10 space-y-4 lg:col-span-5">
            <div className="glass-elevated rounded-[24px] p-5">
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                {listing.isVerified && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-ui font-semibold bg-[var(--verified-bg)] text-[var(--verified-fg)]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verified
                  </span>
                )}
                {full ? (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-ui font-semibold bg-[var(--full-bg)] text-[var(--full-fg)]">
                    Full
                  </span>
                ) : upcoming ? (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-ui font-semibold bg-[var(--upcoming-bg)] text-white">
                    Available in {listing.availableInDays}d
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-ui font-semibold bg-[var(--accent-container)] text-[var(--on-accent-container)]">
                    {listing.roomsAvailable} {listing.roomsAvailable === 1 ? 'Room' : 'Rooms'} Available
                  </span>
                )}
              </div>

              <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] leading-snug">
                {listing.title}
              </h2>
              <p className="flex items-center gap-1.5 text-sm text-[var(--text-secondary)] mt-1">
                <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>{listing.locality}</span>
              </p>

              <div className="mt-4 pt-4 border-t border-black/5 dark:border-white/10 flex items-baseline justify-between">
                <div>
                  <span className="font-display text-2xl font-bold text-[var(--accent)] tabular-nums">
                    {formatINR(listing.rentPerMonth)}
                  </span>
                  <span className="text-xs text-[var(--text-secondary)]"> /month</span>
                </div>
                {isFlat && listing.deposit > 0 && (
                  <div className="text-right">
                    <span className="text-xs text-[var(--text-secondary)]">Security Deposit </span>
                    <span className="font-display text-sm font-bold text-[var(--text-primary)] tabular-nums">
                      {formatINR(listing.deposit)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Specs Grid */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="glass-surface rounded-[20px] p-3.5 text-center">
                <div className="text-[11px] font-ui text-[var(--text-secondary)]">Room Type</div>
                <div className="font-display text-sm font-bold mt-0.5">{listing.roomType}</div>
              </div>
              <div className="glass-surface rounded-[20px] p-3.5 text-center">
                <div className="text-[11px] font-ui text-[var(--text-secondary)]">Preference</div>
                <div className="font-display text-sm font-bold mt-0.5">
                  {listing.genderAllowed === 'All' ? 'Everyone' : listing.genderAllowed}
                </div>
              </div>
              <div className="glass-surface rounded-[20px] p-3.5 text-center">
                <div className="text-[11px] font-ui text-[var(--text-secondary)]">Rooms Left</div>
                <div className="font-display text-sm font-bold mt-0.5 tabular-nums">
                  {listing.roomsAvailable}
                </div>
              </div>
            </div>

            {/* Mobile/Tablet Map Preview */}
            <div className="lg:hidden glass-surface rounded-[24px] p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-display text-base font-bold">Location &amp; Nearby</h3>
                  {distKm && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      ~{distKm} km from {nearbyHub.name} Center
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setMapExpanded((v) => !v)}
                    className="px-3 py-1.5 rounded-full bg-[var(--accent-container)] text-[var(--on-accent-container)] font-ui text-xs font-semibold cursor-pointer"
                  >
                    {mapExpanded ? 'Compact Map' : 'View in Map'}
                  </button>
                  <a
                    href={buildSafeGoogleMapsUrl(listing.lat || 23.9924, listing.lng || 85.3637)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-full glass-elevated font-ui text-xs font-semibold inline-flex items-center gap-1 text-[var(--text-primary)]"
                  >
                    Open in Maps
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
              <Suspense fallback={<div className={`${mapExpanded ? 'h-64' : 'h-40'} rounded-[18px] skeleton-shimmer`} />}>
                <LeafletMap
                  lat={listing.lat || 23.9924}
                  lng={listing.lng || 85.3637}
                  interactive={mapExpanded}
                  heightClass={mapExpanded ? 'h-64' : 'h-40'}
                  markerTitle={listing.title}
                />
              </Suspense>
            </div>

            {/* Amenities */}
            {amenities.length > 0 && (
              <div className="glass-surface rounded-[24px] p-4">
                <h3 className="font-display text-base font-bold mb-3">Amenities</h3>
                <div className="flex flex-wrap gap-2">
                  {amenities.map((am) => (
                    <span
                      key={am}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[20px] glass-elevated font-ui text-xs font-medium text-[var(--text-primary)]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--verified-fg)]" />
                      {am}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Mobile/Tablet About */}
            {listing.description && (
              <div className="lg:hidden glass-surface rounded-[24px] p-4">
                <h3 className="font-display text-base font-bold mb-2">About This Stay</h3>
                <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                  {listing.description}
                </p>
              </div>
            )}

            {/* Hosted By Card */}
            <div className="glass-surface rounded-[24px] p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full bg-[var(--accent-container)] text-[var(--on-accent-container)] flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-ui text-[var(--text-secondary)]">Hosted by</div>
                  <div className="font-display text-sm font-bold truncate">
                    {listing.ownerName || 'Verified Host'}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    Phone kept private · Message or request callback
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    if (!firebaseUser) onRequireAuth();
                    else onOpenChat(listing);
                  }}
                  aria-label="Message Host"
                  className="w-10 h-10 rounded-full glass-elevated flex items-center justify-center text-[var(--accent)] cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                </button>
                <button
                  onClick={() => startAction('Callback Request')}
                  aria-label="Request Callback"
                  className="w-10 h-10 rounded-full glass-elevated flex items-center justify-center text-[var(--verified-fg)] cursor-pointer"
                >
                  <PhoneCall className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Desktop Inline Action Buttons */}
            <div className="hidden lg:flex items-center gap-3 pt-1">
              <button
                onClick={() => startAction('Schedule Visit')}
                className="flex-1 h-12 rounded-full glass-elevated font-ui text-sm font-semibold text-[var(--text-primary)] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Calendar className="w-4 h-4 text-[var(--accent)]" />
                Schedule Visit
              </button>
              <button
                onClick={() => startAction('Book Room')}
                disabled={full}
                className="flex-1 h-12 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 shadow-lg"
              >
                {full ? 'Currently Full' : 'Book Room'}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile/Tablet Sticky Bottom Action Bar */}
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-20 flex justify-center pointer-events-none">
          <div className="pointer-events-auto w-full max-w-[640px] p-4 glass-dock rounded-t-[28px] flex items-center gap-2.5">
            <button
              onClick={() => startAction('Schedule Visit')}
              className="flex-1 h-12 rounded-full glass-elevated font-ui text-xs sm:text-sm font-semibold text-[var(--text-primary)] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-[var(--accent)]" />
              Schedule Visit
            </button>
            <button
              onClick={() => startAction('Book Room')}
              disabled={full}
              className="flex-1 h-12 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 shadow-lg"
            >
              {full ? 'Currently Full' : 'Book Room'}
            </button>
          </div>
        </div>
      </div>

      {/* Photo Lightbox */}
      <AnimatePresence>
        {lightboxOpen && photos.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-4"
          >
            <button
              onClick={() => setLightboxOpen(false)}
              aria-label="Close lightbox"
              className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={photos[photoIndex] || photos[0]}
              alt={listing.title}
              referrerPolicy="no-referrer"
              decoding="async"
              className="max-w-full max-h-[82vh] rounded-2xl object-contain"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Booking / Visit / Callback Sheet */}
      <GlassBottomSheet
        open={actionType !== null}
        onClose={() => setActionType(null)}
        title={actionType || ''}
        subtitle={`${listing.title} · ${listing.locality}`}
      >
        <form onSubmit={handleSubmitRequest} className="space-y-4">
          {actionType !== 'Callback Request' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    Preferred Date
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-[16px] glass-surface text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    Time Slot
                  </label>
                  <select
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className="w-full h-11 px-3 rounded-[16px] glass-surface text-sm outline-none"
                  >
                    <option>09:00 AM - 11:00 AM</option>
                    <option>11:00 AM - 01:00 PM</option>
                    <option>02:00 PM - 04:00 PM</option>
                    <option>04:00 PM - 06:30 PM</option>
                  </select>
                </div>
              </div>

              {actionType === 'Book Room' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                      Rooms Requested
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, listing.roomsAvailable || 1)}
                      value={roomsRequested}
                      onChange={(e) => setRoomsRequested(Number(e.target.value))}
                      className="w-full h-11 px-3.5 rounded-[16px] glass-surface text-sm outline-none tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                      Stay Duration (Months)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={36}
                      value={stayDurationMonths}
                      onChange={(e) => setStayDurationMonths(Number(e.target.value))}
                      className="w-full h-11 px-3.5 rounded-[16px] glass-surface text-sm outline-none tabular-nums"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          <div>
            <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Your Phone Number {actionType === 'Callback Request' ? '*' : '(Optional)'}
            </label>
            <input
              type="tel"
              required={actionType === 'Callback Request'}
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="+91 98XXXXXXXX"
              className="w-full h-11 px-3.5 rounded-[16px] glass-surface text-sm outline-none"
            />
          </div>

          <div>
            <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Notes for Host
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Move-in preference, questions, or callback timing…"
              className="w-full p-3.5 rounded-[16px] glass-surface text-sm outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Submitting…' : `Confirm ${actionType}`}
          </button>
        </form>
      </GlassBottomSheet>
    </div>
  );
};
