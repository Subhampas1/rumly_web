import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Heart, ShieldCheck, CalendarCheck2, Headphones, Sparkles, Tag, MapPin } from 'lucide-react';
import { RoomeeLogo } from './RoomeeLogo';

interface OnboardingFlowProps {
  onComplete: () => void;
}

const SLIDE_1_IMG = '/src/assets/images/onboarding_slide_1_1797480394596.jpg';
const SLIDE_2_CARD_IMG = '/src/assets/images/onboarding_slide_2_card_1797480394966.jpg';
const SLIDE_3_IMG = '/src/assets/images/onboarding_slide_3_1797480395447.jpg';

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ onComplete }) => {
  const [slide, setSlide] = useState(0);

  const next = () => {
    if (slide < 2) setSlide((s) => s + 1);
    else onComplete();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center roomee-canvas-bg sm:p-6">
      <div className="relative w-full h-full sm:max-w-[680px] lg:max-w-[920px] sm:h-[88vh] sm:max-h-[820px] sm:rounded-[34px] overflow-hidden shadow-2xl bg-[#0B1224]">
        <AnimatePresence mode="wait">
          {slide === 0 && (
            <motion.div
              key="slide-0"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full h-full flex flex-col justify-between"
            >
              {/* Photo background */}
              <img
                src={SLIDE_1_IMG}
                alt="Modern student apartment residence"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
              {/* Top sky blend & dark bottom scrim */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(12,24,46,0.52) 0%, rgba(12,24,46,0.12) 38%, rgba(8,13,27,0.78) 68%, rgba(8,13,27,0.96) 100%)',
                }}
              />

              {/* Top bar */}
              <div className="relative z-10 flex items-center justify-between px-6 pt-6">
                <div className="flex items-center gap-2.5">
                  <RoomeeLogo size={36} radius={11} />
                  <span className="font-display text-xl font-bold text-white tracking-tight">
                    Rumly
                  </span>
                </div>
                <button
                  onClick={onComplete}
                  className="px-3.5 py-1.5 rounded-full text-sm font-ui font-semibold text-white/85 hover:text-white bg-white/10 backdrop-blur-md cursor-pointer transition"
                >
                  Skip
                </button>
              </div>

              {/* Bottom editorial content */}
              <div className="relative z-10 px-6 sm:px-10 pb-8 sm:pb-10 pt-6 flex flex-col max-w-[580px]">
                <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-black/40 border border-white/20 backdrop-blur-md text-xs font-ui font-medium text-white/95 mb-4">
                  Your trusted room finder in India
                </div>
                <h2 className="font-display text-[32px] sm:text-[40px] leading-[1.1] font-bold text-white tracking-tight mb-2.5">
                  Find Your Perfect{' '}
                  <span className="text-[#978BFF]">Stay</span>
                </h2>
                <p className="font-body text-[15px] sm:text-base text-white/80 mb-6">
                  Comfort. Convenience. Always.
                </p>

                {/* Dots */}
                <div className="flex items-center gap-2 mb-5">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        i === slide ? 'w-7 bg-[#978BFF]' : 'w-2 bg-white/35'
                      }`}
                    />
                  ))}
                </div>

                <button
                  onClick={next}
                  className="w-full h-[54px] rounded-full font-ui font-semibold text-[15px] text-white flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-[0.99] transition-transform"
                  style={{
                    background: 'linear-gradient(135deg, #5558F5 0%, #8B7CFF 100%)',
                    boxShadow: '0 14px 28px -8px rgba(85, 88, 245, 0.55)',
                  }}
                >
                  Next
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {slide === 1 && (
            <motion.div
              key="slide-1"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full h-full flex flex-col justify-between roomee-canvas-bg text-[var(--text-primary)]"
            >
              {/* Soft lavender ambient glow */}
              <div
                className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full blur-3xl opacity-55"
                style={{ background: 'radial-gradient(circle, #8B7CFF 0%, transparent 70%)' }}
              />

              {/* Top bar */}
              <div className="relative z-10 flex items-center justify-between px-6 pt-6">
                <div className="flex items-center gap-2.5">
                  <RoomeeLogo size={36} radius={11} />
                  <span className="font-display text-xl font-bold tracking-tight">Rumly</span>
                </div>
                <span className="text-xs font-ui font-semibold text-[var(--text-secondary)]">
                  2 of 3
                </span>
              </div>

              {/* Headline & Tilted 3-Card Deck Preview */}
              <div className="relative z-10 px-6 sm:px-10 flex-1 flex flex-col justify-center py-4 max-w-[560px] mx-auto w-full">
                <h2 className="font-display text-[30px] sm:text-[36px] leading-[1.12] font-bold tracking-tight mb-2 sm:text-center">
                  Explore with <span className="text-[var(--accent)]">Ease</span>
                </h2>
                <p className="font-body text-[15px] text-[var(--text-secondary)] mb-7 sm:text-center">
                  Discover verified rooms near you
                </p>

                {/* Stacked tilted 3-card deck */}
                <div className="relative h-[220px] sm:h-[250px] w-full max-w-[330px] mx-auto mb-7">
                  {/* Back card 2 */}
                  <div
                    className="absolute inset-0 rounded-[24px] glass-surface opacity-75"
                    style={{ transform: 'translateY(-14px) scale(0.9) rotate(-5deg)' }}
                  />
                  {/* Back card 1 */}
                  <div
                    className="absolute inset-0 rounded-[24px] glass-surface opacity-90"
                    style={{ transform: 'translateY(-7px) scale(0.95) rotate(4deg)' }}
                  />
                  {/* Front card */}
                  <div className="relative w-full h-full rounded-[24px] overflow-hidden shadow-2xl border border-white/30">
                    <img
                      src={SLIDE_2_CARD_IMG}
                      alt="Luxury Room preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(10,14,28,0.35) 0%, transparent 40%, rgba(10,14,28,0.86) 100%)',
                      }}
                    />
                    {/* Top row */}
                    <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-ui font-semibold bg-[#E1F5EC] text-[#147451]">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verified
                      </span>
                      <span className="w-8 h-8 rounded-full bg-white/25 backdrop-blur-md flex items-center justify-center text-white">
                        <Heart className="w-4 h-4 fill-[#FF4D67] text-[#FF4D67]" />
                      </span>
                    </div>
                    {/* Bottom row */}
                    <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between gap-2">
                      <div>
                        <p className="font-display text-[17px] font-bold text-white leading-tight">
                          Luxury Room
                        </p>
                        <p className="flex items-center gap-1 text-xs text-white/85 mt-0.5">
                          <MapPin className="w-3 h-3" />
                          Connaught Place, Delhi
                        </p>
                      </div>
                      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-[#121624]/70 backdrop-blur-md border border-white/15">
                        <span className="font-display text-xs font-bold text-white tabular-nums">
                          ₹12,000/mo
                        </span>
                        <span className="w-5 h-5 rounded-full bg-white text-[#151828] flex items-center justify-center">
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3 mini frosted feature tiles */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="glass-surface rounded-[18px] p-3 text-center">
                    <ShieldCheck className="w-5 h-5 mx-auto mb-1.5 text-[var(--verified-fg)]" />
                    <p className="font-ui text-[11px] font-semibold leading-tight">
                      Trusted Listings
                    </p>
                  </div>
                  <div className="glass-surface rounded-[18px] p-3 text-center">
                    <CalendarCheck2 className="w-5 h-5 mx-auto mb-1.5 text-[var(--accent)]" />
                    <p className="font-ui text-[11px] font-semibold leading-tight">
                      Instant Booking
                    </p>
                  </div>
                  <div className="glass-surface rounded-[18px] p-3 text-center">
                    <Headphones className="w-5 h-5 mx-auto mb-1.5 text-[var(--secondary-accent)]" />
                    <p className="font-ui text-[11px] font-semibold leading-tight">
                      24×7 Support
                    </p>
                  </div>
                </div>
              </div>

              {/* Bottom controls */}
              <div className="relative z-10 px-6 sm:px-10 pb-8 max-w-[560px] mx-auto w-full">
                <div className="flex items-center gap-2 mb-5 justify-center">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        i === slide ? 'w-7 bg-[var(--accent)]' : 'w-2 bg-slate-400/35'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={onComplete}
                    className="px-6 h-[52px] rounded-full glass-surface font-ui text-sm font-semibold text-[var(--text-secondary)] cursor-pointer"
                  >
                    Skip
                  </button>
                  <button
                    onClick={next}
                    className="flex-1 h-[52px] rounded-full font-ui font-semibold text-[15px] text-white flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-[0.99] transition-transform"
                    style={{
                      background: 'linear-gradient(135deg, #5558F5 0%, #8B7CFF 100%)',
                    }}
                  >
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {slide === 2 && (
            <motion.div
              key="slide-2"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full h-full flex flex-col justify-between"
            >
              <img
                src={SLIDE_3_IMG}
                alt="Warm cozy apartment interior"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(12,18,34,0.45) 0%, rgba(12,18,34,0.18) 38%, rgba(8,13,27,0.82) 68%, rgba(8,13,27,0.97) 100%)',
                }}
              />

              <div className="relative z-10 flex items-center justify-between px-6 pt-6">
                <div className="flex items-center gap-2.5">
                  <RoomeeLogo size={36} radius={11} />
                  <span className="font-display text-xl font-bold text-white tracking-tight">
                    Rumly
                  </span>
                </div>
                <span className="text-xs font-ui font-semibold text-white/75">3 of 3</span>
              </div>

              <div className="relative z-10 px-6 sm:px-10 pb-8 sm:pb-10 pt-6 flex flex-col max-w-[580px]">
                <h2 className="font-display text-[32px] sm:text-[40px] leading-[1.1] font-bold text-white tracking-tight mb-2.5">
                  Your Stay, Our{' '}
                  <span className="text-[#978BFF]">Priority</span>
                </h2>
                <p className="font-body text-[15px] sm:text-base text-white/80 mb-5">
                  Book with confidence and live better
                </p>

                <div className="grid grid-cols-2 gap-2.5 mb-6">
                  <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-black/45 border border-white/20 backdrop-blur-md text-xs font-ui font-medium text-white">
                    <Tag className="w-3.5 h-3.5 text-[#7AD7FF] shrink-0" />
                    <span className="truncate">Best Price Guarantee</span>
                  </div>
                  <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-black/45 border border-white/20 backdrop-blur-md text-xs font-ui font-medium text-white">
                    <Sparkles className="w-3.5 h-3.5 text-[#978BFF] shrink-0" />
                    <span className="truncate">Personalized Suggestions</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 mb-5">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        i === slide ? 'w-7 bg-[#978BFF]' : 'w-2 bg-white/35'
                      }`}
                    />
                  ))}
                </div>

                <button
                  onClick={onComplete}
                  className="w-full h-[54px] rounded-full font-ui font-semibold text-[15px] text-white flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-[0.99] transition-transform"
                  style={{
                    background: 'linear-gradient(135deg, #5558F5 0%, #8B7CFF 100%)',
                    boxShadow: '0 14px 28px -8px rgba(85, 88, 245, 0.55)',
                  }}
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
