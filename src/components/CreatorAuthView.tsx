import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { api, type CreatorUser, type TopbarNotice } from '../lib/api';
import { AVAILABLE_SKINS, getSkin } from '../skins/registry';
import type { SkinId } from '../shared/skinsMeta';
import { TableBackdrop } from './TableBackdrop';
import { TactileCard } from './TactileCard';

interface CreatorAuthViewProps {
  onAuthenticated: (
    sessionToken: string,
    creator: CreatorUser,
    emailMode: string,
    topbarNotice: TopbarNotice | null
  ) => void;
}

export function CreatorAuthView({ onAuthenticated }: CreatorAuthViewProps) {
  const [previewSkinId, setPreviewSkinId] = useState<SkinId>('natal');
  const [mode, setMode] = useState<'register' | 'login' | 'forgot'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);

  const skin = getSkin(previewSkinId);

  function switchMode(nextMode: 'register' | 'login' | 'forgot') {
    setMode(nextMode);
    setError(null);
    setForgotSuccess(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setForgotSuccess(null);

    if (mode === 'forgot') {
      if (!email.trim()) {
        setError('Informe o e-mail cadastrado para receber o link.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await api.forgotPassword(email.trim());
        setForgotSuccess(res.message);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Não foi possível enviar o link de redefinição.'
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'register' && name.trim().length < 2) {
      setError('Informe seu nome (mínimo 2 caracteres).');
      return;
    }

    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        const res = await api.register({ name: name.trim(), email, password });
        onAuthenticated(
          res.sessionToken,
          res.creator,
          res.emailMode,
          res.topbarNotice
        );
      } else {
        const res = await api.login({ email, password });
        onAuthenticated(
          res.sessionToken,
          res.creator,
          res.emailMode,
          res.topbarNotice
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Não foi possível concluir o acesso.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <TableBackdrop skin={skin}>
      <header className="w-full bg-[#0c0807]/85 backdrop-blur-md border-b border-white/12">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <span className="font-display text-xl font-semibold tracking-tight text-[#f7efe4] whitespace-nowrap shrink-0">
            Seu Presente
          </span>

          <div className="hidden sm:flex items-center gap-6 text-sm text-[#e2d6c8]">
            {AVAILABLE_SKINS.slice(0, 4).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setPreviewSkinId(s.id)}
                className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b cursor-pointer ${
                  previewSkinId === s.id
                    ? 'text-[#fcf6ee] border-amber-400 font-medium'
                    : 'border-transparent hover:text-white'
                }`}
              >
                {s.shortName}
              </button>
            ))}
          </div>

          <a
            href="#entrar"
            className="text-sm font-medium text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0"
          >
            Preparar mesa
          </a>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-8 md:py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Emotional Staging Copy + Physical Card Preview */}
        <section className="lg:col-span-7 space-y-7">
          <div className={`rounded-2xl p-6 sm:p-7 space-y-4 max-w-xl ${skin.card.panelSurfaceClass}`}>
            <p className="text-xs tracking-[0.16em] uppercase text-amber-300 font-medium">
              A brincadeira da mesa em família
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-[1.1] text-[#fcf6ee] [text-wrap:balance]">
              Coloque os presentes nas cartas, embaralhe e deixe o destino revelar.
            </h1>
            <p className="text-base sm:text-lg text-[#e5d9cc] leading-relaxed">
              Você monta a mesa com os presentes, envia um link único e recebe o gabarito secreto no seu e-mail assim que as cartas forem embaralhadas. O presenteado escolhe uma carta — e o que ele tirar, é dele.
            </p>
          </div>

          {/* All 8 Occasion Themes Preview Strip */}
          <div className="flex flex-wrap items-center gap-1.5 max-w-xl">
            {AVAILABLE_SKINS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setPreviewSkinId(s.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  previewSkinId === s.id
                    ? 'bg-[#1a120e]/95 text-amber-200 border border-amber-300/60 shadow-md'
                    : 'bg-[#100b09]/75 text-[#d4c8ba] border border-white/10 hover:text-white hover:border-white/25'
                }`}
              >
                {s.shortName}
              </button>
            ))}
          </div>

          {/* Tactile atmospheric card showcase */}
          <div className="flex flex-wrap items-center gap-5">
            <div className="-rotate-3 transition-transform duration-300 hover:rotate-0">
              <TactileCard skin={skin} faceUp={false} compact />
            </div>
            <div className="rotate-2 transition-transform duration-300 hover:rotate-0">
              <TactileCard
                skin={skin}
                faceUp={true}
                compact
                data={{
                  name: 'Presente surpresa',
                  hint: 'Uma escolha preparada com carinho por quem montou a mesa.',
                }}
              />
            </div>
          </div>

          <div className="inline-flex flex-wrap items-center gap-3 rounded-xl bg-[#100b09]/85 border border-white/10 px-4 py-2 text-xs text-[#e0d4c7] backdrop-blur-md">
            <span>2 a 6 presentes por mesa</span>
            <span aria-hidden="true">·</span>
            <span>8 cenários temáticos</span>
            <span aria-hidden="true">·</span>
            <span>Gabarito exclusivo no seu e-mail</span>
          </div>
        </section>

        {/* Simplified Registration, Login & Password Recovery Panel */}
        <section id="entrar" className="lg:col-span-5">
          <div className={`rounded-2xl p-6 sm:p-8 shadow-2xl ${skin.card.panelSurfaceClass}`}>
            {/* Mode Switcher */}
            {mode !== 'forgot' && (
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/45 border border-white/10 mb-6">
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                      : 'text-[#bfb2a4] hover:text-white border border-transparent'
                  }`}
                >
                  Criar conta
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'login'
                      ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                      : 'text-[#bfb2a4] hover:text-white border border-transparent'
                  }`}
                >
                  Já tenho conta
                </button>
              </div>
            )}

            <div className="space-y-1.5 mb-5">
              {mode === 'forgot' && (
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1.5 text-xs text-amber-300 hover:text-amber-200 mb-2 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar para entrar</span>
                </button>
              )}
              <h2 className="font-display text-2xl font-semibold text-[#fcf6ee]">
                {mode === 'register'
                  ? 'Começar nos bastidores'
                  : mode === 'login'
                    ? 'Entrar nos bastidores'
                    : 'Recuperar senha'}
              </h2>
              <p className="text-xs sm:text-sm text-[#cabfb2] leading-relaxed">
                {mode === 'register'
                  ? 'Cadastre seu nome, e-mail e uma senha para entrar na hora. Enviaremos seus dados e os gabaritos das rodadas para esse e-mail.'
                  : mode === 'login'
                    ? 'Informe o e-mail e a senha cadastrados para acessar suas mesas.'
                    : 'Digite o e-mail cadastrado. Se houver conta com ele, enviaremos um link único para criar uma nova senha.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-lg border border-red-400/40 bg-red-950/60 px-4 py-3 text-sm text-red-100"
              >
                {error}
              </div>
            )}

            {forgotSuccess && (
              <div
                role="status"
                className="mb-5 rounded-lg border border-emerald-400/40 bg-emerald-950/60 px-4 py-3 text-sm text-emerald-100 flex items-start gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                <span>{forgotSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="creator-name"
                    className="block text-xs font-medium text-[#e7ddd0] mb-1.5"
                  >
                    Seu nome
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#9e9184] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="creator-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Como você se chama?"
                      className="w-full rounded-xl bg-black/45 border border-white/15 pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-amber-400/80 transition-colors"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="creator-email"
                  className="block text-xs font-medium text-[#e7ddd0] mb-1.5"
                >
                  Seu e-mail
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#9e9184] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="creator-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@exemplo.com"
                    className="w-full rounded-xl bg-black/45 border border-white/15 pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-amber-400/80 transition-colors"
                  />
                </div>
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="creator-password"
                      className="block text-xs font-medium text-[#e7ddd0]"
                    >
                      Senha (mínimo 6 caracteres)
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="text-xs text-amber-300 hover:text-amber-200 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Esqueci minha senha
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#9e9184] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="creator-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      maxLength={128}
                      autoComplete={
                        mode === 'register' ? 'new-password' : 'current-password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full rounded-xl bg-black/45 border border-white/15 pl-10 pr-11 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-amber-400/80 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a89b8e] hover:text-white cursor-pointer p-1"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`w-full rounded-xl px-5 py-3.5 text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 ${skin.card.accentButtonClass}`}
              >
                <span>
                  {submitting
                    ? mode === 'register'
                      ? 'Validando e criando acesso...'
                      : mode === 'login'
                        ? 'Entrando...'
                        : 'Enviando link...'
                    : mode === 'register'
                      ? 'Criar conta e preparar mesa'
                      : mode === 'login'
                        ? 'Entrar nos bastidores'
                        : 'Enviar link de redefinição'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </section>
      </main>
    </TableBackdrop>
  );
}
