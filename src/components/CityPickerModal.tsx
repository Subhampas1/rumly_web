import React, { useMemo, useState } from 'react';
import { MapPin, Navigation, Search, Check, Globe } from 'lucide-react';
import { GlassBottomSheet } from './GlassBottomSheet';
import { JHARKHAND_DISTRICTS, countListingsByCity } from '../utils/helpers';
import { useRoomee } from '../context/RoomeeContext';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { sanitizeSearchInput } from '../utils/security';

interface CityPickerModalProps {
  open: boolean;
  onClose: () => void;
  selectedCity: string;
  onSelectCity: (city: string, coords?: { lat: number; lng: number }) => void;
  mode?: 'filter' | 'select';
}

export const CityPickerModal: React.FC<CityPickerModalProps> = ({
  open,
  onClose,
  selectedCity,
  onSelectCity,
  mode = 'filter',
}) => {
  const { listings, setUserCoords, showToast } = useRoomee();
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);

  const isSelectMode = mode === 'select';

  const listingCounts = useMemo(() => countListingsByCity(listings), [listings]);

  const sortedDistricts = useMemo(() => {
    return [...JHARKHAND_DISTRICTS].sort((a, b) => {
      const diff = (listingCounts[b.name] || 0) - (listingCounts[a.name] || 0);
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name);
    });
  }, [listingCounts]);

  const debouncedQuery = useDebouncedValue(query, 180);

  const filtered = useMemo(() => {
    const q = sanitizeSearchInput(debouncedQuery);
    if (!q) return sortedDistricts;
    return sortedDistricts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.aliases?.some((a) => a.includes(q))
    );
  }, [debouncedQuery, sortedDistricts]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast('Location access is unavailable in this browser', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setUserCoords({ lat: latitude, lng: longitude });
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const json = await res.json();
          const addr = json?.address || {};
          const rawArea = String(
            addr.county ||
              addr.state_district ||
              addr.city_district ||
              addr.city ||
              addr.town ||
              ''
          ).toLowerCase();
          const matchedDistrict = JHARKHAND_DISTRICTS.find(
            (d) =>
              rawArea.includes(d.name.toLowerCase()) ||
              d.aliases?.some((a) => rawArea.includes(a))
          );
          const label = matchedDistrict ? matchedDistrict.name : 'Current Location';
          onSelectCity(label, { lat: latitude, lng: longitude });
          showToast(`Location set to ${label}`, 'success');
        } catch {
          onSelectCity('Current Location', { lat: latitude, lng: longitude });
          showToast('Using current GPS location', 'success');
        } finally {
          setLocating(false);
          onClose();
        }
      },
      () => {
        setLocating(false);
        showToast('Could not fetch current location. Please allow permission.', 'error');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <GlassBottomSheet
      open={open}
      onClose={onClose}
      title={isSelectMode ? 'Select City' : 'Select City'}
      subtitle={
        isSelectMode
          ? 'All 24 cities of Jharkhand'
          : 'Browse stays across all 24 cities of Jharkhand'
      }
    >
      <div className="space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search city (e.g. Ranchi, Jamshedpur)…"
            className="w-full h-12 pl-11 pr-4 rounded-full glass-surface text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
        </div>

        {!isSelectMode && (
          <>
            <button
              onClick={handleUseCurrentLocation}
              disabled={locating}
              className="w-full flex items-center gap-3 p-3.5 rounded-[20px] bg-[var(--accent-container)] text-[var(--on-accent-container)] font-ui text-sm font-semibold cursor-pointer active:scale-[0.99] transition"
            >
              <div className="w-9 h-9 rounded-full bg-[var(--accent)] text-[var(--on-accent)] flex items-center justify-center shrink-0">
                <Navigation className="w-4 h-4" />
              </div>
              <div className="text-left flex-1">
                <div>{locating ? 'Detecting location…' : 'Use Current Location'}</div>
                <div className="text-xs opacity-75 font-normal">
                  Find nearby verified rooms using GPS
                </div>
              </div>
            </button>

            <button
              onClick={() => {
                onSelectCity('All Locations');
                onClose();
              }}
              className={`w-full flex items-center justify-between p-3.5 rounded-[20px] glass-surface cursor-pointer transition ${
                selectedCity === 'All Locations' ? 'ring-2 ring-[var(--accent)]' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-500/10 flex items-center justify-center text-[var(--accent)]">
                  <Globe className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <div className="font-ui text-sm font-semibold">All Locations</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    Browse stays across all 24 cities
                  </div>
                </div>
              </div>
              {selectedCity === 'All Locations' && (
                <Check className="w-4 h-4 text-[var(--accent)]" />
              )}
            </button>
          </>
        )}

        <div className="space-y-2">
          <div className="px-1 flex items-center justify-between">
            <span className="font-ui text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Jharkhand Cities
            </span>
            <span className="font-ui text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
              {filtered.length} / {JHARKHAND_DISTRICTS.length}
            </span>
          </div>

          {filtered.map((item) => {
            const active = selectedCity.toLowerCase() === item.name.toLowerCase();
            const count = listingCounts[item.name] || 0;
            return (
              <button
                key={item.name}
                onClick={() => {
                  onSelectCity(item.name, { lat: item.lat, lng: item.lng });
                  setQuery('');
                  onClose();
                }}
                className={`w-full flex items-center justify-between gap-2 p-3.5 rounded-[20px] glass-surface cursor-pointer transition ${
                  active ? 'ring-2 ring-[var(--accent)]' : 'hover:opacity-95'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[var(--accent)]/10 text-[var(--accent)] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="text-left min-w-0">
                    <div className="font-ui text-sm font-semibold truncate">{item.name}</div>
                    <div className="text-xs text-[var(--text-secondary)] truncate">
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {count > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--accent-container)] text-[var(--on-accent-container)] font-ui text-[11px] font-semibold tabular-nums">
                      {count} {count === 1 ? 'stay' : 'stays'}
                    </span>
                  )}
                  {active && <Check className="w-4 h-4 text-[var(--accent)] shrink-0" />}
                </div>
              </button>
            );
          })}

          {filtered.length === 0 && (
            <div className="p-5 rounded-[20px] glass-surface text-center">
              <p className="font-ui text-sm font-semibold text-[var(--text-primary)]">
                No matching city found
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Try searching one of Jharkhand&apos;s 24 cities (e.g. Ranchi, Hazaribagh, Dhanbad, Jamshedpur).
              </p>
            </div>
          )}
        </div>
      </div>
    </GlassBottomSheet>
  );
};
