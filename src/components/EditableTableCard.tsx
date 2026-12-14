import { useState } from 'react';
import { Camera, Gift, Trash2, X } from 'lucide-react';
import type { SkinDefinition } from '../skins/types';

export interface EditableGiftDraft {
  localKey: string;
  name: string;
  hint: string;
  uploadId: string | null;
  previewUrl: string | null;
  uploading: boolean;
  error: string | null;
}

interface EditableTableCardProps {
  skin: SkinDefinition;
  index: number;
  canRemove: boolean;
  showBackPreview: boolean;
  gift: EditableGiftDraft;
  onChangeField: (field: 'name' | 'hint', value: string) => void;
  onUploadFile: (file: File) => void;
  onClearPhoto: () => void;
  onRemoveCard: () => void;
}

export function EditableTableCard({
  skin,
  index,
  canRemove,
  showBackPreview,
  gift,
  onChangeField,
  onUploadFile,
  onClearPhoto,
  onRemoveCard,
}: EditableTableCardProps) {
  const [backFailed, setBackFailed] = useState(false);

  const systemArtworkStyle =
    skin.id === 'cassino'
      ? 'linear-gradient(145deg, #0d3224 0%, #071b13 100%)'
      : 'linear-gradient(145deg, #4b141c 0%, #240b0e 100%)';

  return (
    <div className="relative w-60 sm:w-64 aspect-[3/4] perspective-1200 select-none">
      {/* Ambient card drop shadow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-2xl shadow-[0_20px_42px_rgba(0,0,0,0.82)]"
      />

      {/* Remove card button */}
      {canRemove && !showBackPreview && (
        <button
          type="button"
          onClick={onRemoveCard}
          aria-label={`Remover Carta ${index + 1}`}
          title={`Remover Carta ${index + 1}`}
          className="absolute -top-2.5 -right-2.5 z-30 w-7 h-7 rounded-full bg-[#1b1210] border border-white/25 text-[#f5eadc] hover:bg-red-700 hover:border-red-400 flex items-center justify-center shadow-lg transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}

      {/* 3D Flip Container */}
      <div
        className="relative h-full w-full preserve-3d transition-transform ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          transitionDuration: `${skin.motion.flipMs}ms`,
          transform: showBackPreview ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* CARD FRONT (Live Editable Face) */}
        <div
          className={`absolute inset-0 backface-hidden rounded-xl overflow-hidden paper-grain p-3 flex flex-col border border-black/20 ${skin.card.frontSurfaceClass}`}
        >
          <div
            className={`flex-1 rounded-lg border ${skin.card.frontInnerBorderClass} p-2.5 flex flex-col overflow-hidden`}
          >
            {/* Interactive 4:3 Photo Slot */}
            <div className="relative w-full aspect-[4/3] rounded-md overflow-hidden bg-[#1e1714]/10 shrink-0 group">
              <label className="block h-full w-full cursor-pointer">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadFile(file);
                    e.currentTarget.value = '';
                  }}
                />
                {gift.uploading ? (
                  <div
                    className="h-full w-full flex flex-col items-center justify-center p-3 text-center"
                    style={{ background: systemArtworkStyle }}
                  >
                    <span className="text-xs font-medium text-amber-200 animate-pulse">
                      Enviando foto...
                    </span>
                  </div>
                ) : gift.previewUrl ? (
                  <>
                    <img
                      src={gift.previewUrl}
                      alt={gift.name || `Presente ${index + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/45 transition-colors flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity px-2.5 py-1 rounded-md bg-black/75 text-white text-[11px] font-medium flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5" />
                        Trocar foto
                      </span>
                    </div>
                  </>
                ) : (
                  <div
                    className="h-full w-full flex flex-col items-center justify-center p-3 text-center relative transition-[filter] group-hover:brightness-110"
                    style={{ background: systemArtworkStyle }}
                  >
                    <div
                      aria-hidden="true"
                      className="absolute inset-2 rounded border border-amber-300/25 pointer-events-none"
                    />
                    <div className="w-10 h-10 rounded-full border border-amber-300/45 bg-black/30 flex items-center justify-center mb-1.5">
                      <Gift className="w-4 h-4 text-amber-200" />
                    </div>
                    <span className="text-[11px] font-medium text-amber-100 flex items-center gap-1">
                      <Camera className="w-3 h-3" />
                      Foto opcional
                    </span>
                    <span className="text-[10px] text-amber-200/70 mt-0.5">
                      Toque para enviar
                    </span>
                  </div>
                )}
              </label>

              {gift.previewUrl && !gift.uploading && (
                <button
                  type="button"
                  onClick={onClearPhoto}
                  aria-label="Remover foto desta carta"
                  title="Remover foto"
                  className="absolute top-1.5 right-1.5 z-10 w-6 h-6 rounded-full bg-black/70 text-white hover:bg-red-700 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {gift.error && (
              <p className="mt-1 text-[10px] text-red-700 font-medium leading-tight">
                {gift.error}
              </p>
            )}

            {/* Inline Editable Card Title & Hint */}
            <div className="mt-2.5 flex-1 flex flex-col justify-between min-h-0">
              <div className="space-y-1.5">
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={gift.name}
                  onChange={(e) => onChangeField('name', e.target.value)}
                  placeholder={`Nome do presente *`}
                  aria-label={`Nome do presente da Carta ${index + 1}`}
                  className={`w-full bg-transparent border-b border-black/15 focus:border-amber-700 pb-1 text-base font-semibold leading-snug focus:outline-none placeholder:text-black/35 ${skin.card.frontTitleClass}`}
                />
                <textarea
                  rows={2}
                  maxLength={140}
                  value={gift.hint}
                  onChange={(e) => onChangeField('hint', e.target.value)}
                  placeholder="Dica ou recado (opcional)"
                  aria-label={`Dica da Carta ${index + 1}`}
                  className={`w-full bg-transparent text-xs leading-relaxed resize-none focus:outline-none placeholder:text-black/35 ${skin.card.frontHintClass}`}
                />
              </div>

              <div className="pt-1 flex items-center justify-between text-[10px] tracking-widest uppercase opacity-60">
                <span>Carta {index + 1}</span>
                <span>{skin.shortName} · ✦</span>
              </div>
            </div>
          </div>
        </div>

        {/* CARD BACK PREVIEW */}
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
          <div className="pointer-events-none absolute bottom-3 inset-x-0 flex justify-center">
            <span className="px-2.5 py-0.5 rounded bg-black/65 text-[10px] font-medium tracking-wider text-amber-200 tabular-nums">
              Carta {index + 1}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
