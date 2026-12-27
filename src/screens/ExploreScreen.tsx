import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  MapPin,
  Search,
  SlidersHorizontal,
  ArrowUp,
  Home,
  Plus,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useRoomee } from '../context/RoomeeContext';
import type { Listing } from '../types/roomee';
import {
  CITY_LOCALITY_SUGGESTIONS,
  haversineKm,
  isFlatType,
  isFullListing,
  listingMatchesCity,
  parseAmenities,
} from '../utils/helpers';
import { t } from '../utils/i18n';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { sanitizeSearchInput } from '../utils/security';
import { RoomCard } from '../components/RoomCard';
import { CityPickerModal } from '../components/CityPickerModal';
import { FilterSheet } from '../components/FilterSheet';

interface ExploreScreenProps {
  onOpenListing: (listing: Listing) => void;
  onOpenNotifications: () => void;
  onRequireAuth: () => void;
  onOpenAddProperty: () => void;
}

const PAGE_SIZE = 12;

export const ExploreScreen: React.FC<ExploreScreenProps> = ({
  onOpenListing,
  onOpenNotifications,
  onRequireAuth,
  onOpenAddProperty,
}) => {
  const {
    listings,
    listingsLoading,
    listingsError,
    hasMoreListingsFromServer,
    loadingMoreListings,
    loadMoreListings,
    refreshListings,
    savedIds,
    toggleSaved,
    filters,
    setFilters,
    resetFilters,
    userCoords,
    unreadNotificationCount,
    userProfile,
    language,
  } = useRoomee();

  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [budgetPanelOpen, setBudgetPanelOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [refreshing, setRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const pullActiveRef = useRef(false);
  const PULL_THRESHOLD = 64;
  const PULL_MAX = 96;

  const debouncedSearch = useDebouncedValue(filters.searchQuery, 250);
  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    debouncedSearch,
    filters.selectedCity,
    filters.gender,
    filters.maxBudget,
    filters.roomTypes,
    filters.locality,
    filters.maxDistanceKm,
    filters.sortBy,
    filters.onlyVerified,
    filters.onlyAvailable,
    filters.onlySaved,
    filters.amenities,
  ]);

  const isHostOrAdmin =
    userProfile?.role === 'Room Lister' || userProfile?.role === 'Admin';

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.gender !== 'All') count++;
    if (filters.maxBudget !== null) count++;
    if (filters.roomTypes.length > 0) count++;
    if (filters.locality) count++;
    if (filters.maxDistanceKm !== null) count++;
    if (filters.onlyVerified) count++;
    if (filters.onlyAvailable) count++;
    if (filters.onlySaved) count++;
    if (filters.amenities.length > 0) count++;
    if (filters.searchQuery.trim()) count++;
    return count;
  }, [filters]);

  const availableLocalities = useMemo(() => {
    const set = new Set<string>();
    listings.forEach((l) => {
      if (l.locality) set.add(l.locality);
    });
    return Array.from(set).sort();
  }, [listings]);

  const hubCoords = useMemo(() => {
    if (userCoords) return userCoords;
    const found = CITY_LOCALITY_SUGGESTIONS.find(
      (c) => c.name.toLowerCase() === filters.selectedCity.toLowerCase()
    );
    return found ? { lat: found.lat, lng: found.lng } : { lat: 23.9924, lng: 85.3637 };
  }, [userCoords, filters.selectedCity]);

  const filteredListings = useMemo(() => {
    const q = sanitizeSearchInput(debouncedSearch);

    const list = listings.filter((item) => {
      if (q) {
        const hay = `${item.title} ${item.locality} ${item.description} ${item.roomType} ${item.amenities}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (!listingMatchesCity(item, filters.selectedCity)) {
        return false;
      }

      if (filters.gender !== 'All') {
        if (item.genderAllowed !== 'All' && item.genderAllowed !== filters.gender) {
          return false;
        }
      }

      if (filters.maxBudget !== null && item.rentPerMonth > filters.maxBudget) {
        return false;
      }

      if (filters.roomTypes.length > 0) {
        const matchesRoomType =
          filters.roomTypes.includes(item.roomType) ||
          (filters.roomTypes.every((rt) => isFlatType(rt)) && isFlatType(item.roomType));
        if (!matchesRoomType) return false;
      }

      if (filters.locality && item.locality !== filters.locality) {
        return false;
      }

      if (filters.maxDistanceKm !== null && item.lat && item.lng) {
        const km = haversineKm(hubCoords.lat, hubCoords.lng, item.lat, item.lng);
        if (km > filters.maxDistanceKm) return false;
      }

      if (filters.onlyVerified && !item.isVerified) return false;
      if (filters.onlyAvailable && isFullListing(item)) return false;
      if (filters.onlySaved && !savedSet.has(item.id)) return false;

      if (filters.amenities.length > 0) {
        const itemAm = parseAmenities(item.amenities).map((a) => a.toLowerCase());
        const hasAll = filters.amenities.every((req) =>
          itemAm.some((a) => a.includes(req.toLowerCase()))
        );
        if (!hasAll) return false;
      }

      return true;
    });

    // Availability Sorting: Full listings ALWAYS sort to the bottom
    return [...list].sort((a, b) => {
      const aFull = isFullListing(a) ? 1 : 0;
      const bFull = isFullListing(b) ? 1 : 0;
      if (aFull !== bFull) return aFull - bFull;

      if (filters.sortBy === 'rent_asc') return a.rentPerMonth - b.rentPerMonth;
      if (filters.sortBy === 'rent_desc') return b.rentPerMonth - a.rentPerMonth;
      if (filters.sortBy === 'recommended') {
        if (a.isVerified !== b.isVerified) return a.isVerified ? -1 : 1;
        return a.rentPerMonth - b.rentPerMonth;
      }
      return 0;
    });
  }, [listings, filters, debouncedSearch, savedSet, hubCoords]);

  const displayedListings = filteredListings.slice(0, visibleCount);
  const hasMoreClient = visibleCount < filteredListings.length;
  const hasMore = hasMoreClient || hasMoreListingsFromServer;

  const handleLoadMore = async () => {
    const nextVisible = visibleCount + PAGE_SIZE;
    setVisibleCount(nextVisible);
    if (hasMoreListingsFromServer && nextVisible >= filteredListings.length) {
      await loadMoreListings();
    }
  };

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await refreshListings();
    } finally {
      setTimeout(() => {
        setRefreshing(false);
        setPullDistance(0);
      }, 450);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const el = scrollContainerRef.current;
    if (!el || el.scrollTop > 0 || refreshing) {
      touchStartYRef.current = null;
      pullActiveRef.current = false;
      return;
    }
    touchStartYRef.current = e.touches[0].clientY;
    pullActiveRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null || refreshing) return;
    const el = scrollContainerRef.current;
    if (!el || el.scrollTop > 0) {
      touchStartYRef.current = null;
      pullActiveRef.current = false;
      setIsPulling(false);
      setPullDistance(0);
      return;
    }
    const delta = e.touches[0].clientY - touchStartYRef.current;
    if (delta > 6) {
      pullActiveRef.current = true;
      setIsPulling(true);
      setPullDistance(Math.min(delta * 0.48, PULL_MAX));
    } else if (pullActiveRef.current) {
      setPullDistance(0);
    }
  };

  const handleTouchEnd = () => {
    if (pullActiveRef.current && pullDistance >= PULL_THRESHOLD) {
      setPullDistance(52);
      setIsPulling(false);
      void handleRefresh();
    } else {
      setIsPulling(false);
      setPullDistance(0);
    }
    touchStartYRef.current = null;
    pullActiveRef.current = false;
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setShowScrollTop(e.currentTarget.scrollTop > 360);
  };

  const isAllStaysSelected =
    filters.gender === 'All' &&
    filters.maxBudget === null &&
    filters.roomTypes.length === 0 &&
    !filters.onlyVerified &&
    !filters.onlyAvailable &&
    !filters.onlySaved;

  const isFlatsSelected =
    filters.roomTypes.length === 3 &&
    filters.roomTypes.every((rt) => isFlatType(rt));

  const indicatorOffset = refreshing ? 52 : pullDistance;
  const pullProgress = Math.min(pullDistance / PULL_THRESHOLD, 1);

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="relative h-full overflow-y-auto overscroll-y-contain no-scrollbar pb-28 lg:pb-10"
    >
      {/* Pull-to-Refresh Indicator */}
      <div
        aria-hidden={!refreshing && pullDistance === 0}
        className="pointer-events-none flex justify-center overflow-hidden"
        style={{
          height: `${indicatorOffset}px`,
          transition: isPulling ? 'none' : 'height 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div
          className="mt-3 w-9 h-9 rounded-full glass-elevated flex items-center justify-center shadow-md"
          style={{
            opacity: refreshing ? 1 : Math.min(pullProgress * 1.15, 1),
            transform: `scale(${refreshing ? 1 : 0.72 + pullProgress * 0.28})`,
          }}
        >
          <RefreshCw
            className={`w-4 h-4 text-[var(--accent)] ${refreshing ? 'animate-spin' : ''}`}
            style={
              refreshing
                ? undefined
                : { transform: `rotate(${Math.round(pullProgress * 220)}deg)` }
            }
          />
        </div>
      </div>

      <div className="px-4 sm:px-6 lg:px-10 pt-5 pb-3">
        {/* Minimal Header + Inline Search on md+ */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3.5 mb-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-tight text-[var(--text-primary)] leading-none">
                <span className="lg:hidden">Rumly</span>
                <span className="hidden lg:inline">{t(language, 'explore')}</span>
              </h1>
              <button
                onClick={() => setCityPickerOpen(true)}
                className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-ui font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition"
              >
                <MapPin className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>{filters.selectedCity}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex md:hidden items-center gap-2">
              {activeFilterCount > 0 && (
                <button
                  onClick={() => {
                    resetFilters();
                    setBudgetPanelOpen(false);
                  }}
                  className="h-9 px-3.5 rounded-full glass-surface font-ui text-xs font-semibold text-[var(--accent)] flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t(language, 'reset')}
                </button>
              )}
              <button
                onClick={onOpenNotifications}
                aria-label="Notifications"
                className="relative w-10 h-10 rounded-full glass-surface flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
              >
                <Bell className="w-[18px] h-[18px]" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--favorite-rose)] text-white text-[10px] font-ui font-bold flex items-center justify-center tabular-nums shadow">
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Floating Glass Search Bar (52px tall pill) + Desktop Actions */}
          <div className="flex items-center gap-2.5 flex-1 md:max-w-[540px] lg:max-w-[600px]">
            <div className="relative flex-1 h-[52px] rounded-full glass-surface flex items-center pl-4 pr-1.5 gap-2.5">
              <Search className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
              <input
                type="text"
                value={filters.searchQuery}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, searchQuery: e.target.value }))
                }
                placeholder={t(language, 'searchPlaceholder')}
                className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] outline-none min-w-0"
              />
              <button
                onClick={() => setFilterSheetOpen(true)}
                aria-label="Open filters"
                className="relative w-10 h-10 rounded-full bg-[var(--accent)] text-[var(--on-accent)] flex items-center justify-center shrink-0 cursor-pointer shadow-sm"
              >
                <SlidersHorizontal className="w-4 h-4" />
                {activeFilterCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[var(--favorite-rose)] text-white text-[10px] font-ui font-bold flex items-center justify-center tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            <div className="hidden md:flex items-center gap-2 shrink-0">
              {activeFilterCount > 0 && (
                <button
                  onClick={() => {
                    resetFilters();
                    setBudgetPanelOpen(false);
                  }}
                  className="h-10 px-3.5 rounded-full glass-surface font-ui text-xs font-semibold text-[var(--accent)] flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t(language, 'reset')}
                </button>
              )}
              <button
                onClick={onOpenNotifications}
                aria-label="Notifications"
                className="relative w-10 h-10 rounded-full glass-surface flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
              >
                <Bell className="w-[18px] h-[18px]" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--favorite-rose)] text-white text-[10px] font-ui font-bold flex items-center justify-center tabular-nums shadow">
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Compact Horizontally Scrollable Glass Category Chips (34px tall, 12px text) */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            {
              key: 'all',
              label: t(language, 'allStays'),
              active: isAllStaysSelected,
              onClick: () => {
                resetFilters();
                setBudgetPanelOpen(false);
              },
            },
            {
              key: 'boys',
              label: t(language, 'boys'),
              active: filters.gender === 'Boys',
              onClick: () =>
                setFilters((p) => ({
                  ...p,
                  gender: p.gender === 'Boys' ? 'All' : 'Boys',
                })),
            },
            {
              key: 'girls',
              label: t(language, 'girls'),
              active: filters.gender === 'Girls',
              onClick: () =>
                setFilters((p) => ({
                  ...p,
                  gender: p.gender === 'Girls' ? 'All' : 'Girls',
                })),
            },
            {
              key: 'budget',
              label: filters.maxBudget
                ? `≤ ₹${Math.round(filters.maxBudget / 1000)}k`
                : t(language, 'budget'),
              active: budgetPanelOpen || filters.maxBudget !== null,
              onClick: () => setBudgetPanelOpen((v) => !v),
            },
            {
              key: 'single',
              label: t(language, 'single'),
              active:
                filters.roomTypes.length === 1 &&
                filters.roomTypes[0] === 'Single Bed',
              onClick: () =>
                setFilters((p) => ({
                  ...p,
                  roomTypes:
                    p.roomTypes.length === 1 && p.roomTypes[0] === 'Single Bed'
                      ? []
                      : ['Single Bed'],
                })),
            },
            {
              key: 'double',
              label: t(language, 'double'),
              active:
                filters.roomTypes.length === 1 &&
                filters.roomTypes[0] === 'Double Bed',
              onClick: () =>
                setFilters((p) => ({
                  ...p,
                  roomTypes:
                    p.roomTypes.length === 1 && p.roomTypes[0] === 'Double Bed'
                      ? []
                      : ['Double Bed'],
                })),
            },
            {
              key: 'flats',
              label: t(language, 'flats'),
              active: isFlatsSelected,
              onClick: () =>
                setFilters((p) => ({
                  ...p,
                  roomTypes: isFlatsSelected ? [] : ['1BHK', '2BHK', '3BHK'],
                })),
            },
            {
              key: 'verified',
              label: t(language, 'verified'),
              active: filters.onlyVerified,
              onClick: () =>
                setFilters((p) => ({ ...p, onlyVerified: !p.onlyVerified })),
            },
            {
              key: 'available',
              label: t(language, 'available'),
              active: filters.onlyAvailable,
              onClick: () =>
                setFilters((p) => ({ ...p, onlyAvailable: !p.onlyAvailable })),
            },
            {
              key: 'saved',
              label: `${t(language, 'saved')} (${savedIds.length})`,
              active: filters.onlySaved,
              onClick: () =>
                setFilters((p) => ({ ...p, onlySaved: !p.onlySaved })),
            },
          ].map((chip) => (
            <button
              key={chip.key}
              onClick={chip.onClick}
              className={`h-[34px] px-3.5 rounded-[20px] font-ui text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                chip.active
                  ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)] shadow-sm'
                  : 'glass-surface text-[var(--text-primary)]'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Collapsible Quick Budget Slider / Presets */}
        <AnimatePresence>
          {budgetPanelOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-3 p-4 rounded-[20px] glass-surface">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-ui text-xs font-bold text-[var(--text-secondary)]">
                    Quick Budget
                  </span>
                  <span className="font-display text-xs font-bold text-[var(--accent)] tabular-nums">
                    {filters.maxBudget
                      ? `Up to ₹${filters.maxBudget.toLocaleString('en-IN')}/mo`
                      : 'Any'}
                  </span>
                </div>
                <input
                  type="range"
                  min={2000}
                  max={25000}
                  step={500}
                  value={filters.maxBudget ?? 25000}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setFilters((p) => ({ ...p, maxBudget: v >= 25000 ? null : v }));
                  }}
                  className="w-full accent-[var(--accent)] mb-2.5 cursor-pointer"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'Any', val: null },
                    { label: 'Under ₹4k', val: 4000 },
                    { label: '₹4k–₹7k', val: 7000 },
                    { label: '₹7k–₹12k', val: 12000 },
                    { label: '₹12k+', val: 30000 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      onClick={() =>
                        setFilters((prev) => ({ ...prev, maxBudget: p.val }))
                      }
                      className={`px-3 h-7 rounded-[20px] font-ui text-[11px] font-semibold cursor-pointer ${
                        filters.maxBudget === p.val
                          ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                          : 'bg-black/5 dark:bg-white/10 text-[var(--text-secondary)]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Responsive Multi-Column Feed */}
      <div className="px-4 sm:px-6 lg:px-10 space-y-5">
        {listingsLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-[212px] w-full rounded-[24px] skeleton-shimmer border border-white/20"
              />
            ))}
          </div>
        )}

        {!listingsLoading && listingsError && (
          <div className="glass-surface rounded-[24px] p-6 text-center max-w-md mx-auto">
            <p className="font-ui text-sm font-semibold text-[var(--rejected-fg)] mb-4">
              {listingsError}
            </p>
            <div className="flex items-center justify-center gap-2.5">
              {listingsError.toLowerCase().includes('sign in') && (
                <button
                  onClick={onRequireAuth}
                  className="px-5 py-2.5 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-xs font-semibold cursor-pointer"
                >
                  Sign In
                </button>
              )}
              <button
                onClick={handleRefresh}
                className="px-5 py-2.5 rounded-full glass-elevated font-ui text-xs font-semibold cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {!listingsLoading && !listingsError && filteredListings.length === 0 && (
          <div className="glass-surface rounded-[24px] p-8 text-center max-w-md mx-auto">
            <Home className="w-10 h-10 mx-auto mb-3 text-[var(--accent)] opacity-75" />
            <h3 className="font-display text-lg font-bold mb-1">
              No stays match these filters
            </h3>
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              Try switching to All Locations or clearing active filters.
            </p>
            <div className="flex items-center justify-center gap-2.5">
              {filters.selectedCity !== 'All Locations' && (
                <button
                  onClick={() =>
                    setFilters((p) => ({ ...p, selectedCity: 'All Locations' }))
                  }
                  className="px-4 py-2 rounded-full glass-elevated font-ui text-xs font-semibold cursor-pointer"
                >
                  Show All Locations
                </button>
              )}
              <button
                onClick={resetFilters}
                className="px-4 py-2 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-xs font-semibold cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          </div>
        )}

        {!listingsLoading && displayedListings.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5">
            {displayedListings.map((listing) => (
              <RoomCard
                key={listing.id}
                listing={listing}
                isSaved={savedSet.has(listing.id)}
                onToggleSaved={toggleSaved}
                onOpen={onOpenListing}
              />
            ))}
          </div>
        )}

        {hasMore && (
          <div className="pt-2 flex justify-center">
            <button
              onClick={handleLoadMore}
              disabled={loadingMoreListings}
              className="px-6 h-11 rounded-full glass-surface font-ui text-xs font-semibold text-[var(--accent)] cursor-pointer hover:opacity-90 disabled:opacity-60"
            >
              {loadingMoreListings
                ? 'Loading more stays…'
                : hasMoreClient
                ? `${t(language, 'loadMore')} (${filteredListings.length - visibleCount}${hasMoreListingsFromServer ? '+' : ''} left)`
                : t(language, 'loadMore')}
            </button>
          </div>
        )}
      </div>

      {/* Floating Action Buttons (Host Add Stay + Scroll to Top) */}
      <div className="fixed bottom-24 lg:bottom-8 right-4 sm:right-6 lg:right-10 z-20 flex flex-col items-end gap-2.5 pointer-events-none">
        {showScrollTop && (
          <button
            onClick={() =>
              scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
            }
            aria-label="Scroll to top"
            className="pointer-events-auto w-11 h-11 rounded-full glass-elevated flex items-center justify-center text-[var(--text-primary)] cursor-pointer shadow-lg"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}
        {isHostOrAdmin && (
          <button
            onClick={onOpenAddProperty}
            aria-label="List Your Stay"
            title="List Your Stay"
            className="pointer-events-auto w-14 h-14 rounded-full bg-[var(--accent)] text-[var(--on-accent)] flex items-center justify-center cursor-pointer shadow-xl active:scale-95 transition-transform"
          >
            <div className="relative">
              <Home className="w-5 h-5" />
              <Plus className="w-3 h-3 absolute -top-1 -right-1.5 stroke-[3]" />
            </div>
          </button>
        )}
      </div>

      <CityPickerModal
        open={cityPickerOpen}
        onClose={() => setCityPickerOpen(false)}
        selectedCity={filters.selectedCity}
        onSelectCity={(city) =>
          setFilters((p) => ({ ...p, selectedCity: city }))
        }
      />

      <FilterSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        filters={filters}
        availableLocalities={availableLocalities}
        onApply={(next) => setFilters(next)}
        onReset={resetFilters}
      />
    </div>
  );
};
