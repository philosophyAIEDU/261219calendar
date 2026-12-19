import { useEffect } from 'react';

export interface ToastItem {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  duration: number;
}

export function ToastHost({ toasts, onDismiss }: { toasts: ToastItem[]; onDismiss: (id: number) => void }) {
  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite" role="status">
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function Toast({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), toast.duration);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);
  return (
    <div className="pointer-events-auto flex min-h-11 items-center gap-3 rounded-[var(--radius-card)] bg-text px-4 py-2 text-bg shadow-[var(--shadow-card)]">
      <span>{toast.message}</span>
      {toast.onAction && (
        <button
          type="button"
          className="min-h-11 rounded px-2 font-semibold underline underline-offset-2"
          onClick={() => {
            toast.onAction?.();
            onDismiss(toast.id);
          }}
        >
          {toast.actionLabel ?? '실행 취소'}
        </button>
      )}
    </div>
  );
}
