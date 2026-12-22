import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Heart, MapPin, ShieldCheck, Building2 } from 'lucide-react';
import type { Listing } from '../types/roomee';
import { formatINR, isFullListing, parseImageUrls } from '../utils/helpers';

interface RoomCardProps {
  listing: Listing;
  isSaved: boolean;
  onToggleSaved: (id: string) => void;
  onOpen: (listing: Listing) => void;
}

export const RoomCard: React.FC<RoomCardProps> = ({
  listing,
  isSaved,
  onToggleSaved,
  onOpen,
}) => {
  const [imgError, setImgError] = useState(false);
  const [heartPop, setHeartPop] = useState(false);

  const photos = parseImageUrls(listing);
  const heroPhoto = photos[0];
  const full = isFullListing(listing);
  const upcoming = !full && (listing.roomsAvailable ?? 0) <= 0 && (listing.availableInDays ?? 0) > 0;

  const handleHeart = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHeartPop(true);
    setTimeout(() => setHeartPop(false), 300);
    onToggleSaved(listing.id);
  };

  return (
    <motion.article
      layout
      onClick={() => onOpen(listing)}
      whileTap={{ scale: 0.988 }}
      style={{
        filter: full ? 'saturate(0.10)' : undefined,
        opacity: full ? 0.78 : 1,
      }}
      className="relative h-[212px] w-full rounded-[24px] overflow-hidden cursor-pointer shadow-lg group select-none"
    >
      {/* Photo or styled fallback */}
      {heroPhoto && !imgError ? (
        <img
          src={heroPhoto}
          alt={listing.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center"
          style={{
            background:
              'linear-gradient(135deg, #27325B 0%, #3E4A84 55%, #5558F5 100%)',
          }}
        >
          <Building2 className="w-10 h-10 text-white/40 mb-1" />
          <span className="text-xs font-ui text-white/60">{listing.roomType}</span>
        </div>
      )}

      {/* Top & bottom gradient scrim */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(10,14,28,0.44) 0%, rgba(10,14,28,0.04) 40%, rgba(10,14,28,0.84) 100%)',
        }}
      />

      {/* Top row: status pills + heart */}
      <div className="relative z-10 flex items-start justify-between p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {listing.isVerified && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-ui font-semibold bg-[#E1F5EC] text-[#147451] shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified
            </span>
          )}
          {full && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-ui font-semibold bg-[#3E4557] text-[#F1F4FA] shadow-sm">
              Full
            </span>
          )}
          {upcoming && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-ui font-semibold bg-[#D97706] text-white shadow-sm">
              Available in {listing.availableInDays}d
            </span>
          )}
        </div>

        <motion.button
          onClick={handleHeart}
          animate={heartPop ? { scale: [1, 1.32, 0.92, 1] } : { scale: 1 }}
          transition={{ duration: 0.28 }}
          aria-label={isSaved ? 'Remove from saved' : 'Save stay'}
          className="w-9 h-9 rounded-full bg-black/35 backdrop-blur-md border border-white/25 flex items-center justify-center cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isSaved ? 'fill-[#FF4D67] text-[#FF4D67]' : 'text-white'
            }`}
          />
        </motion.button>
      </div>

      {/* Bottom row: Title + Locality | Frosted Rent capsule */}
      <div className="absolute bottom-0 inset-x-0 z-10 p-3.5 flex items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[17.5px] font-bold text-white leading-tight truncate drop-shadow-sm">
            {listing.title}
          </h3>
          <p className="flex items-center gap-1 text-[12px] text-white/90 mt-0.5 truncate">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{listing.locality}</span>
          </p>
        </div>

        <div
          className="shrink-0 flex items-center gap-2 pl-3 pr-1.5 py-1.5 rounded-full border border-white/20 backdrop-blur-md"
          style={{ background: 'rgba(18, 22, 36, 0.6)' }}
        >
          <span className="font-display text-[13px] font-bold text-white tabular-nums whitespace-nowrap">
            {formatINR(listing.rentPerMonth)} <span className="text-[11px] font-normal text-white/80">/mo</span>
          </span>
          <span className="w-6 h-6 rounded-full bg-white text-[#151828] flex items-center justify-center">
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </motion.article>
  );
};
