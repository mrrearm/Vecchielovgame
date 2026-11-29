import React from 'react';

export const EggIcon: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <path
      d="M18 4C23.5 4.8 27.5 14 26 22.8C24.8 29.2 21.8 32 18 32C14.2 32 11.2 29.2 10 22.8C8.5 14 12.5 4.8 18 4Z"
      fill="#FAF0DC"
      stroke="#4A311D"
      strokeWidth="2.2"
    />
    <ellipse
      cx="14.5"
      cy="13"
      rx="2.3"
      ry="4.5"
      transform="rotate(-16 14.5 13)"
      fill="#FFFFFF"
      fillOpacity="0.7"
    />
    <circle cx="21.5" cy="21" r="1.4" fill="#B57E4C" fillOpacity="0.6" />
    <circle cx="15" cy="24.5" r="1.1" fill="#B57E4C" fillOpacity="0.55" />
  </svg>
);

export const GoldenEggIcon: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="goldEggGrad" cx="35%" cy="28%" r="70%">
        <stop offset="0%" stopColor="#FEF3C7" />
        <stop offset="45%" stopColor="#FBBF24" />
        <stop offset="100%" stopColor="#B45309" />
      </radialGradient>
    </defs>
    <path
      d="M18 4C23.5 4.8 27.5 14 26 22.8C24.8 29.2 21.8 32 18 32C14.2 32 11.2 29.2 10 22.8C8.5 14 12.5 4.8 18 4Z"
      fill="url(#goldEggGrad)"
      stroke="#78350F"
      strokeWidth="2.2"
    />
    <ellipse
      cx="14.5"
      cy="13"
      rx="2.3"
      ry="4.5"
      transform="rotate(-16 14.5 13)"
      fill="#FFFFFF"
      fillOpacity="0.8"
    />
    <path
      d="M27.5 6L28.4 8.6L31 9.5L28.4 10.4L27.5 13L26.6 10.4L24 9.5L26.6 8.6L27.5 6Z"
      fill="#FDE68A"
    />
  </svg>
);

export const BombIcon: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <path
      d="M18 11C19 7.5 22.5 6 26 6.5"
      stroke="#D6B88D"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <rect x="14.5" y="9.5" width="7" height="4.5" rx="1.5" fill="#78716C" stroke="#18181B" strokeWidth="1.6" />
    <circle cx="18" cy="22" r="10.5" fill="#27272A" stroke="#09090B" strokeWidth="2.2" />
    <ellipse
      cx="14"
      cy="18.5"
      rx="2.2"
      ry="4"
      transform="rotate(-28 14 18.5)"
      fill="#FFFFFF"
      fillOpacity="0.32"
    />
    <circle cx="20" cy="23.5" r="4.6" fill="#EF4444" />
    <path d="M20 21V24" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="20" cy="26" r="0.95" fill="#FFFFFF" />
    <path
      d="M27.5 3L28.4 5.6L31 6.5L28.4 7.4L27.5 10L26.6 7.4L24 6.5L26.6 5.6L27.5 3Z"
      fill="#F97316"
    />
    <circle cx="27.5" cy="6.5" r="1.5" fill="#FEF08A" />
  </svg>
);
