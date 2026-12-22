import React, { useEffect, useState } from 'react';
import { RotateCcw, Check } from 'lucide-react';
import { GlassBottomSheet } from './GlassBottomSheet';
import { AMENITIES_OPTIONS, ROOM_TYPES, formatINR } from '../utils/helpers';
import type { FilterState, RoomType, SortOrder } from '../types/roomee';

interface FilterSheetProps {
  open: boolean;
  onClose: () => void;
  filters: FilterState;
  availableLocalities: string[];
  onApply: (next: FilterState) => void;
  onReset: () => void;
}

const BUDGET_PRESETS: Array<{ label: string; max: number | null }> = [
  { label: 'Any', max: null },
  { label: 'Under ₹4k', max: 4000 },
  { label: '₹4k–₹7k', max: 7000 },
  { label: '₹7k–₹12k', max: 12000 },
  { label: '₹12k+', max: 30000 },
];

export const FilterSheet: React.FC<FilterSheetProps> = ({
  open,
  onClose,
  filters,
  availableLocalities,
  onApply,
  onReset,
}) => {
  const [draft, setDraft] = useState<FilterState>(filters);

  useEffect(() => {
    if (open) setDraft(filters);
  }, [open, filters]);

  const toggleRoomType = (rt: RoomType) => {
    setDraft((prev) => ({
      ...prev,
      roomTypes: prev.roomTypes.includes(rt)
        ? prev.roomTypes.filter((x) => x !== rt)
        : [...prev.roomTypes, rt],
    }));
  };

  const toggleAmenity = (am: string) => {
    setDraft((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(am)
        ? prev.amenities.filter((x) => x !== am)
        : [...prev.amenities, am],
    }));
  };

  return (
    <GlassBottomSheet
      open={open}
      onClose={onClose}
      title="Filter Stays"
      subtitle="Refine by budget, room type, distance & amenities"
      footer={
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              onReset();
              onClose();
            }}
            className="h-12 px-5 rounded-full glass-surface font-ui text-sm font-semibold text-[var(--text-secondary)] flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
          <button
            onClick={() => {
              onApply(draft);
              onClose();
            }}
            className="flex-1 h-12 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-sm font-semibold cursor-pointer shadow-md active:scale-[0.99] transition"
          >
            Apply Filters
          </button>
        </div>
      }
    >
      <div className="space-y-6 pb-2">
        {/* Gender Preference */}
        <div>
          <label className="block font-ui text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2.5">
            Gender Preference
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['All', 'Boys', 'Girls'] as const).map((g) => {
              const active = draft.gender === g;
              return (
                <button
                  key={g}
                  onClick={() => setDraft((p) => ({ ...p, gender: g }))}
                  className={`h-10 rounded-[20px] font-ui text-xs font-semibold cursor-pointer transition ${
                    active
                      ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                      : 'glass-surface text-[var(--text-primary)]'
                  }`}
                >
                  {g === 'All' ? 'All Stays' : g}
                </button>
              );
            })}
          </div>
        </div>

        {/* Budget Range */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="font-ui text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Max Monthly Budget
            </label>
            <span className="font-display text-sm font-bold text-[var(--accent)] tabular-nums">
              {draft.maxBudget ? `Up to ${formatINR(draft.maxBudget)}` : 'Any Budget'}
            </span>
          </div>
          <input
            type="range"
            min={2000}
            max={25000}
            step={500}
            value={draft.maxBudget ?? 25000}
            onChange={(e) => {
              const val = Number(e.target.value);
              setDraft((p) => ({ ...p, maxBudget: val >= 25000 ? null : val }));
            }}
            className="w-full accent-[var(--accent)] cursor-pointer mb-3"
          />
          <div className="flex flex-wrap gap-2">
            {BUDGET_PRESETS.map((preset) => {
              const active = draft.maxBudget === preset.max;
              return (
                <button
                  key={preset.label}
                  onClick={() => setDraft((p) => ({ ...p, maxBudget: preset.max }))}
                  className={`px-3.5 h-8 rounded-[20px] font-ui text-xs font-semibold cursor-pointer transition ${
                    active
                      ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                      : 'glass-surface text-[var(--text-secondary)]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Room Type */}
        <div>
          <label className="block font-ui text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2.5">
            Room Type
          </label>
          <div className="flex flex-wrap gap-2">
            {ROOM_TYPES.map((rt) => {
              const active = draft.roomTypes.includes(rt);
              return (
                <button
                  key={rt}
                  onClick={() => toggleRoomType(rt)}
                  className={`px-3.5 h-9 rounded-[20px] font-ui text-xs font-semibold cursor-pointer transition ${
                    active
                      ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                      : 'glass-surface text-[var(--text-primary)]'
                  }`}
                >
                  {rt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Locality */}
        <div>
          <label className="block font-ui text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
            Locality
          </label>
          <select
            value={draft.locality}
            onChange={(e) => setDraft((p) => ({ ...p, locality: e.target.value }))}
            className="w-full h-11 px-4 rounded-[20px] glass-surface text-sm text-[var(--text-primary)] outline-none"
          >
            <option value="">All Localities</option>
            {availableLocalities.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        {/* Landmark Distance */}
        <div>
          <label className="block font-ui text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2.5">
            Distance from Selected Hub
          </label>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'Any', km: null },
              { label: '≤ 2 km', km: 2 },
              { label: '≤ 5 km', km: 5 },
              { label: '≤ 10 km', km: 10 },
            ].map((opt) => {
              const active = draft.maxDistanceKm === opt.km;
              return (
                <button
                  key={opt.label}
                  onClick={() => setDraft((p) => ({ ...p, maxDistanceKm: opt.km }))}
                  className={`h-9 rounded-[20px] font-ui text-xs font-semibold cursor-pointer transition ${
                    active
                      ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                      : 'glass-surface text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sort Order */}
        <div>
          <label className="block font-ui text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2.5">
            Sort Order
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'recommended', label: 'Recommended' },
                { id: 'rent_asc', label: 'Rent: Low to High' },
                { id: 'rent_desc', label: 'Rent: High to Low' },
                { id: 'newest', label: 'Recently Added' },
              ] as Array<{ id: SortOrder; label: string }>
            ).map((s) => {
              const active = draft.sortBy === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setDraft((p) => ({ ...p, sortBy: s.id }))}
                  className={`h-10 px-3 rounded-[20px] font-ui text-xs font-semibold cursor-pointer transition ${
                    active
                      ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                      : 'glass-surface text-[var(--text-primary)]'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Availability Toggles */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={() => setDraft((p) => ({ ...p, onlyVerified: !p.onlyVerified }))}
            className={`h-11 px-3.5 rounded-[20px] font-ui text-xs font-semibold flex items-center justify-between cursor-pointer transition ${
              draft.onlyVerified
                ? 'bg-[var(--verified-bg)] text-[var(--verified-fg)] ring-1 ring-[var(--verified-fg)]/30'
                : 'glass-surface text-[var(--text-primary)]'
            }`}
          >
            <span>Verified Only</span>
            {draft.onlyVerified && <Check className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setDraft((p) => ({ ...p, onlyAvailable: !p.onlyAvailable }))}
            className={`h-11 px-3.5 rounded-[20px] font-ui text-xs font-semibold flex items-center justify-between cursor-pointer transition ${
              draft.onlyAvailable
                ? 'bg-[var(--accent-container)] text-[var(--on-accent-container)] ring-1 ring-[var(--accent)]/40'
                : 'glass-surface text-[var(--text-primary)]'
            }`}
          >
            <span>Available Now</span>
            {draft.onlyAvailable && <Check className="w-4 h-4" />}
          </button>
        </div>

        {/* Amenities Multi-Select */}
        <div>
          <label className="block font-ui text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2.5">
            Amenities
          </label>
          <div className="flex flex-wrap gap-2">
            {AMENITIES_OPTIONS.map((am) => {
              const active = draft.amenities.includes(am);
              return (
                <button
                  key={am}
                  onClick={() => toggleAmenity(am)}
                  className={`px-3 h-8 rounded-[20px] font-ui text-xs font-semibold cursor-pointer transition ${
                    active
                      ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                      : 'glass-surface text-[var(--text-secondary)]'
                  }`}
                >
                  {am}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </GlassBottomSheet>
  );
};
