import React from 'react';

export const CoinRunLogo: React.FC = () => {
  return (
    <div className="flex flex-col items-center select-none animate-float-slow">
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Animated Gold Coin Emblem */}
        <svg
          width="56"
          height="56"
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="w-12 h-12 sm:w-14 sm:h-14 drop-shadow-[0_6px_18px_rgba(250,204,21,0.45)]"
        >
          <defs>
            <linearGradient id="coinGold" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="28" fill="#B45309" />
          <circle cx="30" cy="30" r="27" fill="url(#coinGold)" />
          <circle cx="30" cy="30" r="20" stroke="#92400E" strokeWidth="2.5" strokeOpacity="0.65" />
          <path
            d="M33 19V41M26 24.5C26 22 28.5 20.5 31.5 20.5C34.8 20.5 37 22.2 37 24.6C37 27.2 34.4 28.4 31 29.2C27.5 30 25.2 31.4 25.2 34.2C25.2 37 27.8 39 31.4 39C34.8 39 37.3 37.4 37.5 34.8"
            stroke="#92400E"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <ellipse cx="21" cy="18" rx="5" ry="3" transform="rotate(-32 21 18)" fill="white" fillOpacity="0.65" />
        </svg>

        {/* Bespoke Wordmark */}
        <svg
          viewBox="0 0 340 72"
          className="h-14 sm:h-16 w-auto drop-shadow-[0_6px_22px_rgba(8,12,29,0.75)]"
          role="img"
          aria-label="Coin Run"
        >
          <defs>
            <linearGradient id="logoFill" x1="0" y1="0" x2="0" y2="72" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
            <linearGradient id="runFill" x1="0" y1="0" x2="0" y2="72" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="55%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          <text
            x="4"
            y="54"
            fontFamily="Outfit, system-ui, sans-serif"
            fontWeight="900"
            fontSize="54"
            letterSpacing="-1.5"
            fill="#0F172A"
            stroke="#0F172A"
            strokeWidth="8"
            strokeLinejoin="round"
          >
            COIN RUN
          </text>
          <text
            x="4"
            y="54"
            fontFamily="Outfit, system-ui, sans-serif"
            fontWeight="900"
            fontSize="54"
            letterSpacing="-1.5"
          >
            <tspan fill="url(#logoFill)">COIN </tspan>
            <tspan fill="url(#runFill)">RUN</tspan>
          </text>
        </svg>
      </div>
    </div>
  );
};
