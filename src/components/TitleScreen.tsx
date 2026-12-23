interface TitleScreenProps {
  onStart: () => void;
  discoveredCount: number;
  totalDiscoveries: number;
}

export function TitleScreen({ onStart, discoveredCount, totalDiscoveries }: TitleScreenProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-6 py-12">
      {/* Subtle top-bottom measured scrim for crisp title contrast over live canvas */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 44%, rgba(20,34,24,0.18) 0%, rgba(18,30,22,0.52) 100%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center mt-8 sm:mt-14">
        {/* Bespoke inline SVG Title Lockup */}
        <svg
          viewBox="0 0 420 124"
          className="w-[320px] sm:w-[440px] drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
          role="img"
          aria-label="AshGray Physics Sandbox"
        >
          {/* Capture sphere crest emblem */}
          <g transform="translate(210, 26)">
            <circle cx="0" cy="0" r="18" fill="#DC3B32" stroke="#1E2420" strokeWidth="3.5" />
            <path d="M -18 0 A 18 18 0 0 0 18 0 Z" fill="#F8F5EB" stroke="#1E2420" strokeWidth="3.5" />
            <line x1="-18" y1="0" x2="18" y2="0" stroke="#1E2420" strokeWidth="4" />
            <circle cx="0" cy="0" r="6" fill="#FFFFFF" stroke="#1E2420" strokeWidth="3" />
          </g>
          {/* Title wordmark */}
          <text
            x="210"
            y="84"
            textAnchor="middle"
            fontFamily="Bricolage Grotesque, sans-serif"
            fontWeight="800"
            fontSize="56"
            letterSpacing="-1.5"
            fill="#1D241E"
            stroke="#1D241E"
            strokeWidth="10"
            strokeLinejoin="round"
          >
            AshGray
          </text>
          <text
            x="210"
            y="84"
            textAnchor="middle"
            fontFamily="Bricolage Grotesque, sans-serif"
            fontWeight="800"
            fontSize="56"
            letterSpacing="-1.5"
            fill="#FAF6EB"
          >
            AshGray
          </text>
          <text
            x="210"
            y="112"
            textAnchor="middle"
            fontFamily="DM Sans, sans-serif"
            fontWeight="700"
            fontSize="16"
            letterSpacing="4.5"
            fill="#F5C953"
          >
            PHYSICS SANDBOX
          </text>
        </svg>

        <p className="mt-4 max-w-md text-sm sm:text-base font-medium text-[#F3EEE0]/95 drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
          Everyday physics, buoyant ponds, wind, fire, lightning, and wild creatures in a living town-and-route world.
        </p>

        <div className="pointer-events-auto mt-8 flex items-center gap-4">
          <button
            type="button"
            onClick={onStart}
            className="whitespace-nowrap shrink-0 cursor-pointer rounded-xl bg-[#D63F33] px-10 py-3.5 font-display text-lg font-bold text-[#FFFDF8] shadow-[0_6px_0_#8C241B,0_12px_28px_rgba(0,0,0,0.35)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5"
          >
            Play
          </button>
        </div>

        {discoveredCount > 0 && (
          <div className="mt-5 text-xs font-medium text-[#F3EEE0]/85 tabular-nums drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)]">
            {discoveredCount} / {totalDiscoveries} physics discoveries logged
          </div>
        )}
      </div>

      {/* Single flat control-hint line */}
      <div className="relative z-10 text-center text-xs sm:text-sm font-medium text-[#F5F1E6]/90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]">
        WASD Move · Click Interact · 1–9 Tools · Space Hop · R Throw · Right-click Untie · Esc Menu
      </div>
    </div>
  );
}
