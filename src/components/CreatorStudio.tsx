import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  CopyPlus,
  Eye,
  Gift,
  LogOut,
  Mail,
  MessageCircle,
  Plus,
  RotateCw,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  api,
  type CreatorRoundRecord,
  type CreatorUser,
  type TopbarNotice,
} from '../lib/api';
import { prepareImageForUpload } from '../lib/imageUtils';
import {
  buildCashGiftName,
  formatBrlCurrency,
  parseBrlMaskInput,
  type GiftType,
} from '../shared/giftFormat';
import type { SkinId } from '../shared/skinsMeta';
import { AVAILABLE_SKINS, getSkin } from '../skins/registry';
import { CardBackVisual } from './CardBackVisual';
import {
  EditableTableCard,
  type EditableGiftDraft,
} from './EditableTableCard';
import { PixLogoMark } from './PixValueArt';
import { TableBackdrop } from './TableBackdrop';
import { ToastHost, type ToastMessage } from './ToastHost';

interface CreatorStudioProps {
  sessionToken: string;
  creator: CreatorUser;
  emailMode: string;
  topbarNotice: TopbarNotice | null;
  onDismissNotice: () => void;
  onLogout: () => void;
  onOpenPlayPath: (slug: string) => void;
}

function createEmptyGiftDraft(): EditableGiftDraft {
  return {
    localKey: crypto.randomUUID(),
    giftType: 'ITEM',
    name: '',
    hint: '',
    cashValueCents: null,
    cashMaskInput: '',
    uploadId: null,
    previewUrl: null,
    uploading: false,
    error: null,
  };
}

const STATUS_LABELS: Record<CreatorRoundRecord['status'], string> = {
  CREATED: 'Aguardando embaralhar',
  SHUFFLED: 'Embaralhada e selada',
  CHOSEN: 'Presente escolhido',
  EXPIRED: 'Prazo encerrado',
};

function GuidanceBalloon({ text }: { text: string }) {
  return (
    <div className="relative inline-flex items-start gap-2.5 rounded-2xl bg-[#140e0c]/90 border border-amber-300/30 px-4 py-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.65)] backdrop-blur-md max-w-2xl">
      <MessageCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
      <p className="text-xs sm:text-sm text-[#f6ede0] leading-snug">{text}</p>
    </div>
  );
}

export function CreatorStudio({
  sessionToken,
  creator,
  emailMode,
  topbarNotice,
  onDismissNotice,
  onLogout,
  onOpenPlayPath,
}: CreatorStudioProps) {
  const [activeTab, setActiveTab] = useState<'create' | 'rounds'>('create');
  const [rounds, setRounds] = useState<CreatorRoundRecord[]>([]);
  const [loadingRounds, setLoadingRounds] = useState(true);

  // Backstage Interactive Table State
  const [skinId, setSkinId] = useState<SkinId>('natal');
  const [title, setTitle] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [expiresInDays, setExpiresInDays] = useState<string>('14');
  const [showBackPreview, setShowBackPreview] = useState(false);
  const [gifts, setGifts] = useState<EditableGiftDraft[]>([
    createEmptyGiftDraft(),
    createEmptyGiftDraft(),
  ]);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [justPublished, setJustPublished] = useState<{
    slug: string;
    title: string;
    recipientName: string;
  } | null>(null);

  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [expandedRoundId, setExpandedRoundId] = useState<string | null>(null);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Conversational Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const skin = getSkin(skinId);

  function pushToast(text: string, tone: ToastMessage['tone'] = 'info') {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev.slice(-2), { id, tone, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }

  function dismissToast(id: string) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  async function refreshRounds() {
    setLoadingRounds(true);
    try {
      const data = await api.getCreatorRounds(sessionToken);
      setRounds(data.rounds);
    } catch {
      // handled gracefully
    } finally {
      setLoadingRounds(false);
    }
  }

  useEffect(() => {
    refreshRounds();
  }, [sessionToken]);

  function handleSelectSkin(nextSkin: SkinId) {
    if (nextSkin === skinId) return;
    setSkinId(nextSkin);
    const chosen = getSkin(nextSkin);
    pushToast(`Cenário alterado para ${chosen.name}.`, 'info');
  }

  async function handlePhotoUpload(localKey: string, idx: number, file: File) {
    const localPreview = URL.createObjectURL(file);
    let previousPreview: string | null = null;

    setGifts((prev) =>
      prev.map((g) => {
        if (g.localKey !== localKey) return g;
        previousPreview = g.previewUrl;
        return { ...g, previewUrl: localPreview, uploading: true, error: null };
      })
    );

    try {
      const preparedFile = await prepareImageForUpload(file);
      const uploaded = await api.uploadPhoto(sessionToken, preparedFile);

      // Warm browser cache before swapping out the instant blob preview
      await new Promise<void>((resolve) => {
        const probe = new Image();
        probe.onload = () => resolve();
        probe.onerror = () => resolve();
        probe.src = uploaded.imageUrl;
      });

      setGifts((prev) =>
        prev.map((g) =>
          g.localKey === localKey
            ? {
                ...g,
                uploadId: uploaded.uploadId,
                previewUrl: uploaded.imageUrl,
                uploading: false,
                error: null,
              }
            : g
        )
      );
      pushToast(`Foto adicionada na Carta ${idx + 1}.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao enviar imagem.';
      setGifts((prev) =>
        prev.map((g) =>
          g.localKey === localKey
            ? {
                ...g,
                previewUrl: previousPreview,
                uploading: false,
                error: msg,
              }
            : g
        )
      );
      pushToast(msg, 'warning');
    } finally {
      URL.revokeObjectURL(localPreview);
    }
  }

  function addGiftSlot() {
    if (gifts.length >= 6) return;
    const nextNumber = gifts.length + 1;
    setGifts((prev) => [...prev, createEmptyGiftDraft()]);
    setShowBackPreview(false);
    pushToast(
      `Carta ${nextNumber} colocada na mesa! Escreva o nome do presente nela.`,
      'info'
    );
  }

  function removeGiftSlot(localKey: string, idx: number) {
    if (gifts.length <= 2) {
      pushToast('A mesa precisa ter pelo menos 2 cartas para a escolha.', 'warning');
      return;
    }
    setGifts((prev) => prev.filter((g) => g.localKey !== localKey));
    pushToast(`Carta ${idx + 1} retirada da mesa.`, 'info');
  }

  function updateGiftField(
    localKey: string,
    field: 'name' | 'hint',
    value: string
  ) {
    setGifts((prev) =>
      prev.map((g) => (g.localKey === localKey ? { ...g, [field]: value } : g))
    );
  }

  function updateGiftType(localKey: string, idx: number, nextType: GiftType) {
    setGifts((prev) =>
      prev.map((g) =>
        g.localKey === localKey ? { ...g, giftType: nextType, error: null } : g
      )
    );
    pushToast(
      nextType === 'VALOR'
        ? `Carta ${idx + 1} mudada para valor em dinheiro via Pix.`
        : `Carta ${idx + 1} mudada para presente físico / item.`,
      'info'
    );
  }

  function updateGiftCashMask(localKey: string, rawValue: string) {
    const { cents, displayValue } = parseBrlMaskInput(rawValue);
    setGifts((prev) =>
      prev.map((g) =>
        g.localKey === localKey
          ? {
              ...g,
              cashValueCents: cents > 0 ? cents : null,
              cashMaskInput: displayValue,
              error: null,
            }
          : g
      )
    );
  }

  function clearGiftPhoto(localKey: string, idx: number) {
    setGifts((prev) =>
      prev.map((g) =>
        g.localKey === localKey
          ? { ...g, uploadId: null, previewUrl: null, error: null }
          : g
      )
    );
    pushToast(
      `Foto removida da Carta ${idx + 1}. A arte do sistema entrou no lugar.`,
      'info'
    );
  }

  async function handlePublishRound(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);

    if (title.trim().length < 2) {
      const msg = 'Dê um nome para a rodada antes de gerar o link.';
      setCreateError(msg);
      pushToast(msg, 'warning');
      return;
    }

    if (recipientName.trim().length < 1) {
      const msg = 'Informe o nome de quem vai receber os presentes.';
      setCreateError(msg);
      pushToast(msg, 'warning');
      return;
    }

    const incompleteCardIdx = gifts.findIndex((g) =>
      g.giftType === 'VALOR'
        ? !g.cashValueCents || g.cashValueCents <= 0
        : g.name.trim().length < 1
    );
    if (incompleteCardIdx !== -1) {
      const incomplete = gifts[incompleteCardIdx];
      const msg =
        incomplete.giftType === 'VALOR'
          ? `Preencha o valor em R$ na Carta ${incompleteCardIdx + 1}.`
          : `Preencha o nome do presente na Carta ${incompleteCardIdx + 1}.`;
      setCreateError(msg);
      pushToast(msg, 'warning');
      return;
    }

    if (gifts.some((g) => g.giftType === 'ITEM' && g.uploading)) {
      const msg = 'Aguarde o envio das fotos terminar.';
      setCreateError(msg);
      pushToast(msg, 'warning');
      return;
    }

    setCreating(true);
    try {
      const expDays = expiresInDays === 'none' ? null : Number(expiresInDays);
      const res = await api.createRound(sessionToken, {
        skinId,
        title: title.trim(),
        recipientName: recipientName.trim(),
        expiresInDays: expDays,
        retentionDays: 30,
        gifts: gifts.map((g) =>
          g.giftType === 'VALOR'
            ? {
                giftType: 'VALOR',
                name: buildCashGiftName(g.cashValueCents ?? 0),
                hint: g.hint.trim(),
                cashValueCents: g.cashValueCents,
                uploadId: null,
              }
            : {
                giftType: 'ITEM',
                name: g.name.trim(),
                hint: g.hint.trim(),
                cashValueCents: null,
                uploadId: g.uploadId,
              }
        ),
      });

      setJustPublished({
        slug: res.slug,
        title: title.trim(),
        recipientName: recipientName.trim(),
      });
      pushToast('Mesa lacrada! Agora é só copiar e enviar o link único.', 'success');
      await refreshRounds();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Não foi possível criar a rodada.';
      setCreateError(msg);
      pushToast(msg, 'warning');
    } finally {
      setCreating(false);
    }
  }

  function resetDraftForNewRound() {
    setJustPublished(null);
    setTitle('');
    setRecipientName('');
    setShowBackPreview(false);
    setGifts([createEmptyGiftDraft(), createEmptyGiftDraft()]);
    setCreateError(null);
    pushToast('Nova mesa aberta! Comece escolhendo o cenário e preenchendo as cartas.', 'info');
  }

  function buildShareUrl(slug: string) {
    return `${window.location.origin}/jogar/${slug}`;
  }

  async function copyRoundLink(slug: string) {
    const url = buildShareUrl(slug);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopiedSlug(slug);
    pushToast('Link copiado! Envie para quem vai escolher a carta.', 'success');
    setTimeout(() => setCopiedSlug((curr) => (curr === slug ? null : curr)), 2200);
  }

  async function handleDeleteRound(roundId: string) {
    await api.deleteRound(sessionToken, roundId);
    pushToast('Rodada excluída dos bastidores.', 'info');
    await refreshRounds();
  }

  function handleReuseRound(round: CreatorRoundRecord) {
    setSkinId(round.skinId);
    setTitle(round.title);
    setRecipientName('');
    setShowBackPreview(false);
    setJustPublished(null);
    setCreateError(null);
    setGifts(
      round.gifts.map((g) => {
        const giftType: GiftType = g.giftType === 'VALOR' ? 'VALOR' : 'ITEM';
        const cents = giftType === 'VALOR' ? (g.cashValueCents ?? null) : null;
        return {
          localKey: crypto.randomUUID(),
          giftType,
          name: giftType === 'VALOR' ? '' : g.name,
          hint: g.hint || '',
          cashValueCents: cents,
          cashMaskInput: cents && cents > 0 ? formatBrlCurrency(cents) : '',
          uploadId: giftType === 'ITEM' ? (g.uploadId ?? null) : null,
          previewUrl: giftType === 'ITEM' ? (g.imageUrl ?? null) : null,
          uploading: false,
          error: null,
        };
      })
    );
    setActiveTab('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    pushToast(
      `Mesa "${round.title}" copiada! Agora preencha apenas para quem é a nova surpresa.`,
      'success'
    );
  }

  async function handleDeleteAccount() {
    setDeletingAccount(true);
    try {
      await api.deleteAccount(sessionToken);
      onLogout();
    } finally {
      setDeletingAccount(false);
    }
  }

  const filledCount = gifts.filter((g) =>
    g.giftType === 'VALOR'
      ? Boolean(g.cashValueCents && g.cashValueCents > 0)
      : g.name.trim().length > 0
  ).length;
  const isReadyToGenerate =
    title.trim().length >= 2 &&
    recipientName.trim().length >= 1 &&
    filledCount === gifts.length &&
    !gifts.some((g) => g.giftType === 'ITEM' && g.uploading);

  return (
    <TableBackdrop skin={skin}>
      {/* Solid dark-frosted 3-zone top bar for crisp legibility */}
      <header className="w-full bg-[#0c0807]/88 backdrop-blur-md border-b border-white/12 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <span className="font-display text-xl font-semibold tracking-tight text-[#faf2e6] whitespace-nowrap shrink-0">
            Seu Presente
          </span>

          <nav className="flex items-center gap-6 text-sm">
            <button
              type="button"
              onClick={() => setActiveTab('create')}
              className={`whitespace-nowrap shrink-0 pb-0.5 border-b transition-colors cursor-pointer ${
                activeTab === 'create'
                  ? 'text-white border-amber-400 font-medium'
                  : 'text-[#d4c8ba] border-transparent hover:text-white'
              }`}
            >
              Preparar mesa
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('rounds');
                refreshRounds();
              }}
              className={`whitespace-nowrap shrink-0 pb-0.5 border-b transition-colors cursor-pointer ${
                activeTab === 'rounds'
                  ? 'text-white border-amber-400 font-medium'
                  : 'text-[#d4c8ba] border-transparent hover:text-white'
              }`}
            >
              Minhas rodadas ({rounds.length})
            </button>
          </nav>

          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-2 text-xs sm:text-sm text-[#e8ddd0] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair</span>
          </button>
        </div>
      </header>

      {/* Private area topbar notice */}
      {topbarNotice && (
        <div
          role="status"
          className={`w-full border-b px-6 py-3 backdrop-blur-md ${
            topbarNotice.status === 'WARNING'
              ? 'bg-[#2b170d]/92 border-amber-400/40 text-amber-100'
              : 'bg-[#0f261b]/92 border-emerald-400/35 text-emerald-100'
          }`}
        >
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 text-xs sm:text-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              {topbarNotice.status === 'WARNING' ? (
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              )}
              <span className="leading-snug">{topbarNotice.message}</span>
            </div>
            <button
              type="button"
              onClick={onDismissNotice}
              aria-label="Fechar aviso"
              className="p-1 text-white/75 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-6 py-8">
        {/* Quiet creator account bar with solid dark backing */}
        <div className="mb-8 inline-flex flex-wrap items-center gap-2 rounded-xl bg-[#110c0a]/85 border border-white/10 px-4 py-2 text-xs text-[#e5d9cc] backdrop-blur-md">
          <span>
            Bastidores de <strong className="text-white">{creator.name}</strong> ({creator.email})
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {emailMode === 'local-preview'
              ? 'Correio em modo local (gabarito e resultado disponíveis em Minhas rodadas)'
              : 'Envio real de e-mail ativo'}
          </span>
        </div>

        {activeTab === 'create' ? (
          justPublished ? (
            /* Published Link Ready State */
            <div className="max-w-2xl mx-auto my-6">
              <div className={`rounded-2xl p-8 text-center space-y-6 ${skin.card.panelSurfaceClass}`}>
                <div className="space-y-2">
                  <p className="text-xs uppercase tracking-[0.16em] text-amber-300 font-medium">
                    Mesa pronta e lacrada para publicação
                  </p>
                  <h1 className="font-display text-3xl font-semibold text-[#fcf6ee] [text-wrap:balance]">
                    {justPublished.title}
                  </h1>
                  <p className="text-sm text-[#e0d4c7]">
                    Envie este link único para{' '}
                    <strong className="text-white">{justPublished.recipientName}</strong>.
                    As cartas não podem mais ser alteradas nesta rodada.
                  </p>
                </div>

                <div className="rounded-xl bg-black/65 border border-white/15 p-4 flex flex-col sm:flex-row items-center gap-3">
                  <code className="flex-1 text-xs font-mono text-amber-200 break-all text-left">
                    {buildShareUrl(justPublished.slug)}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyRoundLink(justPublished.slug)}
                    className={`px-4 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-all ${skin.card.accentButtonClass}`}
                  >
                    {copiedSlug === justPublished.slug ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Link copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copiar link</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => onOpenPlayPath(justPublished.slug)}
                    className={`px-5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors ${skin.card.secondaryButtonClass}`}
                  >
                    <Eye className="w-4 h-4" />
                    <span>Abrir cena do presenteado</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('rounds');
                      refreshRounds();
                    }}
                    className="px-4 py-2.5 text-sm text-[#e5d9cc] hover:text-white transition-colors cursor-pointer"
                  >
                    Acompanhar nos bastidores
                  </button>
                  <button
                    type="button"
                    onClick={resetDraftForNewRound}
                    className="px-4 py-2.5 text-sm text-amber-300 hover:text-amber-200 transition-colors cursor-pointer"
                  >
                    Preparar outra mesa
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Intuitive Direct-on-Table Interactive Card Composer */
            <form onSubmit={handlePublishRound} className="space-y-10">
              {/* STEP 1: Occasion & Round Identity */}
              <section className={`rounded-2xl p-6 sm:p-7 space-y-6 ${skin.card.panelSurfaceClass}`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#fcf6ee]">
                      Qual é a ocasião?
                    </h1>
                    <p className="text-sm text-[#e0d4c7]">
                      Escolha o clima da cena e dê um nome para esta surpresa.
                    </p>
                  </div>
                  <GuidanceBalloon text="Passo 1 · Ao trocar a ocasião, toda a mesa, as cartas e os sons mudam na hora." />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {AVAILABLE_SKINS.map((option) => {
                    const selected = option.id === skinId;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => handleSelectSkin(option.id)}
                        className={`group relative text-left rounded-2xl overflow-hidden border transition-all cursor-pointer p-4 sm:p-5 flex items-center gap-4 ${
                          selected
                            ? 'border-amber-400 bg-black/70 shadow-[0_12px_36px_rgba(0,0,0,0.75)]'
                            : 'border-white/15 bg-black/45 hover:border-white/35'
                        }`}
                      >
                        <div className="w-16 h-22 rounded-lg overflow-hidden shrink-0 border border-white/15 shadow-md">
                          <CardBackVisual skin={option} />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="font-display text-xl font-semibold text-[#fcf6ee]">
                            {option.copy.creatorOccasionTitle}
                          </div>
                          <p className="text-xs sm:text-sm text-[#d4c8ba] leading-relaxed">
                            {option.copy.creatorOccasionDescription}
                          </p>
                          <div className="pt-1 text-xs font-medium text-amber-300">
                            {selected ? 'Cenário ativo na mesa' : 'Selecionar esta cena'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                  <div>
                    <label
                      htmlFor="round-title"
                      className="block text-xs font-medium text-[#efe5d8] mb-1.5"
                    >
                      Nome da rodada *
                    </label>
                    <input
                      id="round-title"
                      type="text"
                      required
                      maxLength={80}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Ex: Presente do Davi — Natal"
                      className="w-full rounded-xl bg-black/55 border border-white/18 px-3.5 py-2.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="recipient-name"
                      className="block text-xs font-medium text-[#efe5d8] mb-1.5"
                    >
                      Para quem é esta surpresa *
                    </label>
                    <input
                      id="recipient-name"
                      type="text"
                      required
                      maxLength={60}
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="Ex: Davi"
                      className="w-full rounded-xl bg-black/55 border border-white/18 px-3.5 py-2.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              </section>

              {/* STEP 2: Side-by-Side Live Editable Cards on the Physical Table */}
              <section className="space-y-6">
                <div className={`rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 ${skin.card.panelSurfaceClass}`}>
                  <div className="space-y-1.5">
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#fcf6ee]">
                      {skin.copy.recipientGreeting(recipientName.trim() || 'quem você ama')}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#e0d4c7]">
                      Passo 2 · Preencha direto nas cartas abaixo! Elas já mostram exatamente como aparecerão para {recipientName.trim() || 'o presenteado'}.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowBackPreview((v) => !v)}
                      className={`px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors ${skin.card.secondaryButtonClass}`}
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>{showBackPreview ? 'Voltar e editar frente' : 'Espiar verso das cartas'}</span>
                    </button>
                  </div>
                </div>

                {/* Live Side-by-Side Cards Workbench */}
                <div className="flex flex-wrap items-stretch justify-center gap-6 py-2">
                  {gifts.map((gift, index) => (
                    <EditableTableCard
                      key={gift.localKey}
                      skin={skin}
                      index={index}
                      canRemove={gifts.length > 2}
                      showBackPreview={showBackPreview}
                      gift={gift}
                      onChangeGiftType={(nextType) =>
                        updateGiftType(gift.localKey, index, nextType)
                      }
                      onChangeCashMask={(rawValue) =>
                        updateGiftCashMask(gift.localKey, rawValue)
                      }
                      onChangeField={(field, value) =>
                        updateGiftField(gift.localKey, field, value)
                      }
                      onUploadFile={(file) =>
                        handlePhotoUpload(gift.localKey, index, file)
                      }
                      onClearPhoto={() => clearGiftPhoto(gift.localKey, index)}
                      onRemoveCard={() => removeGiftSlot(gift.localKey, index)}
                    />
                  ))}

                  {/* Outlined [+] Card Slot (up to 6 cards) */}
                  {gifts.length < 6 && !showBackPreview && (
                    <button
                      type="button"
                      onClick={addGiftSlot}
                      aria-label="Adicionar nova carta de presente"
                      className="group w-64 sm:w-[272px] aspect-[3/4] rounded-xl border-2 border-dashed border-amber-300/45 hover:border-amber-300 bg-[#120d0b]/75 hover:bg-[#1a120f]/90 backdrop-blur-sm flex flex-col items-center justify-center gap-3 p-6 text-center transition-all cursor-pointer shadow-[0_12px_30px_rgba(0,0,0,0.55)]"
                    >
                      <span className="w-14 h-14 rounded-full border border-amber-300/60 bg-amber-400/15 group-hover:bg-amber-400/25 group-hover:scale-105 flex items-center justify-center transition-all">
                        <Plus className="w-7 h-7 text-amber-200" />
                      </span>
                      <div className="space-y-1">
                        <span className="block font-display text-lg font-medium text-[#fcf6ee]">
                          Adicionar carta
                        </span>
                        <span className="block text-xs text-[#d6cabe]">
                          {gifts.length} de 6 opções na mesa
                        </span>
                      </div>
                    </button>
                  )}
                </div>
              </section>

              {/* STEP 3: Final Seal Warning & Generate Link */}
              <section className={`rounded-2xl p-6 sm:p-7 space-y-5 ${skin.card.panelSurfaceClass}`}>
                <div className="flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-[#e5d9cc]">
                  <GuidanceBalloon
                    text={
                      isReadyToGenerate
                        ? `Tudo pronto com ${gifts.length} cartas na mesa! Gere o link único abaixo e envie para ${recipientName.trim()}.`
                        : `Falta pouco: preencha o nome da rodada, quem recebe e o presente ou valor em cada carta (${filledCount}/${gifts.length}). Descrição é opcional.`
                    }
                  />

                  <div className="flex items-center gap-3">
                    <label htmlFor="expires-select" className="text-xs text-[#d6cabe]">
                      Validade do link:
                    </label>
                    <select
                      id="expires-select"
                      value={expiresInDays}
                      onChange={(e) => setExpiresInDays(e.target.value)}
                      className="rounded-lg bg-black/65 border border-white/15 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                    >
                      <option value="7">7 dias</option>
                      <option value="14">14 dias</option>
                      <option value="30">30 dias</option>
                      <option value="none">Sem prazo limite (retenção 30 dias)</option>
                    </select>
                  </div>
                </div>

                {/* Mandatory Gabarito Email Warning */}
                <div className="rounded-xl border border-amber-400/40 bg-[#24160d]/85 p-4 flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm text-[#faefe0] leading-relaxed">
                    Para não estragar a brincadeira, garanta que o presenteado não tenha acesso ao seu e-mail de cadastro ({creator.email}). É para ele que enviaremos o gabarito da rodada.
                  </p>
                </div>

                {createError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-400/45 bg-red-950/75 px-4 py-3 text-sm text-red-100"
                  >
                    {createError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={creating}
                  className={`w-full rounded-xl px-6 py-4 text-sm sm:text-base font-semibold transition-all cursor-pointer disabled:opacity-60 ${skin.card.accentButtonClass}`}
                >
                  {creating
                    ? 'Preparando e lacrando link único...'
                    : 'Gerar link único da mesa'}
                </button>
              </section>
            </form>
          )
        ) : (
          /* Creator Rounds Backstage View */
          <section className="space-y-6">
            <div className={`rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 ${skin.card.panelSurfaceClass}`}>
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#fcf6ee]">
                  Suas mesas criadas
                </h1>
                <p className="text-sm text-[#e0d4c7] mt-1">
                  Acompanhe se a mesa já foi aberta, embaralhada ou escolhida, e consulte seus gabaritos e resultados.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('create')}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${skin.card.accentButtonClass}`}
              >
                Preparar nova mesa
              </button>
            </div>

            {loadingRounds ? (
              <div className={`rounded-2xl p-12 text-center text-sm text-[#e0d4c7] ${skin.card.panelSurfaceClass}`}>
                Carregando mesas...
              </div>
            ) : rounds.length === 0 ? (
              <div className={`rounded-2xl p-10 text-center space-y-4 ${skin.card.panelSurfaceClass}`}>
                <p className="font-display text-xl text-[#fcf6ee]">
                  Você ainda não preparou nenhuma mesa.
                </p>
                <p className="text-sm text-[#d4c8ba]">
                  Escolha uma ocasião, preencha as cartas direto na mesa e gere seu primeiro link único.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {rounds.map((round) => {
                  const roundSkin = getSkin(round.skinId);
                  const chosenGift = round.gifts.find(
                    (g) => g.id === round.chosenGiftId
                  );
                  const sealedSorted = [...round.gifts]
                    .filter((g) => g.sealedSlot !== null)
                    .sort((a, b) => (a.sealedSlot ?? 0) - (b.sealedSlot ?? 0));
                  const isExpanded = expandedRoundId === round.id;

                  return (
                    <article
                      key={round.id}
                      className={`rounded-2xl p-5 sm:p-6 space-y-4 ${roundSkin.card.panelSurfaceClass}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300">
                            <span>{roundSkin.shortName}</span>
                            <span aria-hidden="true">·</span>
                            <span>Para {round.recipientName}</span>
                            <span aria-hidden="true">·</span>
                            <span>{STATUS_LABELS[round.status]}</span>
                            {round.openedAt && round.status === 'CREATED' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>Link já aberto</span>
                              </>
                            )}
                          </div>
                          <h2 className="font-display text-2xl font-semibold text-[#fcf6ee]">
                            {round.title}
                          </h2>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => copyRoundLink(round.slug)}
                            className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer ${roundSkin.card.secondaryButtonClass}`}
                          >
                            {copiedSlug === round.slug ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-300" />
                                <span>Copiado</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copiar link</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleReuseRound(round)}
                            className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer ${roundSkin.card.secondaryButtonClass}`}
                          >
                            <CopyPlus className="w-3.5 h-3.5" />
                            <span>Reutilizar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenPlayPath(round.slug)}
                            className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer ${roundSkin.card.secondaryButtonClass}`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ver cena</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedRoundId(isExpanded ? null : round.id)
                            }
                            className="px-3 py-2 text-xs text-amber-300 hover:text-amber-200 cursor-pointer"
                          >
                            {isExpanded ? 'Ocultar detalhes' : 'Gabarito e e-mails'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteRound(round.id)}
                            aria-label={`Excluir rodada ${round.title}`}
                            className="p-2 text-[#d4c8ba] hover:text-red-300 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {round.status === 'CHOSEN' && chosenGift && (
                        <div className="rounded-xl bg-black/55 border border-amber-400/35 p-4 flex flex-wrap items-center gap-4">
                          {chosenGift.giftType === 'VALOR' ? (
                            <div className="w-16 h-12 rounded-md bg-[#0a2a25] border border-[#32BCAD]/40 flex items-center justify-center shrink-0">
                              <PixLogoMark className="w-6 h-6" />
                            </div>
                          ) : chosenGift.imageUrl ? (
                            <img
                              src={chosenGift.imageUrl}
                              alt={chosenGift.name}
                              referrerPolicy="no-referrer"
                              className="w-16 h-12 rounded-md object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-16 h-12 rounded-md bg-black/50 border border-amber-300/25 flex items-center justify-center shrink-0">
                              <Gift className="w-5 h-5 text-amber-300" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-amber-300 font-medium">
                              Resultado definitivo · Carta {(round.chosenSlot ?? 0) + 1}
                            </p>
                            <p className="text-sm sm:text-base text-[#fcf6ee] font-medium">
                              {round.recipientName} escolheu{' '}
                              <strong>{chosenGift.name}</strong> na rodada {round.title}.
                            </p>
                          </div>
                        </div>
                      )}

                      {isExpanded && (
                        <div className="pt-3 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-5">
                          <div className="space-y-2.5">
                            <h3 className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                              Mapa da mesa (Gabarito)
                            </h3>
                            {sealedSorted.length > 0 ? (
                              <ul className="space-y-2 text-sm">
                                {sealedSorted.map((g) => (
                                  <li
                                    key={g.id}
                                    className="flex items-center justify-between gap-3 rounded-lg bg-black/45 px-3 py-2 border border-white/10"
                                  >
                                    <span className="font-mono text-xs text-amber-300 tabular-nums">
                                      Carta {(g.sealedSlot ?? 0) + 1}
                                    </span>
                                    <span className="flex-1 text-[#f4ebe0] truncate">
                                      {g.name}
                                    </span>
                                    {round.chosenGiftId === g.id && (
                                      <span className="text-[11px] text-emerald-300 font-medium">
                                        Escolhida
                                      </span>
                                    )}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-xs text-[#d4c8ba]">
                                O gabarito será gerado e enviado ao seu e-mail assim que {round.recipientName} embaralhar as cartas.
                              </p>
                            )}
                          </div>

                          <div className="space-y-2.5">
                            <h3 className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                              E-mails desta rodada
                            </h3>
                            {round.emails.length > 0 ? (
                              <div className="space-y-2.5">
                                {round.emails.map((em) => (
                                  <div
                                    key={em.id}
                                    className="rounded-lg bg-black/45 border border-white/10 p-3 space-y-1.5"
                                  >
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                      <span className="font-medium text-[#f5eadc] flex items-center gap-1.5">
                                        <Mail className="w-3.5 h-3.5 text-amber-300" />
                                        {em.emailType === 'GABARITO'
                                          ? 'E-mail de Gabarito'
                                          : 'E-mail de Resultado'}
                                      </span>
                                      <span className="text-[11px] text-[#cbbeb0]">
                                        {em.deliveryStatus === 'LOCAL_PREVIEW'
                                          ? 'Prévia local'
                                          : 'Enviado'}
                                      </span>
                                    </div>
                                    <p className="text-xs font-medium text-amber-200/90">
                                      {em.subject}
                                    </p>
                                    <pre className="text-[11px] text-[#ded2c5] whitespace-pre-wrap font-sans leading-relaxed">
                                      {em.textBody}
                                    </pre>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs text-[#d4c8ba]">
                                Nenhum e-mail disparado ainda para esta rodada.
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            {/* Data Privacy & Retention Controls */}
            <div className={`rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#d4c8ba] ${skin.card.panelSurfaceClass}`}>
              <p>
                Fotos e dados das rodadas são removidos automaticamente após 30 dias da criação, ou imediatamente se você excluir.
              </p>
              {!confirmDeleteAccount ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAccount(true)}
                  className="text-red-300 hover:text-red-200 underline underline-offset-4 cursor-pointer"
                >
                  Excluir minha conta e todas as fotos
                </button>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="text-red-200">Tem certeza? Isso apaga todas as mesas:</span>
                  <button
                    type="button"
                    disabled={deletingAccount}
                    onClick={handleDeleteAccount}
                    className="px-3 py-1.5 rounded bg-red-600 text-white font-medium hover:bg-red-500 cursor-pointer"
                  >
                    {deletingAccount ? 'Apagando...' : 'Sim, apagar tudo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteAccount(false)}
                    className="text-[#e5d9cc] hover:text-white cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </TableBackdrop>
  );
}
