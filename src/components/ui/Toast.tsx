import { CheckCircle, WarningCircle, X } from '@phosphor-icons/react';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] no-print"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-3 px-4 py-3 rounded-xl border transition-all duration-300 ease-editorial ${
            t.tone === 'error'
              ? 'bg-[#F8E5E3] border-[#D7A39E] text-[#6B2121]'
              : t.tone === 'success'
              ? 'bg-[#282A29] border-[#3E403E] text-[#FBF9F5]'
              : 'bg-[#FBF9F5] border-[#D4CEC0] text-[#282A29]'
          }`}
        >
          {t.tone === 'error' ? (
            <WarningCircle size={18} className="shrink-0 mt-0.5 text-[#9B2F2F]" weight="regular" />
          ) : (
            <CheckCircle
              size={18}
              className={`shrink-0 mt-0.5 ${t.tone === 'success' ? 'text-[#9DAA96]' : 'text-[#964933]'}`}
              weight="regular"
            />
          )}
          <p className="body-6 flex-1">{t.text}</p>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100 transition-opacity duration-300 p-0.5 rounded"
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
