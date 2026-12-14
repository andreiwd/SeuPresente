import React, { useState } from 'react';
import type { SkinDefinition } from '../skins/types';

interface TableBackdropProps {
  skin: SkinDefinition;
  spotlightFocused?: boolean;
  children: React.ReactNode;
}

const PARTICLE_SEEDS = [
  { left: '12%', bottom: '14%', delay: '0s', size: 3 },
  { left: '26%', bottom: '22%', delay: '1.6s', size: 2 },
  { left: '44%', bottom: '10%', delay: '3.1s', size: 3 },
  { left: '63%', bottom: '18%', delay: '0.8s', size: 2 },
  { left: '78%', bottom: '12%', delay: '2.4s', size: 3 },
  { left: '88%', bottom: '25%', delay: '4.0s', size: 2 },
];

export function TableBackdrop({
  skin,
  spotlightFocused = false,
  children,
}: TableBackdropProps) {
  const [bgFailed, setBgFailed] = useState(false);

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden flex flex-col"
      style={{ background: skin.scene.tableFallbackGradient }}
    >
      {/* Layer 1: Photographic physical table texture */}
      {!bgFailed && (
        <img
          src={skin.scene.tableImage}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-70 brightness-75 select-none"
        />
      )}

      {/* Layer 2: Calibrated dark contrast scrim so foreground white/cream text always stays sharp */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-b from-[#090605]/80 via-[#0a0706]/55 to-[#090605]/85"
      />

      {/* Layer 3: Directional spotlight / candlelight */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 transition-opacity duration-700 ${
          spotlightFocused ? 'opacity-100' : 'opacity-80 animate-candle-glow'
        }`}
        style={{ background: skin.scene.spotlightGradient }}
      />

      {/* Layer 4: Deep vignette & spotlight focus dim during revelation */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 transition-all duration-700"
        style={{
          background: spotlightFocused
            ? 'radial-gradient(circle at 50% 48%, transparent 18%, rgba(4, 3, 2, 0.94) 68%)'
            : skin.scene.vignetteGradient,
        }}
      />

      {/* Layer 5: Restrained ambient dust / candle embers */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {PARTICLE_SEEDS.map((p, idx) => (
          <span
            key={idx}
            className="animate-ember absolute rounded-full blur-[0.5px]"
            style={{
              left: p.left,
              bottom: p.bottom,
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: skin.scene.particleColor,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>

      {/* Main foreground scene */}
      <div className="relative z-10 flex-1 flex flex-col">{children}</div>
    </div>
  );
}
