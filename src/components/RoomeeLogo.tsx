import React from 'react';

interface RoomeeLogoProps {
  size?: number;
  radius?: number;
  className?: string;
}

export const RoomeeLogo: React.FC<RoomeeLogoProps> = ({
  size = 44,
  radius = 14,
  className = '',
}) => {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: 'linear-gradient(145deg, #6A6DFB 0%, #5558F5 52%, #8B7CFF 100%)',
        boxShadow: '0 12px 28px -8px rgba(85, 88, 245, 0.55), inset 0 1px 1px rgba(255,255,255,0.45)',
      }}
      className={`flex items-center justify-center shrink-0 select-none ${className}`}
    >
      <svg
        width={Math.round(size * 0.56)}
        height={Math.round(size * 0.56)}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M5 16.5L18 6L31 16.5V29C31 30.1046 30.1046 31 29 31H22.5V22.5C22.5 21.1193 21.3807 20 20 20H16C14.6193 20 13.5 21.1193 13.5 22.5V31H7C5.89543 31 5 30.1046 5 29V16.5Z"
          fill="white"
          fillOpacity="0.96"
        />
        <circle cx="18" cy="14" r="2.2" fill="#5558F5" />
      </svg>
    </div>
  );
};
