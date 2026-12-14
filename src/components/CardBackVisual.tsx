import { useEffect, useState } from 'react';
import type { SkinDefinition } from '../skins/types';

interface CardBackVisualProps {
  skin: SkinDefinition;
}

function CustomSvgCardBack({ skin }: { skin: SkinDefinition }) {
  if (skin.id === 'carros') {
    return (
      <div className="relative h-full w-full p-2.5 flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1f2229] via-[#13151a] to-[#0a0b0e]">
        <div className="h-full w-full rounded-lg border border-amber-400/50 relative flex items-center justify-center overflow-hidden">
          {/* Checkered racing band top & bottom */}
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-3 opacity-35"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, #f59e0b 0 8px, transparent 8px 16px)',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute bottom-0 inset-x-0 h-3 opacity-35"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, transparent 0 8px, #f59e0b 8px 16px)',
            }}
          />
          {/* Racing Tachometer Crest */}
          <svg
            viewBox="0 0 120 120"
            className="w-24 h-24 drop-shadow-[0_0_14px_rgba(245,158,11,0.35)]"
            fill="none"
          >
            <circle cx="60" cy="60" r="48" stroke="#F59E0B" strokeWidth="2.5" strokeDasharray="6 4" />
            <circle cx="60" cy="60" r="38" stroke="#E5E7EB" strokeWidth="1.2" opacity="0.5" />
            <path d="M28 76 A38 38 0 1 1 92 76" stroke="#FBBF24" strokeWidth="4" strokeLinecap="round" />
            <path d="M60 60 L82 38" stroke="#EF4444" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="60" cy="60" r="6" fill="#FDE68A" />
            <path d="M36 90 L84 90" stroke="#F59E0B" strokeWidth="2" opacity="0.7" />
          </svg>
        </div>
      </div>
    );
  }

  if (skin.id === 'motos') {
    return (
      <div className="relative h-full w-full p-2.5 flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#271012] via-[#15090a] to-[#0a0505]">
        <div className="h-full w-full rounded-lg border border-red-400/50 relative flex items-center justify-center overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                'repeating-linear-gradient(-45deg, #ef4444 0 2px, transparent 2px 14px)',
            }}
          />
          {/* Winged Helmet & Speed Crest */}
          <svg
            viewBox="0 0 120 120"
            className="w-24 h-24 drop-shadow-[0_0_16px_rgba(239,68,68,0.4)]"
            fill="none"
          >
            <polygon
              points="60,10 104,36 104,84 60,110 16,84 16,36"
              stroke="#EF4444"
              strokeWidth="2"
              opacity="0.85"
            />
            <polygon
              points="60,20 94,40 94,80 60,100 26,80 26,40"
              stroke="#FCA5A5"
              strokeWidth="1"
              opacity="0.45"
            />
            {/* Racing helmet silhouette */}
            <path
              d="M36 68 C36 46, 52 36, 70 38 C82 39, 88 50, 86 64 C84 74, 72 78, 56 78 L38 76 Z"
              fill="#F87171"
              opacity="0.9"
            />
            <path d="M56 48 L84 51 L80 62 L54 58 Z" fill="#180909" />
            <path d="M22 66 L36 66 M20 74 L38 74" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    );
  }

  if (skin.id === 'games') {
    return (
      <div className="relative h-full w-full p-2.5 flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0f2229] via-[#09131a] to-[#05090d]">
        <div className="h-full w-full rounded-lg border border-emerald-400/50 relative flex items-center justify-center overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(rgba(52, 211, 153, 0.5) 1px, transparent 1px)',
              backgroundSize: '12px 12px',
            }}
          />
          {/* Pixelated Joystick & Quest Diamond */}
          <svg
            viewBox="0 0 120 120"
            className="w-24 h-24 drop-shadow-[0_0_16px_rgba(52,211,153,0.45)]"
            fill="none"
          >
            <rect x="22" y="22" width="76" height="76" rx="14" stroke="#34D399" strokeWidth="2" opacity="0.85" />
            {/* Controller silhouette */}
            <path
              d="M34 56 C34 46, 42 42, 50 44 L70 44 C78 42, 86 46, 86 56 L89 72 C90 79, 82 82, 77 77 L70 69 L50 69 L43 77 C38 82, 30 79, 31 72 Z"
              fill="#10B981"
              opacity="0.88"
            />
            {/* D-pad */}
            <rect x="42" y="53" width="10" height="3.5" fill="#052E24" />
            <rect x="45.2" y="50" width="3.5" height="10" fill="#052E24" />
            {/* Action buttons */}
            <circle cx="72" cy="52" r="2.3" fill="#FDE68A" />
            <circle cx="77" cy="57" r="2.3" fill="#F87171" />
            <circle cx="67" cy="57" r="2.3" fill="#60A5FA" />
            <circle cx="72" cy="62" r="2.3" fill="#A7F3D0" />
          </svg>
        </div>
      </div>
    );
  }

  // Corporativo & Negócios
  return (
    <div className="relative h-full w-full p-2.5 flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1b222e] via-[#121720] to-[#0a0d13]">
      <div className="h-full w-full rounded-lg border border-[#d4af6a]/55 relative flex items-center justify-center overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-2 rounded border border-[#d4af6a]/25 pointer-events-none"
        />
        <svg
          viewBox="0 0 120 120"
          className="w-24 h-24 drop-shadow-[0_0_12px_rgba(212,175,106,0.3)]"
          fill="none"
        >
          <rect x="28" y="28" width="64" height="64" transform="rotate(45 60 60)" stroke="#D4AF6A" strokeWidth="1.8" />
          <circle cx="60" cy="60" r="30" stroke="#D4AF6A" strokeWidth="1.5" opacity="0.7" />
          {/* Fountain pen nib crest */}
          <path
            d="M60 36 L72 58 L65 76 L55 76 L48 58 Z"
            fill="#D4AF6A"
            opacity="0.9"
          />
          <line x1="60" y1="36" x2="60" y2="60" stroke="#121720" strokeWidth="2" />
          <circle cx="60" cy="60" r="2.5" fill="#121720" />
          <rect x="53" y="78" width="14" height="5" rx="1" fill="#E5C787" />
        </svg>
      </div>
    </div>
  );
}

export function CardBackVisual({ skin }: CardBackVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [skin.id, skin.scene.cardBackImage]);

  if (skin.scene.cardBackImage && !imgFailed) {
    return (
      <img
        src={skin.scene.cardBackImage}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-full w-full object-cover select-none"
      />
    );
  }

  return <CustomSvgCardBack skin={skin} />;
}
