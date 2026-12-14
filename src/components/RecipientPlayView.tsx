import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { RefreshCw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { api, type PlayRoundResponse, type RevealedSlotGift } from '../lib/api';
import type { GiftType } from '../shared/giftFormat';
import { getSkin } from '../skins/registry';
import { RevealCelebrationOverlay } from './RevealCelebrationOverlay';
import { TableBackdrop } from './TableBackdrop';
import { TactileCard } from './TactileCard';

type ChoreographyStage =
  | 'IDLE'
  | 'FLIP_TO_BACK'
  | 'GATHER_CENTER'
  | 'HOLD_STACK'
  | 'SHUFFLE_IN_PILE'
  | 'WAIT_SERVER_SEAL'
  | 'DEAL_OUT';

interface RecipientPlayViewProps {
  slug: string;
}

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function RecipientPlayView({ slug }: RecipientPlayViewProps) {
  const [round, setRound] = useState<PlayRoundResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [muted, setMuted] = useState(false);
  const [choreography, setChoreography] = useState<ChoreographyStage>('IDLE');
  const [shufflePass, setShufflePass] = useState(0);
  const [sealRetryMessage, setSealRetryMessage] = useState<string | null>(null);
  const [choosingSlot, setChoosingSlot] = useState<number | null>(null);
  const [revealFlipped, setRevealFlipped] = useState(false);
  const [showSpotlightOverlay, setShowSpotlightOverlay] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [centerDeltas, setCenterDeltas] = useState<Array<{ dx: number; dy: number }>>([]);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    api
      .getPlayRound(slug)
      .then((data) => {
        if (cancelled) return;
        setRound(data);
        if (data.status === 'CHOSEN') {
          setRevealFlipped(true);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Não foi possível abrir esta mesa de presentes.'
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    if (!next) soundEngine.unlock();
  }

  function measureCenterDeltas(count: number): Array<{ dx: number; dy: number }> {
    const stageEl = stageRef.current;
    if (!stageEl) {
      return Array.from({ length: count }, () => ({ dx: 0, dy: 0 }));
    }
    const stageRect = stageEl.getBoundingClientRect();
    const stageCenterX = stageRect.left + stageRect.width / 2;
    const stageCenterY = stageRect.top + stageRect.height / 2;

    return Array.from({ length: count }, (_, idx) => {
      const cardEl = cardRefs.current[idx];
      if (!cardEl) return { dx: 0, dy: 0 };
      const r = cardEl.getBoundingClientRect();
      return {
        dx: stageCenterX - (r.left + r.width / 2),
        dy: stageCenterY - (r.top + r.height / 2),
      };
    });
  }

  async function handleStartShuffle() {
    if (!round || round.status !== 'CREATED' || choreography !== 'IDLE') return;

    soundEngine.unlock();
    const skin = getSkin(round.skinId);
    const reduced = prefersReducedMotion();
    const count = round.cardCount;
    setActionError(null);
    setSealRetryMessage(null);

    // Measure exact distance from each card to table center BEFORE moving
    const deltas = measureCenterDeltas(count);
    setCenterDeltas(deltas);

    // Start server sealed shuffle & email gabarito request in parallel with visual gather
    const serverShufflePromise = api
      .shufflePlayRound(slug)
      .then((res) => ({ ok: true as const, res }))
      .catch((err) => ({ ok: false as const, err }));

    // Step 1: Flip all cards face-down
    setChoreography('FLIP_TO_BACK');
    soundEngine.playCardFlip(skin.audio);
    await wait(reduced ? 260 : skin.motion.flipMs);
    if (!mountedRef.current) return;

    // Step 2: Gather all cards into a single central stack
    setChoreography('GATHER_CENTER');
    await wait(reduced ? 340 : skin.motion.gatherMs);
    if (!mountedRef.current) return;

    // Step 3: Hold aligned central stack briefly so visual tracking is impossible
    setChoreography('HOLD_STACK');
    await wait(reduced ? 480 : skin.motion.holdMs);
    if (!mountedRef.current) return;

    // Step 4: Shuffle from the central pile
    setChoreography('SHUFFLE_IN_PILE');
    const cycles = reduced ? 2 : skin.motion.shuffleCycles;
    const stepMs = reduced ? 260 : skin.motion.shuffleStepMs;

    for (let pass = 1; pass <= cycles; pass++) {
      setShufflePass(pass);
      soundEngine.playShuffleRiffle(skin.audio);
      await wait(stepMs);
      if (!mountedRef.current) return;
    }

    // Re-align stack cleanly while waiting for server seal & gabarito confirmation
    setChoreography('WAIT_SERVER_SEAL');
    const outcome = await serverShufflePromise;
    if (!mountedRef.current) return;

    if (!outcome.ok) {
      const msg =
        outcome.err instanceof Error
          ? outcome.err.message
          : 'Não foi possível selar a mesa neste instante.';
      setSealRetryMessage(msg);
      return;
    }

    // Step 5: Purge initial face-up gifts from state and deal opaque face-down slots
    setRound({
      title: round.title,
      recipientName: round.recipientName,
      skinId: round.skinId,
      status: 'SHUFFLED',
      readyForChoice: outcome.res.readyForChoice,
      cardCount: outcome.res.cardCount,
      slots: outcome.res.slots,
    });

    setChoreography('DEAL_OUT');
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        if (mountedRef.current) soundEngine.playCardDeal(skin.audio, i);
      }, i * 75);
    }

    await wait(reduced ? 280 : skin.motion.dealMs);
    if (!mountedRef.current) return;
    setChoreography('IDLE');
  }

  async function handleRetrySeal() {
    if (!round) return;
    soundEngine.unlock();
    const skin = getSkin(round.skinId);
    setSealRetryMessage(null);
    setActionError(null);
    try {
      const res = await api.shufflePlayRound(slug);
      setRound({
        title: round.title,
        recipientName: round.recipientName,
        skinId: round.skinId,
        status: 'SHUFFLED',
        readyForChoice: res.readyForChoice,
        cardCount: res.cardCount,
        slots: res.slots,
      });
      setChoreography('DEAL_OUT');
      soundEngine.playCardDeal(skin.audio, 0);
      await wait(skin.motion.dealMs);
      if (mountedRef.current) setChoreography('IDLE');
    } catch (err) {
      setSealRetryMessage(
        err instanceof Error ? err.message : 'Ainda aguardando confirmação do envio.'
      );
    }
  }

  async function handleChooseSlot(slot: number) {
    if (
      !round ||
      round.status !== 'SHUFFLED' ||
      !round.readyForChoice ||
      choreography !== 'IDLE' ||
      choosingSlot !== null
    ) {
      return;
    }

    soundEngine.unlock();
    const skin = getSkin(round.skinId);
    const reduced = prefersReducedMotion();
    setChoosingSlot(slot);
    setActionError(null);

    try {
      const res = await api.choosePlaySlot(slug, slot);
      setRound({
        title: round.title,
        recipientName: round.recipientName,
        skinId: round.skinId,
        status: 'CHOSEN',
        cardCount: round.cardCount,
        chosenSlot: res.chosenSlot,
        chosenAt: res.chosenAt,
        chosenGift: res.chosenGift,
        revealedSlots: res.revealedSlots,
      });

      // Dramatic suspense pause before flipping the centerpiece card
      setShowSpotlightOverlay(true);
      setRevealFlipped(false);
      await wait(reduced ? 180 : 420);
      if (!mountedRef.current) return;

      setRevealFlipped(true);
      soundEngine.playRevealChord(skin.audio);
    } catch (err) {
      const typed = err as Error & {
        status?: number;
        payload?: {
          status?: string;
          chosenSlot?: number;
          chosenGift?: {
            giftType: GiftType;
            name: string;
            hint: string;
            cashValueCents: number | null;
            imageUrl: string | null;
          } | null;
          revealedSlots?: RevealedSlotGift[];
        };
      };

      if (typed.status === 409 && typed.payload?.status === 'CHOSEN') {
        setRound({
          title: round.title,
          recipientName: round.recipientName,
          skinId: round.skinId,
          status: 'CHOSEN',
          cardCount: round.cardCount,
          chosenSlot: typed.payload.chosenSlot ?? 0,
          chosenAt: Date.now(),
          chosenGift: typed.payload.chosenGift ?? null,
          revealedSlots: typed.payload.revealedSlots,
        });
        setRevealFlipped(true);
      } else {
        setActionError(
          err instanceof Error ? err.message : 'Não foi possível registrar sua escolha.'
        );
      }
    } finally {
      if (mountedRef.current) setChoosingSlot(null);
    }
  }

  const fallbackSkin = getSkin('natal');

  if (loading) {
    return (
      <TableBackdrop skin={fallbackSkin}>
        <div className="flex-1 flex items-center justify-center px-6">
          <p className="font-display text-2xl text-[#f7efe4] animate-pulse">
            Preparando a mesa...
          </p>
        </div>
      </TableBackdrop>
    );
  }

  if (loadError || !round) {
    return (
      <TableBackdrop skin={fallbackSkin}>
        <div className="flex-1 flex items-center justify-center px-6">
          <div className="max-w-md w-full rounded-2xl bg-black/55 border border-white/15 p-8 text-center space-y-4">
            <h1 className="font-display text-2xl text-[#fcf6ee]">
              Mesa não encontrada
            </h1>
            <p className="text-sm text-[#cfc3b6]">
              {loadError || 'Verifique se o link foi copiado por completo.'}
            </p>
          </div>
        </div>
      </TableBackdrop>
    );
  }

  const skin = getSkin(round.skinId);
  const reduced = prefersReducedMotion();

  if (round.status === 'EXPIRED') {
    return (
      <TableBackdrop skin={skin}>
        <div className="flex-1 flex items-center justify-center px-6">
          <div className={`max-w-md w-full rounded-2xl p-8 text-center space-y-4 ${skin.card.panelSurfaceClass}`}>
            <h1 className="font-display text-3xl text-[#fcf6ee]">
              {skin.copy.expiredTitle}
            </h1>
            <p className="text-sm text-[#d1c5b8] leading-relaxed">
              {skin.copy.expiredBody}
            </p>
          </div>
        </div>
      </TableBackdrop>
    );
  }

  const isChosen = round.status === 'CHOSEN';
  const isShuffling = choreography !== 'IDLE';
  const isPendingEmailGate =
    (round.status === 'SHUFFLED' && !round.readyForChoice) || sealRetryMessage !== null;

  function getChoreographyMotion(index: number, total: number) {
    const delta = centerDeltas[index] || { dx: 0, dy: 0 };
    const mid = (total - 1) / 2;

    if (choreography === 'IDLE') {
      const fanTilt = round?.status === 'CREATED' ? (index - mid) * 1.3 : 0;
      return {
        x: 0,
        y: 0,
        rotate: fanTilt,
        scale: 1,
      };
    }

    if (choreography === 'FLIP_TO_BACK') {
      return {
        x: 0,
        y: 0,
        rotate: 0,
        scale: 1,
      };
    }

    if (
      choreography === 'GATHER_CENTER' ||
      choreography === 'HOLD_STACK' ||
      choreography === 'WAIT_SERVER_SEAL'
    ) {
      return {
        x: delta.dx + (index - mid) * 1.5,
        y: delta.dy - index * 1.5,
        rotate: (index % 2 === 0 ? -1 : 1) * 1.4,
        scale: 0.96,
      };
    }

    if (choreography === 'SHUFFLE_IN_PILE') {
      if (reduced) {
        const nudge = (index + shufflePass) % 2 === 0 ? -10 : 10;
        return {
          x: delta.dx + nudge,
          y: delta.dy - index * 1.5,
          rotate: 0,
          scale: 0.97,
        };
      }
      const isEven = (index + shufflePass) % 2 === 0;
      const spreadX = isEven ? -52 : 52;
      const spreadY = isEven ? -10 : 10;
      return {
        x: delta.dx + spreadX,
        y: delta.dy + spreadY - index * 1.5,
        rotate: isEven ? -5 : 5,
        scale: 0.95,
      };
    }

    // DEAL_OUT
    return {
      x: 0,
      y: 0,
      rotate: 0,
      scale: 1,
    };
  }

  function getStatusPrompt(): { title: string; subtitle: string } {
    if (isPendingEmailGate) {
      return {
        title: 'Selando a mesa...',
        subtitle:
          sealRetryMessage ||
          'Confirmando o aviso da rodada com quem preparou a surpresa.',
      };
    }
    if (choreography === 'FLIP_TO_BACK' || choreography === 'GATHER_CENTER') {
      return {
        title: skin.copy.gatheringLabel,
        subtitle: 'Todas as cartas estão sendo reunidas no centro.',
      };
    }
    if (choreography === 'HOLD_STACK' || choreography === 'WAIT_SERVER_SEAL') {
      return {
        title: skin.copy.holdingLabel,
        subtitle: 'Mantenha os olhos na mesa.',
      };
    }
    if (choreography === 'SHUFFLE_IN_PILE' || choreography === 'DEAL_OUT') {
      return {
        title: skin.copy.shufflingLabel,
        subtitle: 'As posições agora são um segredo.',
      };
    }
    if (round!.status === 'CREATED') {
      return {
        title: skin.copy.recipientGreeting(round!.recipientName),
        subtitle: skin.copy.recipientPreShuffleSubline,
      };
    }
    if (round!.status === 'SHUFFLED') {
      return {
        title: skin.copy.pickPrompt,
        subtitle: skin.copy.pickSubline,
      };
    }
    return {
      title: skin.copy.revealTagline,
      subtitle: skin.copy.revealSubline(round!.recipientName),
    };
  }

  const prompt = getStatusPrompt();

  return (
    <TableBackdrop skin={skin} spotlightFocused={isChosen && revealFlipped}>
      {/* Minimal ambient top bar with solid contrast backing */}
      <header className="w-full bg-[#0a0706]/80 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-5 py-3.5 flex items-center justify-between gap-6">
          <div className="min-w-0">
            <p className="text-xs tracking-wider uppercase text-amber-300 truncate">
              {skin.shortName}
            </p>
            <h2 className="font-display text-base sm:text-lg font-medium text-[#fcf6ee] truncate">
              {round.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Ativar sons da mesa' : 'Silenciar sons da mesa'}
            className="h-10 px-3 rounded-xl bg-black/55 border border-white/18 text-xs text-[#efe4d6] hover:text-white flex items-center gap-2 shrink-0 cursor-pointer transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{muted ? 'Silenciado' : 'Som'}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-8 flex flex-col items-center justify-center gap-8">
        {/* Emotional Scene Title over dark contrast panel */}
        <div className={`text-center max-w-2xl space-y-2.5 px-6 py-4 rounded-2xl ${skin.card.panelSurfaceClass}`}>
          {isChosen && (
            <p className="text-xs uppercase tracking-[0.2em] text-amber-300 font-semibold">
              {skin.copy.alreadyChosenBanner}
            </p>
          )}
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#fcf6ee] leading-tight [text-wrap:balance]">
            {prompt.title}
          </h1>
          <p className="text-sm sm:text-base text-[#e3d7c9] leading-relaxed">
            {prompt.subtitle}
          </p>
        </div>

        {actionError && (
          <div
            role="alert"
            className="max-w-md rounded-xl border border-red-400/40 bg-red-950/70 px-4 py-3 text-sm text-red-100 text-center"
          >
            {actionError}
          </div>
        )}

        {/* THE CARD TABLE STAGE */}
        {isChosen ? (
          /* Dramatic Centerpiece Revelation + Smaller Unchosen Cards on Full Table */
          <div className="w-full flex flex-col items-center gap-8">
            <div className="relative flex flex-wrap items-center justify-center gap-3 sm:gap-5 w-full py-4">
              {Array.from({ length: round.cardCount }, (_, slotIdx) => {
                const isWinner = slotIdx === round.chosenSlot;
                if (!isWinner) {
                  const slotGift = round.revealedSlots?.find(
                    (item) => item.slot === slotIdx
                  );
                  return (
                    <motion.div
                      key={`unchosen-${slotIdx}`}
                      initial={{ opacity: 0.75, scale: 0.94 }}
                      animate={{ opacity: 0.9, scale: 0.9 }}
                      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                      className="flex flex-col items-center gap-2"
                    >
                      <TactileCard
                        skin={skin}
                        faceUp={revealFlipped && Boolean(slotGift)}
                        compact
                        dimmed
                        data={
                          slotGift
                            ? {
                                giftType: slotGift.giftType,
                                name: slotGift.name,
                                hint: slotGift.hint,
                                cashValueCents: slotGift.cashValueCents,
                                imageUrl: slotGift.imageUrl,
                              }
                            : null
                        }
                        slotLabel={`Carta ${slotIdx + 1}`}
                      />
                      <span className="rounded bg-black/75 border border-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#e0d4c7] tabular-nums">
                        Carta {slotIdx + 1} · Não escolhida
                      </span>
                    </motion.div>
                  );
                }

                return (
                  <motion.div
                    key={`winner-${slotIdx}`}
                    initial={{ scale: 0.9, y: 12 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={{
                      duration: reduced ? 0.25 : 0.7,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="z-20 flex flex-col items-center gap-2.5"
                  >
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#140e0b]/92 border border-amber-300/60 px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-amber-200 font-semibold shadow-[0_8px_22px_rgba(0,0,0,0.65)]">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>Carta escolhida · Carta {slotIdx + 1}</span>
                    </span>
                    <TactileCard
                      skin={skin}
                      faceUp={revealFlipped}
                      highlighted={true}
                      data={round.chosenGift}
                    />
                  </motion.div>
                );
              })}
            </div>

            {revealFlipped && round.chosenGift && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.15 }}
                className={`max-w-md w-full rounded-2xl p-5 text-center space-y-2 ${skin.card.panelSurfaceClass}`}
              >
                <p className="text-xs uppercase tracking-[0.16em] text-amber-300 font-semibold">
                  Carta {(round.chosenSlot ?? 0) + 1} · {skin.copy.revealTagline}
                </p>
                <p className="font-display text-2xl text-[#fcf6ee]">
                  {round.chosenGift.name}
                </p>
                {round.chosenGift.hint && (
                  <p className="text-sm text-[#d4c8ba]">{round.chosenGift.hint}</p>
                )}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowSpotlightOverlay(true)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${skin.card.accentButtonClass}`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Destacar meu presente</span>
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        ) : (
          /* Pre-Shuffle (Face Up) OR Shuffling OR Picking (Opaque Face Down) */
          <div
            ref={stageRef}
            className="relative w-full flex flex-wrap items-center justify-center gap-4 sm:gap-6 py-4"
          >
            {round.status === 'CREATED'
              ? round.gifts.map((gift, idx) => {
                  const anim = getChoreographyMotion(idx, round.gifts.length);
                  const faceUp = choreography === 'IDLE';

                  return (
                    <motion.div
                      key={`pre-${idx}`}
                      ref={(el) => {
                        cardRefs.current[idx] = el;
                      }}
                      animate={anim}
                      transition={{
                        duration:
                          choreography === 'SHUFFLE_IN_PILE'
                            ? skin.motion.shuffleStepMs / 1000
                            : choreography === 'GATHER_CENTER'
                              ? skin.motion.gatherMs / 1000
                              : 0.45,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{ zIndex: isShuffling ? round.gifts.length - idx : 1 }}
                    >
                      <TactileCard
                        skin={skin}
                        faceUp={faceUp}
                        data={{
                          giftType: gift.giftType,
                          name: gift.name,
                          hint: gift.hint,
                          cashValueCents: gift.cashValueCents,
                          imageUrl: gift.imageUrl,
                        }}
                      />
                    </motion.div>
                  );
                })
              : round.slots.map((slotIdx) => {
                  const isBeingChosen = choosingSlot === slotIdx;
                  return (
                    <motion.div
                      key={`slot-${slotIdx}`}
                      initial={
                        choreography === 'DEAL_OUT'
                          ? { scale: 0.94, opacity: 0.85 }
                          : false
                      }
                      animate={{
                        scale: isBeingChosen ? 1.05 : 1,
                        opacity: 1,
                        y: isBeingChosen ? -10 : 0,
                      }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <TactileCard
                        skin={skin}
                        faceUp={false}
                        slotLabel={`Carta ${slotIdx + 1}`}
                        selectable={
                          round.readyForChoice &&
                          choreography === 'IDLE' &&
                          choosingSlot === null
                        }
                        ariaLabel={`Escolher carta ${slotIdx + 1}`}
                        onClick={() => handleChooseSlot(slotIdx)}
                      />
                    </motion.div>
                  );
                })}
          </div>
        )}

        {/* Primary Action Controls */}
        {round.status === 'CREATED' && !isShuffling && (
          <div className="pt-2">
            <button
              type="button"
              onClick={handleStartShuffle}
              className={`rounded-2xl px-8 py-4 text-base sm:text-lg font-semibold tracking-wide transition-all cursor-pointer active:scale-[0.98] ${skin.card.accentButtonClass}`}
            >
              {skin.copy.shuffleButtonLabel}
            </button>
          </div>
        )}

        {isPendingEmailGate && (
          <div className="pt-2">
            <button
              type="button"
              onClick={handleRetrySeal}
              className={`rounded-xl px-6 py-3.5 text-sm font-semibold flex items-center gap-2 cursor-pointer ${skin.card.accentButtonClass}`}
            >
              <RefreshCw className="w-4 h-4" />
              <span>Tentar confirmar novamente</span>
            </button>
          </div>
        )}
      </main>

      {isChosen && showSpotlightOverlay && (
        <RevealCelebrationOverlay
          skin={skin}
          recipientName={round.recipientName}
          chosenSlot={round.chosenSlot ?? 0}
          chosenGift={round.chosenGift}
          revealFlipped={revealFlipped}
          reducedMotion={reduced}
          onMinimizeToTable={() => setShowSpotlightOverlay(false)}
        />
      )}
    </TableBackdrop>
  );
}
