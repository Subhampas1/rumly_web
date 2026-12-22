import React from 'react';
import { motion } from 'framer-motion';
import { RoomeeLogo } from './RoomeeLogo';

export const SplashScreen: React.FC = () => {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between py-14 px-6 select-none"
      style={{
        background: 'radial-gradient(circle at 50% 42%, #173F61 0%, #102B46 48%, #0C1B2E 100%)',
      }}
    >
      <div className="h-6" />

      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col items-center text-center"
      >
        <RoomeeLogo size={132} radius={34} className="mb-7" />
        <h1 className="font-display text-[36px] font-bold tracking-tight text-white leading-none">
          Rumly
        </h1>
        <p className="font-ui text-[15px] font-medium text-white/75 mt-2.5">
          Curated student stays &amp; rooms
        </p>
      </motion.div>

      <div className="pb-4 flex flex-col items-center">
        <div className="w-[124px] h-[4px] rounded-full bg-white/15 shimmer-bar">
          <div className="w-full h-full rounded-full bg-white/35" />
        </div>
      </div>
    </div>
  );
};
