import { motion } from 'motion/react';
import { Sparkles, Eye } from 'lucide-react';
import type { SkinDefinition } from '../skins/types';
import { TactileCard, type CardFaceData } from './TactileCard';

interface RevealCelebrationOverlayProps {
  skin: SkinDefinition;
  recipientName: string;
  chosenSlot: number;
  chosenGift: CardFaceData | null;
  revealFlipped: boolean;
  reducedMotion: boolean;
  onMinimizeToTable: () => void;
}

const STAR_SEEDS = [
  { left: '8%', top: '12%', delay: '0s', size: 2 },
  { left: '16%', top: '24%', delay: '1.1s', size: 3 },
  { left: '25%', top: '9%', delay: '2.2s', size: 2 },
  { left: '38%', top: '17%', delay: '0.6s', size: 3 },
  { left: '54%', top: '8%', delay: '1.7s', size: 2 },
  { left: '67%', top: '19%', delay: '2.8s', size: 3 },
  { left: '79%', top: '11%', delay: '0.9s', size: 2 },
  { left: '89%', top: '23%', delay: '1.9s', size: 3 },
  { left: '12%', top: '42%', delay: '2.5s', size: 2 },
  { left: '91%', top: '45%', delay: '0.4s', size: 2 },
];

const SNOW_SEEDS = [
  { left: '7%', delay: '0s', duration: '8.5s', size: 4 },
  { left: '18%', delay: '2.1s', duration: '10.2s', size: 3 },
  { left: '31%', delay: '1.0s', duration: '9.0s', size: 5 },
  { left: '46%', delay: '3.4s', duration: '11.0s', size: 3 },
  { left: '62%', delay: '0.7s', duration: '8.8s', size: 4 },
  { left: '74%', delay: '2.9s', duration: '9.6s', size: 5 },
  { left: '86%', delay: '1.6s', duration: '10.5s', size: 3 },
  { left: '94%', delay: '4.1s', duration: '8.2s', size: 4 },
];

const SUIT_SEEDS = [
  { symbol: '♠', left: '11%', top: '24%', delay: '0s', color: '#FDE68A' },
  { symbol: '♥', left: '22%', top: '68%', delay: '1.2s', color: '#FCA5A5' },
  { symbol: '♦', left: '78%', top: '22%', delay: '0.7s', color: '#FCD34D' },
  { symbol: '♣', left: '87%', top: '64%', delay: '1.9s', color: '#FDE68A' },
  { symbol: '✦', left: '15%', top: '48%', delay: '2.4s', color: '#FBBF24' },
  { symbol: '✦', left: '83%', top: '44%', delay: '0.4s', color: '#FBBF24' },
];

const BALLOON_SEEDS = [
  { left: '9%', delay: '0s', duration: '13s', color: '#E8B868' },
  { left: '21%', delay: '3.5s', duration: '15s', color: '#C0567E' },
  { left: '76%', delay: '1.8s', duration: '14s', color: '#E8B868' },
  { left: '88%', delay: '5.1s', duration: '12.5s', color: '#A84B78' },
];

const BUBBLE_SEEDS = [
  { left: '10%', delay: '0s', duration: '7.5s', size: 7 },
  { left: '20%', delay: '2.4s', duration: '8.8s', size: 5 },
  { left: '34%', delay: '1.1s', duration: '7.2s', size: 6 },
  { left: '66%', delay: '3.0s', duration: '8.4s', size: 7 },
  { left: '79%', delay: '0.8s', duration: '6.9s', size: 5 },
  { left: '90%', delay: '2.1s', duration: '8.0s', size: 6 },
];

function SantaSleighBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 18%, rgba(28, 39, 74, 0.42) 0%, rgba(7, 5, 10, 0.72) 55%, rgba(4, 2, 2, 0.94) 100%)',
        }}
      />
      <div
        className="hidden sm:block absolute top-[8%] right-[12%] w-24 h-24 rounded-full opacity-30 blur-[1px]"
        style={{
          background:
            'radial-gradient(circle, rgba(255, 243, 210, 0.95) 0%, rgba(246, 206, 128, 0.35) 55%, transparent 72%)',
        }}
      />
      {STAR_SEEDS.map((s, idx) => (
        <span
          key={`star-${idx}`}
          className="animate-twinkle absolute rounded-full bg-amber-100"
          style={{ left: s.left, top: s.top, width: `${s.size}px`, height: `${s.size}px`, animationDelay: s.delay }}
        />
      ))}
      {SNOW_SEEDS.map((fl, idx) => (
        <span
          key={`snow-${idx}`}
          className="animate-snow-drift absolute -top-4 rounded-full bg-white/70 blur-[0.4px]"
          style={{ left: fl.left, width: `${fl.size}px`, height: `${fl.size}px`, animationDelay: fl.delay, animationDuration: fl.duration }}
        />
      ))}

      {/* Santa Claus & Reindeer Sleigh Flying Across the Sky */}
      <div className="animate-santa-sleigh absolute top-[7%] sm:top-[9%] left-0 w-64 sm:w-80 opacity-90 drop-shadow-[0_0_16px_rgba(255,214,120,0.45)]">
        <svg viewBox="0 0 360 96" fill="none" className="w-full h-auto">
          <circle cx="14" cy="64" r="2.2" fill="#FDE68A" opacity="0.55" />
          <circle cx="28" cy="58" r="1.6" fill="#FCD34D" opacity="0.7" />
          <circle cx="42" cy="66" r="2.4" fill="#FEF3C7" opacity="0.75" />
          <circle cx="56" cy="59" r="1.8" fill="#FBBF24" opacity="0.85" />
          <path d="M66 74 C76 74, 118 74, 128 70 C134 67, 136 62, 132 59" stroke="#F6D17A" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M78 73 L82 64 M112 73 L114 64" stroke="#F6D17A" strokeWidth="2.2" />
          <path d="M70 50 C70 46, 77 45, 81 52 L116 54 C122 54, 128 48, 133 45 C135 55, 127 65, 115 66 L78 65 C71 64, 68 57, 70 50 Z" fill="#F3C96B" />
          <circle cx="84" cy="46" r="7.5" fill="#DFAD4D" />
          <circle cx="96" cy="41" r="4.8" fill="#FDE68A" />
          <path d="M92 38 C93 31, 102 31, 104 37 Z" fill="#F59E0B" />
          <circle cx="105" cy="36" r="1.8" fill="#FFFBEB" />
          <path d="M90 54 C91 45, 102 45, 104 54 Z" fill="#F5D37E" />
          <path d="M126 52 Q185 57 314 48" stroke="#FDE68A" strokeWidth="1.2" strokeDasharray="3 2" opacity="0.75" />
          <g transform="translate(158, 30)" fill="#F5D37E">
            <ellipse cx="22" cy="24" rx="11" ry="5.5" />
            <path d="M29 22 L35 12 L40 13 L33 24 Z" />
            <path d="M36 12 L34 6 M36 12 L40 7 M39 12 L42 8" stroke="#F5D37E" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M14 27 L8 36 M18 28 L17 37 M27 27 L34 35 M30 26 L38 31" stroke="#F5D37E" strokeWidth="2" strokeLinecap="round" />
          </g>
          <g transform="translate(210, 24)" fill="#F8DC94">
            <ellipse cx="22" cy="24" rx="11" ry="5.5" />
            <path d="M29 22 L35 12 L40 13 L33 24 Z" />
            <path d="M36 12 L34 6 M36 12 L40 7 M39 12 L42 8" stroke="#F8DC94" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M14 27 L8 36 M18 28 L17 37 M27 27 L34 35 M30 26 L38 31" stroke="#F8DC94" strokeWidth="2" strokeLinecap="round" />
          </g>
          <g transform="translate(268, 19)" fill="#FDE68A">
            <ellipse cx="22" cy="24" rx="11.5" ry="5.6" />
            <path d="M29 22 L36 12 L41 13 L33 24 Z" />
            <path d="M36 12 L34 5 M36 12 L40 6 M39 12 L43 7" stroke="#FDE68A" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M14 27 L7 36 M18 28 L17 37 M27 27 L35 35 M30 26 L39 30" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />
            <circle cx="42" cy="14" r="2.6" fill="#EF4444" />
            <circle cx="42" cy="14" r="5.5" fill="#EF4444" opacity="0.35" />
          </g>
        </svg>
      </div>
    </div>
  );
}

function CasinoMagicBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(16, 68, 46, 0.38) 0%, rgba(4, 7, 6, 0.94) 68%)',
        }}
      />
      <div
        className="animate-stage-beam absolute -top-24 left-1/4 w-72 h-[140vh] origin-top opacity-40 blur-2xl"
        style={{
          background:
            'linear-gradient(180deg, rgba(250, 214, 118, 0.38) 0%, rgba(250, 214, 118, 0.08) 55%, transparent 90%)',
        }}
      />
      <div
        className="animate-stage-beam absolute -top-24 right-1/4 w-72 h-[140vh] origin-top opacity-35 blur-2xl"
        style={{
          animationDelay: '1.8s',
          background:
            'linear-gradient(180deg, rgba(250, 214, 118, 0.32) 0%, rgba(250, 214, 118, 0.06) 55%, transparent 90%)',
        }}
      />

      {/* Magician Top Hat, Wand & Flying Cards */}
      <div className="animate-magic-glide absolute top-[8%] sm:top-[10%] left-0 w-60 sm:w-72 opacity-90 drop-shadow-[0_0_18px_rgba(246,204,104,0.45)]">
        <svg viewBox="0 0 320 96" fill="none" className="w-full h-auto">
          <path d="M10 66 Q95 30 185 52 T295 36" stroke="#FDE68A" strokeWidth="2" strokeDasharray="4 4" opacity="0.7" />
          <rect x="64" y="34" width="22" height="30" rx="3" transform="rotate(-18 64 34)" fill="#F7F4EC" stroke="#D4AF37" strokeWidth="1.6" />
          <text x="69" y="54" fill="#111714" fontSize="12" fontWeight="bold">♠</text>
          <rect x="116" y="26" width="22" height="30" rx="3" transform="rotate(8 116 26)" fill="#F7F4EC" stroke="#D4AF37" strokeWidth="1.6" />
          <text x="122" y="45" fill="#991B1B" fontSize="12" fontWeight="bold">♥</text>
          <g transform="translate(178, 22)">
            <ellipse cx="26" cy="48" rx="24" ry="6" fill="#18181B" stroke="#EAB308" strokeWidth="1.8" />
            <path d="M10 46 L14 10 C14 7, 38 7, 38 10 L42 46 Z" fill="#18181B" stroke="#D4AF37" strokeWidth="1.6" />
            <rect x="12" y="35" width="28" height="6" fill="#CA8A04" />
          </g>
          <g transform="translate(238, 18) rotate(-25)">
            <rect x="0" y="28" width="44" height="5" rx="2.5" fill="#1F2937" stroke="#FCD34D" strokeWidth="1" />
            <rect x="34" y="28" width="12" height="5" rx="2" fill="#FEF3C7" />
          </g>
          <path d="M292 22 L295 28 L302 29 L296 34 L298 40 L292 36 L286 40 L288 34 L282 29 L289 28 Z" fill="#FDE68A" />
          <circle cx="274" cy="14" r="2.2" fill="#FCD34D" />
          <circle cx="305" cy="46" r="2" fill="#FEF3C7" />
        </svg>
      </div>

      {SUIT_SEEDS.map((suit, idx) => (
        <span
          key={`suit-${idx}`}
          className="animate-suit-float absolute font-display text-xl sm:text-2xl select-none"
          style={{ left: suit.left, top: suit.top, color: suit.color, animationDelay: suit.delay }}
        >
          {suit.symbol}
        </span>
      ))}
      {STAR_SEEDS.map((s, idx) => (
        <span
          key={`glint-${idx}`}
          className="animate-twinkle absolute rounded-full bg-amber-300"
          style={{ left: s.left, top: s.top, width: `${s.size + 1}px`, height: `${s.size + 1}px`, animationDelay: s.delay }}
        />
      ))}
    </div>
  );
}

function BirthdayCelebrationBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 35%, rgba(92, 30, 78, 0.42) 0%, rgba(18, 8, 16, 0.85) 55%, rgba(7, 3, 8, 0.95) 100%)',
        }}
      />
      {BALLOON_SEEDS.map((b, idx) => (
        <div
          key={`balloon-${idx}`}
          className="animate-balloon-rise absolute w-12 sm:w-14 opacity-80"
          style={{ left: b.left, animationDelay: b.delay, animationDuration: b.duration }}
        >
          <svg viewBox="0 0 64 110" fill="none">
            <ellipse cx="32" cy="34" rx="22" ry="28" fill={b.color} opacity="0.88" />
            <ellipse cx="24" cy="24" rx="6" ry="10" transform="rotate(-18 24 24)" fill="#FFFFFF" opacity="0.28" />
            <path d="M29 62 L35 62 L32 67 Z" fill={b.color} />
            <path d="M32 67 Q28 84 34 106" stroke="#FDE68A" strokeWidth="1.2" opacity="0.55" />
          </svg>
        </div>
      ))}
      {/* Subtle floating birthday cake candle glow on side */}
      <div className="hidden md:block absolute bottom-10 right-12 w-24 opacity-45">
        <svg viewBox="0 0 96 96" fill="none">
          <rect x="20" y="54" width="56" height="24" rx="5" fill="#7C2D53" stroke="#E8B868" strokeWidth="1.5" />
          <path d="M20 62 Q30 68 40 62 T60 62 T76 62" stroke="#FDE68A" strokeWidth="2.5" fill="none" />
          <rect x="34" y="34" width="4" height="20" rx="1.5" fill="#FDE68A" />
          <rect x="46" y="30" width="4" height="24" rx="1.5" fill="#FDE68A" />
          <rect x="58" y="34" width="4" height="20" rx="1.5" fill="#FDE68A" />
          <circle cx="36" cy="28" r="4" fill="#FBBF24" />
          <circle cx="48" cy="24" r="4.5" fill="#F59E0B" />
          <circle cx="60" cy="28" r="4" fill="#FBBF24" />
        </svg>
      </div>
      {SNOW_SEEDS.map((cf, idx) => (
        <span
          key={`confetti-${idx}`}
          className="animate-snow-drift absolute -top-4 rounded-sm bg-amber-300/80"
          style={{ left: cf.left, width: `${cf.size + 2}px`, height: `${cf.size}px`, animationDelay: cf.delay, animationDuration: cf.duration }}
        />
      ))}
    </div>
  );
}

function BotecoLightsBackdrop() {
  const bulbs = ['10%', '23%', '37%', '50%', '63%', '77%', '90%'];
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 40%, rgba(102, 58, 18, 0.35) 0%, rgba(16, 10, 6, 0.88) 58%, rgba(7, 4, 2, 0.95) 100%)',
        }}
      />
      <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="absolute top-0 inset-x-0 w-full h-24 opacity-80">
        <path d="M0 18 Q300 72 600 32 T1200 24" fill="none" stroke="#4A3520" strokeWidth="2.5" />
      </svg>
      {bulbs.map((left, idx) => (
        <div
          key={`bulb-${idx}`}
          className="animate-bulb-glow absolute top-6 sm:top-8 flex flex-col items-center"
          style={{ left, animationDelay: `${idx * 0.45}s` }}
        >
          <span className="w-3 h-4 rounded-full bg-amber-300 shadow-[0_0_22px_8px_rgba(245,175,55,0.55)]" />
        </div>
      ))}
      {BUBBLE_SEEDS.map((b, idx) => (
        <span
          key={`bubble-${idx}`}
          className="animate-bubble-rise absolute rounded-full border border-amber-300/65 bg-amber-200/20"
          style={{ left: b.left, width: `${b.size}px`, height: `${b.size}px`, animationDelay: b.delay, animationDuration: b.duration }}
        />
      ))}
    </div>
  );
}

function RacingCarsBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 44%, rgba(55, 65, 81, 0.32) 0%, rgba(12, 14, 18, 0.9) 58%, rgba(5, 6, 8, 0.96) 100%)',
        }}
      />
      {/* Sports car streaking across background */}
      <div className="animate-magic-glide absolute top-[10%] left-0 w-64 sm:w-80 opacity-85 drop-shadow-[0_0_16px_rgba(245,158,11,0.45)]">
        <svg viewBox="0 0 320 90" fill="none" className="w-full h-auto">
          <path d="M8 62 L78 62 M22 52 L68 52" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
          <path
            d="M78 58 L96 42 L138 30 C166 26, 200 28, 224 40 L264 46 C276 48, 282 56, 280 62 L76 62 Z"
            fill="#F59E0B"
            opacity="0.9"
          />
          <path d="M126 42 L144 33 L192 33 L210 43 Z" fill="#111827" />
          <circle cx="122" cy="63" r="13" fill="#1F2937" stroke="#FDE68A" strokeWidth="2.5" />
          <circle cx="242" cy="63" r="13" fill="#1F2937" stroke="#FDE68A" strokeWidth="2.5" />
          <circle cx="278" cy="54" r="3.5" fill="#FEF3C7" />
        </svg>
      </div>
      {STAR_SEEDS.map((s, idx) => (
        <span
          key={`spark-${idx}`}
          className="animate-twinkle absolute rounded-full bg-amber-400"
          style={{ left: s.left, top: s.top, width: `${s.size + 1}px`, height: `${s.size + 1}px`, animationDelay: s.delay }}
        />
      ))}
    </div>
  );
}

function MotoSpeedBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 44%, rgba(127, 29, 29, 0.34) 0%, rgba(16, 7, 8, 0.9) 58%, rgba(6, 2, 3, 0.96) 100%)',
        }}
      />
      <div className="animate-magic-glide absolute top-[10%] left-0 w-56 sm:w-72 opacity-85 drop-shadow-[0_0_18px_rgba(239,68,68,0.45)]">
        <svg viewBox="0 0 280 90" fill="none" className="w-full h-auto">
          <path d="M8 64 L74 64 M18 54 L66 54" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" opacity="0.75" />
          <circle cx="102" cy="62" r="15" stroke="#FCA5A5" strokeWidth="4" fill="#180909" />
          <circle cx="212" cy="62" r="15" stroke="#FCA5A5" strokeWidth="4" fill="#180909" />
          <path d="M102 62 L138 42 L182 38 L212 62" stroke="#EF4444" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M138 42 C152 24, 174 22, 186 30 L170 42 Z" fill="#F87171" />
          <circle cx="176" cy="24" r="7" fill="#FCA5A5" />
        </svg>
      </div>
      {STAR_SEEDS.map((s, idx) => (
        <span
          key={`mspark-${idx}`}
          className="animate-twinkle absolute rounded-full bg-red-400"
          style={{ left: s.left, top: s.top, width: `${s.size + 1}px`, height: `${s.size + 1}px`, animationDelay: s.delay }}
        />
      ))}
    </div>
  );
}

function GamesArcadeBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 44%, rgba(16, 185, 129, 0.25) 0%, rgba(7, 17, 22, 0.9) 58%, rgba(3, 8, 11, 0.96) 100%)',
        }}
      />
      <div className="animate-magic-glide absolute top-[9%] left-0 w-56 sm:w-68 opacity-90 drop-shadow-[0_0_18px_rgba(52,211,153,0.45)]">
        <svg viewBox="0 0 260 90" fill="none" className="w-full h-auto">
          {/* Pixelated heart & star */}
          <rect x="26" y="42" width="12" height="12" fill="#34D399" />
          <rect x="52" y="32" width="10" height="10" fill="#FBBF24" />
          {/* Flying Console Controller */}
          <g transform="translate(110, 18)">
            <path
              d="M14 26 C14 14, 26 8, 38 12 L68 12 C80 8, 92 14, 92 26 L96 48 C97 57, 86 60, 80 54 L70 44 L36 44 L26 54 C20 60, 9 57, 10 48 Z"
              fill="#10B981"
              stroke="#A7F3D0"
              strokeWidth="2"
            />
            <rect x="26" y="25" width="14" height="4.5" fill="#052E24" />
            <rect x="30.8" y="20" width="4.5" height="14" fill="#052E24" />
            <circle cx="72" cy="23" r="3" fill="#FDE68A" />
            <circle cx="79" cy="29" r="3" fill="#F87171" />
            <circle cx="65" cy="29" r="3" fill="#60A5FA" />
            <circle cx="72" cy="35" r="3" fill="#FEF3C7" />
          </g>
        </svg>
      </div>
      {STAR_SEEDS.map((s, idx) => (
        <span
          key={`pixel-${idx}`}
          className="animate-twinkle absolute rounded-xs bg-emerald-300"
          style={{ left: s.left, top: s.top, width: `${s.size + 3}px`, height: `${s.size + 3}px`, animationDelay: s.delay }}
        />
      ))}
    </div>
  );
}

function CorporateShineBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 44%, rgba(51, 65, 85, 0.35) 0%, rgba(12, 16, 24, 0.9) 58%, rgba(6, 9, 14, 0.96) 100%)',
        }}
      />
      <div
        className="animate-stage-beam absolute -top-24 left-1/3 w-72 h-[140vh] origin-top opacity-25 blur-2xl"
        style={{
          background:
            'linear-gradient(180deg, rgba(212, 175, 106, 0.32) 0%, rgba(212, 175, 106, 0.05) 55%, transparent 90%)',
        }}
      />
      {BUBBLE_SEEDS.map((b, idx) => (
        <span
          key={`corp-${idx}`}
          className="animate-bubble-rise absolute rounded-full bg-[#d4af6a]/35"
          style={{ left: b.left, width: `${b.size - 1}px`, height: `${b.size - 1}px`, animationDelay: b.delay, animationDuration: b.duration }}
        />
      ))}
    </div>
  );
}

export function RevealCelebrationOverlay({
  skin,
  recipientName,
  chosenSlot,
  chosenGift,
  revealFlipped,
  reducedMotion,
  onMinimizeToTable,
}: RevealCelebrationOverlayProps) {
  function renderBackdropSpectacle() {
    switch (skin.id) {
      case 'natal':
        return <SantaSleighBackdrop />;
      case 'cassino':
        return <CasinoMagicBackdrop />;
      case 'aniversario':
        return <BirthdayCelebrationBackdrop />;
      case 'boteco':
        return <BotecoLightsBackdrop />;
      case 'carros':
        return <RacingCarsBackdrop />;
      case 'motos':
        return <MotoSpeedBackdrop />;
      case 'games':
        return <GamesArcadeBackdrop />;
      case 'corporativo':
        return <CorporateShineBackdrop />;
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Presente escolhido revelado"
      className="fixed inset-0 z-40 bg-[#050302]/88 backdrop-blur-[3px] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      {renderBackdropSpectacle()}

      <div className="relative z-10 min-h-full w-full max-w-lg grid grid-rows-[minmax(12px,1fr)_auto_minmax(12px,1fr)] justify-items-center">
        <div className="self-end pb-4 text-center">
          {revealFlipped && (
            <motion.p
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-black/70 border border-amber-300/35 px-3.5 py-1.5 text-[11px] uppercase tracking-[0.18em] text-amber-200 font-semibold shadow-lg"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>
                Carta {chosenSlot + 1} · {skin.copy.revealTagline}
              </span>
            </motion.p>
          )}
        </div>

        {/* Centerpiece Card — Dead-center X & Y */}
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -inset-12 sm:-inset-16 rounded-full transition-opacity duration-700 ${
              revealFlipped ? 'opacity-100' : 'opacity-40'
            }`}
            style={{
              background:
                'radial-gradient(circle, rgba(251, 207, 108, 0.48) 0%, rgba(235, 165, 52, 0.2) 42%, transparent 72%)',
            }}
          />
          {revealFlipped && (
            <div
              aria-hidden="true"
              className="animate-reveal-halo pointer-events-none absolute -inset-14 sm:-inset-20 rounded-full opacity-60"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0deg, rgba(253, 224, 130, 0.32) 25deg, transparent 55deg, rgba(253, 224, 130, 0.22) 120deg, transparent 155deg, rgba(253, 224, 130, 0.32) 215deg, transparent 250deg, rgba(253, 224, 130, 0.22) 310deg, transparent 360deg)',
                maskImage: 'radial-gradient(circle, black 35%, transparent 72%)',
                WebkitMaskImage:
                  'radial-gradient(circle, black 35%, transparent 72%)',
              }}
            />
          )}

          <motion.div
            initial={{ scale: 0.76, opacity: 0.2 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              duration: reducedMotion ? 0.25 : 0.7,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative z-10"
          >
            <TactileCard
              skin={skin}
              faceUp={revealFlipped}
              highlighted={true}
              data={chosenGift}
            />
          </motion.div>
        </div>

        <div className="self-start pt-4 w-full max-w-md flex flex-col items-center text-center">
          {revealFlipped && chosenGift && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12 }}
              className={`w-full rounded-2xl px-5 py-3.5 space-y-1 ${skin.card.panelSurfaceClass}`}
            >
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#fcf6ee]">
                {chosenGift.name}
              </h2>
              <p className="text-xs sm:text-sm text-[#e0d4c7] leading-relaxed">
                {chosenGift.hint || skin.copy.revealSubline(recipientName)}
              </p>
            </motion.div>
          )}

          <button
            type="button"
            onClick={onMinimizeToTable}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-black/65 hover:bg-black/80 border border-white/18 px-4 py-2 text-xs text-[#f0e5d8] transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Ver mesa completa</span>
          </button>
        </div>
      </div>
    </div>
  );
}
