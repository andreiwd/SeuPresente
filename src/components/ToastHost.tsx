import { AlertTriangle, CheckCircle2, Sparkles, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'info' | 'warning';
  text: string;
}

interface ToastHostProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastHost({ toasts, onDismiss }: ToastHostProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-4 left-4 sm:left-auto sm:w-96 z-50 flex flex-col gap-2.5 pointer-events-none"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'warning'
            ? 'bg-[#2a1712]/95 border-amber-400/50 text-amber-100'
            : toast.tone === 'success'
              ? 'bg-[#11241a]/95 border-emerald-400/45 text-emerald-100'
              : 'bg-[#171210]/95 border-amber-300/35 text-[#f7efe4]';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-xl border px-4 py-3 shadow-[0_16px_40px_rgba(0,0,0,0.75)] backdrop-blur-md flex items-start gap-3 transition-all duration-200 ${toneClasses}`}
          >
            {toast.tone === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            ) : toast.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
            ) : (
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            )}
            <p className="flex-1 text-xs sm:text-sm leading-snug">{toast.text}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Fechar notificação"
              className="text-white/60 hover:text-white transition-colors shrink-0 cursor-pointer p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
