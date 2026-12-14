import { formatBrlCurrency } from '../shared/giftFormat';
import type { SkinDefinition } from '../skins/types';

interface PixValueArtProps {
  cashValueCents: number | null;
  skin: SkinDefinition;
}

const BACKDROP_MAP: Record<string, string> = {
  natal: 'linear-gradient(145deg, #0b2c25 0%, #051814 100%)',
  cassino: 'linear-gradient(145deg, #092c24 0%, #041512 100%)',
  aniversario: 'linear-gradient(145deg, #1b1735 0%, #0a1720 100%)',
  boteco: 'linear-gradient(145deg, #1d1a10 0%, #091815 100%)',
  carros: 'linear-gradient(145deg, #121c22 0%, #070d11 100%)',
  motos: 'linear-gradient(145deg, #181318 0%, #081615 100%)',
  games: 'linear-gradient(145deg, #0a2528 0%, #051216 100%)',
  corporativo: 'linear-gradient(145deg, #0e1e29 0%, #061018 100%)',
};

export function PixLogoMark({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Official-inspired Brazilian Pix diamond/clover interlocking nodes */}
      <path
        d="M32 6L41.8 15.8C43.1 17.1 43.1 19.2 41.8 20.5L35.4 26.9C33.5 28.8 30.5 28.8 28.6 26.9L22.2 20.5C20.9 19.2 20.9 17.1 22.2 15.8L32 6Z"
        fill="#32BCAD"
      />
      <path
        d="M32 58L22.2 48.2C20.9 46.9 20.9 44.8 22.2 43.5L28.6 37.1C30.5 35.2 33.5 35.2 35.4 37.1L41.8 43.5C43.1 44.8 43.1 46.9 41.8 48.2L32 58Z"
        fill="#32BCAD"
      />
      <path
        d="M6 32L15.8 22.2C17.1 20.9 19.2 20.9 20.5 22.2L26.9 28.6C28.8 30.5 28.8 33.5 26.9 35.4L20.5 41.8C19.2 43.1 17.1 43.1 15.8 41.8L6 32Z"
        fill="#70E4D7"
      />
      <path
        d="M58 32L48.2 41.8C46.9 43.1 44.8 43.1 43.5 41.8L37.1 35.4C35.2 33.5 35.2 30.5 37.1 28.6L43.5 22.2C44.8 20.9 46.9 20.9 48.2 22.2L58 32Z"
        fill="#70E4D7"
      />
    </svg>
  );
}

export function PixValueArt({ cashValueCents, skin }: PixValueArtProps) {
  const hasValue = typeof cashValueCents === 'number' && cashValueCents > 0;
  const formatted = hasValue ? formatBrlCurrency(cashValueCents) : 'R$ 0,00';
  const charLen = Math.max(formatted.length, 7);
  const bg = BACKDROP_MAP[skin.id] || BACKDROP_MAP.natal;

  return (
    <div
      className="h-full w-full flex flex-col items-center justify-center p-2.5 text-center relative overflow-hidden"
      style={{ background: bg }}
    >
      {/* Subtle geometric radial highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, rgba(50, 188, 173, 0.22) 0%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-1.5 rounded border border-[#32BCAD]/30"
      />

      {/* PIX Logo Lockup */}
      <div className="relative z-10 flex items-center justify-center gap-1.5 mb-2">
        <PixLogoMark className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 drop-shadow-[0_2px_6px_rgba(50,188,173,0.4)]" />
        <span className="font-display text-sm sm:text-base font-bold tracking-[0.14em] text-[#7beae0] lowercase">
          pix
        </span>
      </div>

      {/* Large BRL Value occupying 90% of card artwork width */}
      <div
        className="relative z-10 w-[90%] mx-auto flex items-center justify-center"
        style={{ containerType: 'inline-size' }}
      >
        <span
          className={`block w-full text-center font-bold tracking-tight tabular-nums whitespace-nowrap leading-none ${
            hasValue
              ? 'text-[#f8fffd] drop-shadow-[0_2px_10px_rgba(50,188,173,0.35)]'
              : 'text-[#89bdb6]/55'
          }`}
          style={{
            fontSize: `min(calc(100cqw / ${(charLen * 0.56).toFixed(2)}), 23cqw)`,
          }}
        >
          {formatted}
        </span>
      </div>
    </div>
  );
}
