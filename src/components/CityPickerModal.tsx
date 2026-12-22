import React, { useMemo, useState } from 'react';
import { MapPin, Navigation, Search, Check, Globe } from 'lucide-react';
import { GlassBottomSheet } from './GlassBottomSheet';
import { CITY_LOCALITY_SUGGESTIONS } from '../utils/helpers';
import { useRoomee } from '../context/RoomeeContext';

interface CityPickerModalProps {
  open: boolean;
  onClose: () => void;
  selectedCity: string;
  onSelectCity: (city: string, coords?: { lat: number; lng: number }) => void;
}

export const CityPickerModal: React.FC<CityPickerModalProps> = ({
  open,
  onClose,
  selectedCity,
  onSelectCity,
}) => {
  const { setUserCoords, showToast } = useRoomee();
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CITY_LOCALITY_SUGGESTIONS;
    return CITY_LOCALITY_SUGGESTIONS.filter(
      (c) => c.name.toLowerCase().includes(q) || c.subtitle.toLowerCase().includes(q)
    );
  }, [query]);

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
          const area =
            addr.suburb ||
            addr.neighbourhood ||
            addr.city_district ||
            addr.city ||
            addr.town ||
            'Current Location';
          onSelectCity(area, { lat: latitude, lng: longitude });
          showToast(`Location set to ${area}`, 'success');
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
      title="Select City or Locality"
      subtitle="Choose where you want to discover stays"
    >
      <div className="space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search locality or city…"
            className="w-full h-12 pl-11 pr-4 rounded-full glass-surface text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
        </div>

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
                Browse stays across every city
              </div>
            </div>
          </div>
          {selectedCity === 'All Locations' && (
            <Check className="w-4 h-4 text-[var(--accent)]" />
          )}
        </button>

        <div className="space-y-2">
          {filtered.map((item) => {
            const active = selectedCity.toLowerCase() === item.name.toLowerCase();
            return (
              <button
                key={item.name}
                onClick={() => {
                  onSelectCity(item.name, { lat: item.lat, lng: item.lng });
                  onClose();
                }}
                className={`w-full flex items-center justify-between p-3.5 rounded-[20px] glass-surface cursor-pointer transition ${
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
                {active && <Check className="w-4 h-4 text-[var(--accent)] shrink-0" />}
              </button>
            );
          })}

          {query.trim() && filtered.length === 0 && (
            <button
              onClick={() => {
                onSelectCity(query.trim());
                onClose();
              }}
              className="w-full p-3.5 rounded-[20px] glass-surface text-left font-ui text-sm font-semibold text-[var(--accent)] cursor-pointer"
            >
              Use "{query.trim()}" as location filter
            </button>
          )}
        </div>
      </div>
    </GlassBottomSheet>
  );
};
