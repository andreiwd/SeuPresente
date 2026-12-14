import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import { api, type CreatorUser, type TopbarNotice } from '../lib/api';
import { getSkin } from '../skins/registry';
import { TableBackdrop } from './TableBackdrop';

interface ResetPasswordViewProps {
  token: string;
  onResetSuccess: (
    sessionToken: string,
    creator: CreatorUser,
    emailMode: string,
    topbarNotice: TopbarNotice | null
  ) => void;
  onBackToLogin: () => void;
}

export function ResetPasswordView({
  token,
  onResetSuccess,
  onBackToLogin,
}: ResetPasswordViewProps) {
  const skin = getSkin('natal');
  const [checking, setChecking] = useState(true);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [emailMasked, setEmailMasked] = useState<string>('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setChecking(true);
    setTokenError(null);
    api
      .validateResetToken(token)
      .then((res) => {
        if (!active) return;
        setEmailMasked(res.emailMasked);
      })
      .catch((err) => {
        if (!active) return;
        setTokenError(
          err instanceof Error
            ? err.message
            : 'Este link de redefinição não é mais válido.'
        );
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    if (newPassword.length < 6) {
      setSubmitError('A nova senha deve ter no mínimo 6 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setSubmitError('As duas senhas digitadas não conferem.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.resetPassword({ token, newPassword });
      onResetSuccess(
        res.sessionToken,
        res.creator,
        res.emailMode,
        res.topbarNotice
      );
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Não foi possível redefinir a senha.'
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
          <button
            type="button"
            onClick={onBackToLogin}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para entrar</span>
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-lg mx-auto px-6 py-12 flex items-center justify-center">
        <div className={`w-full rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5 ${skin.card.panelSurfaceClass}`}>
          {checking ? (
            <div className="py-8 text-center space-y-2">
              <p className="font-display text-xl text-[#fcf6ee]">
                Validando link de segurança...
              </p>
              <p className="text-sm text-[#d4c8ba]">
                Só um instante enquanto conferimos sua solicitação.
              </p>
            </div>
          ) : tokenError ? (
            <div className="space-y-5 text-center">
              <div className="w-12 h-12 rounded-full bg-red-950/70 border border-red-400/40 flex items-center justify-center mx-auto">
                <KeyRound className="w-5 h-5 text-red-300" />
              </div>
              <div className="space-y-2">
                <h1 className="font-display text-2xl font-semibold text-[#fcf6ee]">
                  Link expirado ou inválido
                </h1>
                <p className="text-sm text-[#e0d4c7] leading-relaxed">
                  {tokenError}
                </p>
              </div>
              <button
                type="button"
                onClick={onBackToLogin}
                className={`w-full rounded-xl px-5 py-3 text-sm font-semibold cursor-pointer ${skin.card.accentButtonClass}`}
              >
                Solicitar novo link de redefinição
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-amber-300 font-medium">
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Redefinição de senha</span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#fcf6ee]">
                  Crie sua nova senha
                </h1>
                <p className="text-xs sm:text-sm text-[#cabfb2] leading-relaxed">
                  Conta confirmada para <strong className="text-white">{emailMasked}</strong>. Depois de salvar, você já entra direto nos bastidores.
                </p>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-400/40 bg-red-950/60 px-4 py-3 text-sm text-red-100"
                >
                  {submitError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="reset-new-password"
                    className="block text-xs font-medium text-[#e7ddd0] mb-1.5"
                  >
                    Nova senha (mínimo 6 caracteres)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#9e9184] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reset-new-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      maxLength={128}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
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

                <div>
                  <label
                    htmlFor="reset-confirm-password"
                    className="block text-xs font-medium text-[#e7ddd0] mb-1.5"
                  >
                    Confirme a nova senha
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#9e9184] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reset-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      maxLength={128}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full rounded-xl bg-black/45 border border-white/15 pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-amber-400/80 transition-colors"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className={`w-full rounded-xl px-5 py-3.5 text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 ${skin.card.accentButtonClass}`}
                >
                  <span>{submitting ? 'Salvando nova senha...' : 'Salvar nova senha e entrar'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </TableBackdrop>
  );
}
