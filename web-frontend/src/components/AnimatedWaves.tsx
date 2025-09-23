import React from "react";

type AnimatedWavesProps = {
  className?: string;
};

// Animated SVG waves with scoped CSS. Positioned absolutely at the bottom.
export default function AnimatedWaves({ className = "" }: AnimatedWavesProps) {
  return (
    <div className={`pointer-events-none absolute bottom-0 left-0 w-full ${className}`} aria-hidden="true">
      <svg
        className="waves"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 24 150 28"
        preserveAspectRatio="none"
      >
        <defs>
          <path
            id="ocean-wave-path"
            d="M-160 44c30 0 58-18 88-18s58 18 88 18 58-18 88-18 58 18 88 18v44h-352z"
          />
        </defs>
        <g className="parallax">
          <use href="#ocean-wave-path" x="48" y="0" fill="hsl(var(--primary) / 0.2)" />
          <use href="#ocean-wave-path" x="48" y="3" fill="hsl(var(--primary) / 0.35)" />
          <use href="#ocean-wave-path" x="48" y="5" fill="hsl(var(--primary) / 0.5)" />
          <use href="#ocean-wave-path" x="48" y="7" fill="hsl(var(--primary) / 0.8)" />
        </g>
      </svg>

      {/* Scoped styles for the wave animation */}
      <style>{`
        .waves { 
          display: block; 
          width: 100%; 
          height: 20vh; 
          min-height: 120px; 
          max-height: 180px; 
        }
        .parallax > use {
          animation: move-forever 25s cubic-bezier(.55,.5,.45,.5) infinite;
        }
        .parallax > use:nth-child(1) { animation-delay: -2s; animation-duration: 7s; }
        .parallax > use:nth-child(2) { animation-delay: -3s; animation-duration: 10s; }
        .parallax > use:nth-child(3) { animation-delay: -4s; animation-duration: 13s; }
        .parallax > use:nth-child(4) { animation-delay: -5s; animation-duration: 20s; }
        @keyframes move-forever {
          0% { transform: translate3d(-90px,0,0); }
          100% { transform: translate3d(85px,0,0); }
        }
      `}</style>
    </div>
  );
}