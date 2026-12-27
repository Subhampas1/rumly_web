import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { useBackButton } from '../hooks/useBackButton';

interface GlassBottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  maxHeightClass?: string;
  footer?: React.ReactNode;
}

export const GlassBottomSheet: React.FC<GlassBottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxHeightClass = 'max-h-[88vh]',
  footer,
}) => {
  useBackButton(open, onClose, 'sheet');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/35 backdrop-blur-md"
          />
          <motion.div
            initial={{ y: '100%', opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.6 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className={`relative z-10 w-full sm:max-w-[580px] lg:max-w-[680px] ${maxHeightClass} flex flex-col glass-elevated rounded-t-[28px] sm:rounded-[28px] overflow-hidden text-[var(--text-primary)]`}
          >
            {/* Drag handle */}
            <div className="pt-2.5 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-400/40" />
            </div>

            {(title || subtitle) && (
              <div className="px-5 pt-2 pb-3.5 flex items-start justify-between gap-3 border-b border-black/5 dark:border-white/10 shrink-0">
                <div className="min-w-0">
                  {title && (
                    <h3 className="font-display text-lg font-bold leading-snug truncate">
                      {title}
                    </h3>
                  )}
                  {subtitle && (
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5 truncate">
                      {subtitle}
                    </p>
                  )}
                </div>
                <button
                  onClick={onClose}
                  aria-label="Close"
                  className="w-9 h-9 rounded-full glass-surface flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

            {footer && (
              <div className="px-5 py-3.5 border-t border-white/25 dark:border-white/12 bg-white/15 dark:bg-white/5 shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
