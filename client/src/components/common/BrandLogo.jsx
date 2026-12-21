import React from 'react';

const MARK_SIZES = {
  sm: 'w-9 h-9',
  md: 'w-10 h-10',
  lg: 'w-14 h-14',
};

export const BrandMark = ({ size = 'md', spin = false, className = '' }) => {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={`${MARK_SIZES[size] || MARK_SIZES.md} shrink-0 drop-shadow-sm ${
        spin ? 'animate-pulse' : ''
      } ${className}`}
    >
      {/* Deep Forest Badge */}
      <rect x="2" y="2" width="44" height="44" rx="12" fill="#064E3B" />
      <rect x="2.75" y="2.75" width="42.5" height="42.5" rx="11.25" stroke="#047857" strokeWidth="1.5" />

      {/* Ascending Growth Bars */}
      <rect x="27" y="33" width="3.2" height="6" rx="1.2" fill="#34D399" fillOpacity="0.5" />
      <rect x="32.2" y="29" width="3.2" height="10" rx="1.2" fill="#34D399" fillOpacity="0.72" />
      <rect x="37.4" y="25" width="3.2" height="14" rx="1.2" fill="#34D399" fillOpacity="0.95" />

      {/* Pulse Waveform Launching into Growth Arrow */}
      <path
        d="M7.5 28H12.5L16 20.5L20.5 33.5L25.5 18L28.5 25L37.5 12.5"
        stroke="#FAF8F5"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M31.2 12.5H37.5V18.8"
        stroke="#6EE7B7"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const BrandLogo = ({
  size = 'md',
  showWordmark = true,
  showTagline = true,
  className = '',
}) => {
  return (
    <div className={`inline-flex items-center gap-2.5 whitespace-nowrap ${className}`}>
      <BrandMark
        size={size}
        className="transition-transform duration-150 group-hover:scale-[1.03]"
      />
      {showWordmark && (
        <div className="leading-none">
          <div className="inline-flex items-baseline gap-1 whitespace-nowrap">
            <span className="text-base sm:text-[17px] font-extrabold tracking-tight text-forest-950">
              StudentPulse
            </span>
            <span className="text-sm sm:text-[15px] font-extrabold tracking-tight text-forest-700">
              AI
            </span>
          </div>
          {showTagline && (
            <p className="text-[10px] text-ink-muted font-bold uppercase tracking-[0.14em] mt-0.5 whitespace-nowrap">
              Career Readiness
            </p>
          )}
        </div>
      )}
    </div>
  );
};
