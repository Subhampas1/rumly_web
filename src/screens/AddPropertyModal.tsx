import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  MapPin,
  Minus,
  Navigation,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { addDoc, collection, doc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import { useRoomee } from '../context/RoomeeContext';
import type { GenderAllowed, Listing, RoomType } from '../types/roomee';
import {
  AMENITIES_OPTIONS,
  JHARKHAND_DISTRICTS,
  ROOM_TYPES,
  isFlatType,
  parseAmenities,
  parseImageUrls,
  uploadListingPhotos,
} from '../utils/helpers';
import { LeafletMap } from '../components/LeafletMap';
import { CityPickerModal } from '../components/CityPickerModal';

interface AddPropertyModalProps {
  open: boolean;
  editingListing?: Listing | null;
  onClose: () => void;
}

export const AddPropertyModal: React.FC<AddPropertyModalProps> = ({
  open,
  editingListing,
  onClose,
}) => {
  const { firebaseUser, userProfile, showToast } = useRoomee();

  const [title, setTitle] = useState('');
  const [city, setCity] = useState('Hazaribagh');
  const [locality, setLocality] = useState('');
  const [roomType, setRoomType] = useState<RoomType>('Single Bed');
  const [genderAllowed, setGenderAllowed] = useState<GenderAllowed>('All');
  const [rentPerMonth, setRentPerMonth] = useState('4500');
  const [deposit, setDeposit] = useState('5000');
  const [roomsAvailable, setRoomsAvailable] = useState(1);
  const [availableInDays, setAvailableInDays] = useState(0);
  const [amenities, setAmenities] = useState<string[]>(['Wi-Fi', '24x7 Water']);
  const [description, setDescription] = useState('');
  const [ownerName, setOwnerName] = useState('');

  const [lat, setLat] = useState(23.9924);
  const [lng, setLng] = useState(85.3637);
  const [mapQuery, setMapQuery] = useState('');

  const [existingUrls, setExistingUrls] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingListing) {
      setTitle(editingListing.title);
      setLocality(editingListing.locality);
      const locLower = editingListing.locality.toLowerCase();
      const matched = JHARKHAND_DISTRICTS.find(
        (d) =>
          locLower.includes(d.name.toLowerCase()) ||
          d.aliases?.some((a) => locLower.includes(a))
      );
      setCity(matched?.name || 'Hazaribagh');
      setRoomType(editingListing.roomType);
      setGenderAllowed(editingListing.genderAllowed);
      setRentPerMonth(String(editingListing.rentPerMonth || ''));
      setDeposit(String(editingListing.deposit || ''));
      setRoomsAvailable(editingListing.roomsAvailable);
      setAvailableInDays(editingListing.availableInDays);
      setAmenities(parseAmenities(editingListing.amenities));
      setDescription(editingListing.description);
      setOwnerName(editingListing.ownerName);
      setLat(editingListing.lat || 23.9924);
      setLng(editingListing.lng || 85.3637);
      setExistingUrls(parseImageUrls(editingListing));
      setSelectedFiles([]);
      setPreviewUrls([]);
    } else {
      setTitle('');
      setCity('Hazaribagh');
      setLocality('');
      setRoomType('Single Bed');
      setGenderAllowed('All');
      setRentPerMonth('4500');
      setDeposit('5000');
      setRoomsAvailable(1);
      setAvailableInDays(0);
      setAmenities(['Wi-Fi', '24x7 Water']);
      setDescription('');
      setOwnerName(userProfile?.name || firebaseUser?.displayName || '');
      setLat(23.9924);
      setLng(85.3637);
      setExistingUrls([]);
      setSelectedFiles([]);
      setPreviewUrls([]);
    }
  }, [open, editingListing, userProfile?.name, firebaseUser?.displayName]);

  if (!open) return null;

  const isFlat = isFlatType(roomType);
  const totalPhotos = existingUrls.length + selectedFiles.length;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const remaining = Math.max(0, 5 - totalPhotos);
    const toAdd = files.slice(0, remaining);
    if (files.length > remaining) {
      showToast('Maximum 5 photos allowed per stay', 'info');
    }
    setSelectedFiles((prev) => [...prev, ...toAdd]);
    setPreviewUrls((prev) => [...prev, ...toAdd.map((f) => URL.createObjectURL(f))]);
    e.target.value = '';
  };

  const searchMapLocation = async () => {
    const q = mapQuery.trim();
    if (!q) return;
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`
      );
      const data = await res.json();
      if (Array.isArray(data) && data[0]) {
        setLat(Number(parseFloat(data[0].lat).toFixed(6)));
        setLng(Number(parseFloat(data[0].lon).toFixed(6)));
        showToast('Map centered on search result', 'success');
      } else {
        showToast('Location not found on map', 'info');
      }
    } catch {
      showToast('Map search failed', 'error');
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation not supported', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(6)));
        setLng(Number(pos.coords.longitude.toFixed(6)));
        showToast('Pinned your current location', 'success');
      },
      () => showToast('Location permission denied', 'error'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser?.email) return;
    if (!title.trim() || !locality.trim()) {
      showToast('Please fill Property Title and Locality', 'error');
      return;
    }
    setSaving(true);
    try {
      let uploadedUrls: string[] = [];
      if (selectedFiles.length > 0) {
        uploadedUrls = await uploadListingPhotos(
          selectedFiles,
          firebaseUser.email
        );
      }
      const allUrls = [...existingUrls, ...uploadedUrls].slice(0, 5);
      const fullLocality = locality.toLowerCase().includes(city.toLowerCase())
        ? locality.trim()
        : `${locality.trim()}, ${city}`;

      const payload = {
        title: title.trim(),
        description: description.trim(),
        locality: fullLocality,
        rentPerMonth: Number(rentPerMonth) || 0,
        deposit: isFlat ? Number(deposit) || 0 : 0,
        roomType,
        roomsAvailable: Math.max(0, roomsAvailable),
        availableInDays: roomsAvailable === 0 ? availableInDays : 0,
        genderAllowed: isFlat ? 'All' : genderAllowed,
        amenities: amenities.join(', '),
        ownerName: ownerName.trim() || userProfile?.name || 'Rumly Host',
        ownerPhone: '', // Kept private on public listings
        ownerEmail: editingListing?.ownerEmail || firebaseUser.email.toLowerCase(),
        lat,
        lng,
        isVerified: editingListing ? editingListing.isVerified : false,
        imageUrl: allUrls[0] || '',
        imageUrls: allUrls.join(', '),
      };

      if (editingListing) {
        await updateDoc(doc(db, 'listings', editingListing.id), payload);
        showToast('Stay updated successfully', 'success');
      } else {
        await addDoc(collection(db, 'listings'), payload);
        showToast('Your stay has been published!', 'success');
      }
      onClose();
    } catch (err) {
      showToast('Failed to save property', 'error');
      handleFirestoreError(
        err,
        editingListing ? OperationType.UPDATE : OperationType.CREATE,
        editingListing ? `listings/${editingListing.id}` : 'listings'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-center roomee-canvas-bg">
      <div className="w-full max-w-[960px] h-full flex flex-col sm:px-4">
        {/* Header */}
        <div className="px-4 pt-5 pb-3 flex items-center gap-3 shrink-0">
          <button
            onClick={onClose}
            aria-label="Back"
            className="w-10 h-10 rounded-full glass-surface flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-xl font-bold">
              {editingListing ? 'Edit Stay Listing' : 'List Your Stay'}
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Up to 5 photos · Pin location · Instant publishing
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-4 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 items-start">
            <div className="space-y-4">
              {/* Photos */}
              <div className="glass-surface rounded-[24px] p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="font-ui text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Photos ({totalPhotos}/5)
                  </span>
                  {totalPhotos < 5 && (
                    <label className="px-3 py-1.5 rounded-full bg-[var(--accent-container)] text-[var(--on-accent-container)] font-ui text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                      <Camera className="w-3.5 h-3.5" />
                      Add Photos
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
              {existingUrls.map((url, idx) => (
                <div key={url} className="relative h-24 rounded-[16px] overflow-hidden">
                  <img src={url} alt="Existing stay" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setExistingUrls((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {previewUrls.map((url, idx) => (
                <div key={url} className="relative h-24 rounded-[16px] overflow-hidden">
                  <img src={url} alt="New upload" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
                      setPreviewUrls((prev) => prev.filter((_, i) => i !== idx));
                    }}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Core Details */}
          <div className="glass-surface rounded-[24px] p-4 space-y-3.5">
            <div>
              <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Property Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Scholar Haven Single Room"
                className="w-full h-11 px-3.5 rounded-[16px] glass-elevated text-sm outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  City *
                </label>
                <button
                  type="button"
                  onClick={() => setCityModalOpen(true)}
                  className="w-full h-11 px-3.5 rounded-[16px] glass-elevated text-sm text-left flex items-center justify-between cursor-pointer"
                >
                  <span className="truncate">{city}</span>
                  <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0" />
                </button>
              </div>
              <div>
                <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Locality / Area *
                </label>
                <input
                  type="text"
                  required
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g. Matwari"
                  className="w-full h-11 px-3.5 rounded-[16px] glass-elevated text-sm outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Room Type
                </label>
                <select
                  value={roomType}
                  onChange={(e) => {
                    const next = e.target.value as RoomType;
                    setRoomType(next);
                    if (isFlatType(next)) {
                      setGenderAllowed('All');
                    }
                  }}
                  className="w-full h-11 px-3 rounded-[16px] glass-elevated text-sm outline-none"
                >
                  {ROOM_TYPES.map((rt) => (
                    <option key={rt} value={rt}>
                      {rt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Rent / Month (₹) *
                </label>
                <input
                  type="number"
                  required
                  min={500}
                  value={rentPerMonth}
                  onChange={(e) => setRentPerMonth(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-[16px] glass-elevated text-sm outline-none tabular-nums"
                />
              </div>
            </div>

            {/* Deposit ONLY shown for 1BHK / 2BHK / 3BHK */}
            {isFlat && (
              <div>
                <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Security Deposit (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={deposit}
                  onChange={(e) => setDeposit(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-[16px] glass-elevated text-sm outline-none tabular-nums"
                />
              </div>
            )}

            {/* Gender Preference: Hidden for 1BHK/2BHK/3BHK (Flats) */}
            {!isFlat && (
              <div>
                <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Gender Preference
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['All', 'Boys', 'Girls'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGenderAllowed(g)}
                      className={`h-10 rounded-[18px] font-ui text-xs font-semibold cursor-pointer ${
                        genderAllowed === g
                          ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                          : 'glass-elevated text-[var(--text-primary)]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Rooms Available Stepper */}
            <div className="flex items-center justify-between pt-1">
              <div>
                <div className="font-ui text-xs font-semibold text-[var(--text-primary)]">
                  Rooms Available
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  Set 0 if currently occupied
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setRoomsAvailable((r) => Math.max(0, r - 1))}
                  className="w-9 h-9 rounded-full glass-elevated flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-display text-lg font-bold w-6 text-center tabular-nums">
                  {roomsAvailable}
                </span>
                <button
                  type="button"
                  onClick={() => setRoomsAvailable((r) => r + 1)}
                  className="w-9 h-9 rounded-full glass-elevated flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {roomsAvailable === 0 && (
              <div>
                <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Expected Availability
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: 'Full', days: 0 },
                    { label: '3 days', days: 3 },
                    { label: '7 days', days: 7 },
                    { label: '15 days', days: 15 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setAvailableInDays(opt.days)}
                      className={`h-9 rounded-[18px] font-ui text-xs font-semibold cursor-pointer ${
                        availableInDays === opt.days
                          ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                          : 'glass-elevated text-[var(--text-primary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            </div>
          </div>

          <div className="space-y-4">
              {/* Interactive Pin Location on Map */}
              <div className="glass-surface rounded-[24px] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-bold">Pin Location on Map</h3>
                <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                  {lat.toFixed(4)}, {lng.toFixed(4)} · Tap or drag pin
                </p>
              </div>
              <button
                type="button"
                onClick={useMyLocation}
                className="px-3 py-1.5 rounded-full bg-[var(--accent-container)] text-[var(--on-accent-container)] font-ui text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" />
                Use My Location
              </button>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={mapQuery}
                  onChange={(e) => setMapQuery(e.target.value)}
                  placeholder="Search street or landmark…"
                  className="w-full h-10 pl-9 pr-3 rounded-full glass-elevated text-xs outline-none"
                />
              </div>
              <button
                type="button"
                onClick={searchMapLocation}
                className="px-4 h-10 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-xs font-semibold cursor-pointer"
              >
                Find
              </button>
            </div>

            <LeafletMap
              lat={lat}
              lng={lng}
              interactive
              onChange={(nextLat, nextLng) => {
                setLat(nextLat);
                setLng(nextLng);
              }}
              heightClass="h-48"
            />
          </div>

          {/* Amenities & Description */}
          <div className="glass-surface rounded-[24px] p-4 space-y-3.5">
            <div>
              <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-2">
                Amenities
              </label>
              <div className="flex flex-wrap gap-1.5">
                {AMENITIES_OPTIONS.map((am) => {
                  const active = amenities.includes(am);
                  return (
                    <button
                      key={am}
                      type="button"
                      onClick={() =>
                        setAmenities((prev) =>
                          prev.includes(am) ? prev.filter((x) => x !== am) : [...prev, am]
                        )
                      }
                      className={`px-3 h-8 rounded-[18px] font-ui text-xs font-semibold cursor-pointer ${
                        active
                          ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                          : 'glass-elevated text-[var(--text-secondary)]'
                      }`}
                    >
                      {am}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Host Display Name
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Host name"
                className="w-full h-11 px-3.5 rounded-[16px] glass-elevated text-sm outline-none"
              />
            </div>

            <div>
              <label className="block font-ui text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Highlight nearby colleges, house rules, electricity terms…"
                className="w-full p-3.5 rounded-[16px] glass-elevated text-sm outline-none resize-none"
              />
            </div>
          </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full h-[52px] rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-sm font-semibold cursor-pointer shadow-lg disabled:opacity-50"
              >
                {saving
                  ? 'Publishing Stay…'
                  : editingListing
                  ? 'Save Changes'
                  : 'Publish Stay'}
              </button>
            </div>
          </div>
        </form>
      </div>

      <CityPickerModal
        open={cityModalOpen}
        onClose={() => setCityModalOpen(false)}
        selectedCity={city}
        mode="select"
        onSelectCity={(picked, coords) => {
          setCity(picked);
          if (coords) {
            setLat(coords.lat);
            setLng(coords.lng);
          } else {
            const match = JHARKHAND_DISTRICTS.find(
              (c) => c.name.toLowerCase() === picked.toLowerCase()
            );
            if (match) {
              setLat(match.lat);
              setLng(match.lng);
            }
          }
        }}
      />
    </div>
  );
};
