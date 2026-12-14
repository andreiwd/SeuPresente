import { useState } from 'react';
import { Gift } from 'lucide-react';
import type { SkinDefinition } from '../skins/types';

export interface CardFaceData {
  name: string;
  hint?: string;
  imageUrl?: string | null;
}

interface TactileCardProps {
  skin: SkinDefinition;
  faceUp: boolean;
  data?: CardFaceData | null;
  slotLabel?: string;
  selectable?: boolean;
  dimmed?: boolean;
  highlighted?: boolean;
  compact?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

export function TactileCard({
  skin,
  faceUp,
  data,
  slotLabel,
  selectable = false,
  dimmed = false,
  highlighted = false,
  compact = false,
  onClick,
  ariaLabel,
}: TactileCardProps) {
  const [backFailed, setBackFailed] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);

  const sizeClass = compact
    ? 'w-36 sm:w-44 aspect-[3/4]'
    : highlighted
      ? 'w-64 sm:w-72 md:w-80 aspect-[3/4]'
      : 'w-40 sm:w-48 md:w-52 aspect-[3/4]';

  const interactiveClasses = selectable
    ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-black/80 hover:-translate-y-2.5 active:scale-[0.98]'
    : 'cursor-default';

  const WrapperTag = selectable ? 'button' : 'div';

  const systemArtworkStyle =
    skin.id === 'cassino'
      ? 'linear-gradient(145deg, #0d3224 0%, #071b13 100%)'
      : 'linear-gradient(145deg, #4b141c 0%, #240b0e 100%)';

  return (
    <WrapperTag
      type={selectable ? 'button' : undefined}
      onClick={selectable ? onClick : undefined}
      aria-label={ariaLabel}
      className={`group relative perspective-1200 select-none transition-transform duration-200 ease-out ${sizeClass} ${interactiveClasses} ${
        dimmed ? 'opacity-35 scale-90 brightness-75' : 'opacity-100'
      }`}
    >
      {/* Ambient card drop shadow on table */}
      <div
        aria-hidden="true"
        className={`absolute inset-2 rounded-2xl transition-all duration-300 ${
          highlighted
            ? 'shadow-[0_28px_70px_rgba(0,0,0,0.85),0_0_48px_rgba(222,175,75,0.35)]'
            : selectable
              ? 'shadow-[0_18px_36px_rgba(0,0,0,0.75)] group-hover:shadow-[0_26px_48px_rgba(0,0,0,0.85),0_0_24px_rgba(222,175,75,0.22)]'
              : 'shadow-[0_14px_30px_rgba(0,0,0,0.7)]'
        }`}
      />

      {/* 3D Flip Container */}
      <div
        className="relative h-full w-full preserve-3d transition-transform ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          transitionDuration: `${skin.motion.flipMs}ms`,
          transform: faceUp ? 'rotateY(0deg)' : 'rotateY(180deg)',
        }}
      >
        {/* CARD FRONT (Revealed Gift) */}
        <div
          className={`absolute inset-0 backface-hidden rounded-xl overflow-hidden paper-grain p-2.5 sm:p-3 flex flex-col border ${skin.card.frontSurfaceClass} ${
            highlighted ? 'border-amber-400/80' : 'border-black/15'
          }`}
        >
          <div
            className={`flex-1 rounded-lg border ${skin.card.frontInnerBorderClass} p-2 sm:p-2.5 flex flex-col overflow-hidden`}
          >
            {/* Gift photo or crafted system artwork frame */}
            <div className="relative w-full aspect-[4/3] rounded-md overflow-hidden bg-[#1e1714]/10 shrink-0">
              {data?.imageUrl && !photoFailed ? (
                <img
                  src={data.imageUrl}
                  alt={data.name}
                  referrerPolicy="no-referrer"
                  onError={() => setPhotoFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className="h-full w-full flex flex-col items-center justify-center p-3 text-center relative"
                  style={{ background: systemArtworkStyle }}
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-2 rounded border border-amber-300/25 pointer-events-none"
                  />
                  <div className="w-11 h-11 rounded-full border border-amber-300/40 bg-black/25 flex items-center justify-center mb-1.5 shadow-inner">
                    <Gift className="w-5 h-5 text-amber-200" />
                  </div>
                  <span className="text-[10px] tracking-[0.14em] uppercase text-amber-200/80 font-medium">
                    Presente surpresa
                  </span>
                </div>
              )}
              {/* Subtle inner vignette on photo */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/10"
              />
            </div>

            {/* Gift Title & Hint */}
            <div className="mt-2.5 flex-1 flex flex-col justify-between min-h-0 text-left">
              <div>
                <h3
                  className={`font-semibold leading-snug line-clamp-2 ${skin.card.frontTitleClass} ${
                    highlighted
                      ? 'text-lg sm:text-xl'
                      : compact
                        ? 'text-sm'
                        : 'text-sm sm:text-base'
                  }`}
                >
                  {data?.name || ''}
                </h3>
                {data?.hint && (
                  <p
                    className={`mt-1 leading-relaxed line-clamp-3 ${skin.card.frontHintClass} ${
                      highlighted ? 'text-xs sm:text-sm' : 'text-[11px] sm:text-xs'
                    }`}
                  >
                    {data.hint}
                  </p>
                )}
              </div>

              {/* Subtle bottom card hallmark */}
              <div className="pt-1.5 flex items-center justify-between text-[10px] tracking-widest uppercase opacity-55">
                <span>{skin.shortName}</span>
                <span aria-hidden="true">✦</span>
              </div>
            </div>
          </div>
        </div>

        {/* CARD BACK (Ornate Physical Texture) */}
        <div
          className={`absolute inset-0 backface-hidden rotate-y-180 rounded-xl overflow-hidden border ${skin.card.backBorderClass}`}
          style={{ background: skin.scene.cardBackFallbackGradient }}
        >
          {!backFailed && (
            <img
              src={skin.scene.cardBackImage}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              onError={() => setBackFailed(true)}
              className="h-full w-full object-cover select-none"
            />
          )}

          {/* Subtle interactive sheen when hoverable */}
          {selectable && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-amber-200/0 to-amber-100/0 group-hover:via-amber-200/12 group-hover:to-amber-100/20 transition-all duration-300"
            />
          )}

          {/* Subtle optional slot number only on hover/focus for tactile reference */}
          {slotLabel && (
            <div className="pointer-events-none absolute bottom-2.5 inset-x-0 flex justify-center">
              <span className="px-2 py-0.5 rounded bg-black/55 backdrop-blur-sm text-[10px] font-medium tracking-wider text-amber-200/90 tabular-nums">
                {slotLabel}
              </span>
            </div>
          )}
        </div>
      </div>
    </WrapperTag>
  );
}
