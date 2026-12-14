import { useEffect, useRef, useState } from 'react';
import { Camera, Gift, Square, SquareCheck, Trash2, X } from 'lucide-react';
import type { GiftType } from '../shared/giftFormat';
import type { SkinDefinition } from '../skins/types';
import { CardBackVisual } from './CardBackVisual';
import { PixValueArt } from './PixValueArt';

export interface EditableGiftDraft {
  localKey: string;
  giftType: GiftType;
  name: string;
  hint: string;
  cashValueCents: number | null;
  cashMaskInput: string;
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
  onChangeGiftType: (nextType: GiftType) => void;
  onChangeCashMask: (rawValue: string) => void;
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
  onChangeGiftType,
  onChangeCashMask,
  onChangeField,
  onUploadFile,
  onClearPhoto,
  onRemoveCard,
}: EditableTableCardProps) {
  const [previewFailed, setPreviewFailed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setPreviewFailed(false);
  }, [gift.previewUrl]);

  const artworkMap: Record<string, string> = {
    natal: 'linear-gradient(145deg, #4b141c 0%, #240b0e 100%)',
    cassino: 'linear-gradient(145deg, #0d3224 0%, #071b13 100%)',
    aniversario: 'linear-gradient(145deg, #4b1d42 0%, #240c1f 100%)',
    boteco: 'linear-gradient(145deg, #332414 0%, #1a1109 100%)',
    carros: 'linear-gradient(145deg, #252831 0%, #12141a 100%)',
    motos: 'linear-gradient(145deg, #3d1215 0%, #1a0809 100%)',
    games: 'linear-gradient(145deg, #102a33 0%, #07141a 100%)',
    corporativo: 'linear-gradient(145deg, #1c2432 0%, #0e131b 100%)',
  };
  const systemArtworkStyle = artworkMap[skin.id] || artworkMap.natal;

  const hasVisiblePreview = Boolean(gift.previewUrl && !previewFailed);
  const isCashGift = gift.giftType === 'VALOR';

  return (
    <div className="relative w-64 sm:w-[272px] aspect-[3/4] perspective-1200 select-none">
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
            {/* Gift Type Selector: [] Item ou [] Valor */}
            <div
              role="radiogroup"
              aria-label={`Tipo do presente da Carta ${index + 1}`}
              className="mb-1.5 flex items-center justify-between gap-1.5 rounded-md bg-black/5 px-1.5 py-1 border border-black/10 shrink-0"
            >
              <button
                type="button"
                role="radio"
                aria-checked={!isCashGift}
                onClick={() => onChangeGiftType('ITEM')}
                className={`flex-1 flex items-center justify-center gap-1.5 rounded py-0.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  !isCashGift
                    ? 'bg-[#1e1714] text-[#fcf6ee] shadow-sm'
                    : 'text-[#3b302a]/75 hover:text-[#1e1714]'
                }`}
              >
                {!isCashGift ? (
                  <SquareCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                ) : (
                  <Square className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>Item</span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={isCashGift}
                onClick={() => onChangeGiftType('VALOR')}
                className={`flex-1 flex items-center justify-center gap-1.5 rounded py-0.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isCashGift
                    ? 'bg-[#0b3a34] text-[#eafffc] shadow-sm'
                    : 'text-[#3b302a]/75 hover:text-[#1e1714]'
                }`}
              >
                {isCashGift ? (
                  <SquareCheck className="w-3.5 h-3.5 text-[#5eead4] shrink-0" />
                ) : (
                  <Square className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>Valor</span>
              </button>
            </div>

            {/* 4:3 Visual Slot: Photo upload for Item OR PIX + Value for Valor */}
            <div className="relative w-full aspect-[4/3] rounded-md overflow-hidden bg-[#1e1714]/10 shrink-0 group">
              {isCashGift ? (
                <PixValueArt cashValueCents={gift.cashValueCents} skin={skin} />
              ) : (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onUploadFile(file);
                      e.currentTarget.value = '';
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label={`Selecionar foto para a Carta ${index + 1}`}
                    className="block h-full w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
                  >
                    {hasVisiblePreview ? (
                      <>
                        <img
                          src={gift.previewUrl!}
                          alt={gift.name || `Presente ${index + 1}`}
                          onError={() => setPreviewFailed(true)}
                          className="h-full w-full object-cover"
                        />
                        {gift.uploading ? (
                          <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                            <span className="px-2.5 py-1 rounded-md bg-black/80 text-xs font-medium text-amber-200 animate-pulse">
                              Enviando foto...
                            </span>
                          </div>
                        ) : (
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/45 transition-colors flex items-center justify-center">
                            <span className="opacity-0 group-hover:opacity-100 transition-opacity px-2.5 py-1 rounded-md bg-black/75 text-white text-[11px] font-medium flex items-center gap-1.5">
                              <Camera className="w-3.5 h-3.5" />
                              Trocar foto
                            </span>
                          </div>
                        )}
                      </>
                    ) : gift.uploading ? (
                      <div
                        className="h-full w-full flex flex-col items-center justify-center p-3 text-center"
                        style={{ background: systemArtworkStyle }}
                      >
                        <span className="text-xs font-medium text-amber-200 animate-pulse">
                          Enviando foto...
                        </span>
                      </div>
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
                          {previewFailed ? 'Tentar outra foto' : 'Foto opcional'}
                        </span>
                        <span className="text-[10px] text-amber-200/70 mt-0.5">
                          Toque para enviar
                        </span>
                      </div>
                    )}
                  </button>

                  {hasVisiblePreview && !gift.uploading && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onClearPhoto();
                      }}
                      aria-label="Remover foto desta carta"
                      title="Remover foto"
                      className="absolute top-1.5 right-1.5 z-10 w-6 h-6 rounded-full bg-black/75 text-white hover:bg-red-700 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              )}
            </div>

            {gift.error && !isCashGift && (
              <p className="mt-1 text-[10px] text-red-700 font-medium leading-tight">
                {gift.error}
              </p>
            )}

            {/* Inline Editable Card Primary Field (Item Name OR Masked BRL Cash Input) & Optional Hint */}
            <div className="mt-2 flex-1 flex flex-col justify-between min-h-0">
              <div className="space-y-1.5">
                {isCashGift ? (
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={18}
                    value={gift.cashMaskInput}
                    onChange={(e) => onChangeCashMask(e.target.value)}
                    placeholder="Valor em R$ 0,00 *"
                    aria-label={`Valor em dinheiro da Carta ${index + 1}`}
                    className={`w-full bg-transparent border-b border-[#0b5e54]/35 focus:border-[#0b5e54] pb-1 text-base font-bold tabular-nums leading-snug focus:outline-none placeholder:text-black/40 placeholder:font-medium ${skin.card.frontTitleClass}`}
                  />
                ) : (
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={gift.name}
                    onChange={(e) => onChangeField('name', e.target.value)}
                    placeholder="Nome do presente *"
                    aria-label={`Nome do presente da Carta ${index + 1}`}
                    className={`w-full bg-transparent border-b border-black/15 focus:border-amber-700 pb-1 text-base font-semibold leading-snug focus:outline-none placeholder:text-black/35 ${skin.card.frontTitleClass}`}
                  />
                )}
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
                <span>{isCashGift ? 'PIX · ✦' : `${skin.shortName} · ✦`}</span>
              </div>
            </div>
          </div>
        </div>

        {/* CARD BACK PREVIEW */}
        <div
          className={`absolute inset-0 backface-hidden rotate-y-180 rounded-xl overflow-hidden border ${skin.card.backBorderClass}`}
          style={{ background: skin.scene.cardBackFallbackGradient }}
        >
          <CardBackVisual skin={skin} />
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
