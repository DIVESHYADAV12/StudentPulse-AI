import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ message, type = 'success', duration = 4500, action }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type, action }]);

      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
      return id;
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toasts.map((t) => {
          const styles =
            t.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : t.type === 'info'
              ? 'bg-sky-50 border-sky-200 text-sky-900'
              : 'bg-forest-50 border-forest-200 text-forest-950';

          const Icon =
            t.type === 'error'
              ? AlertCircle
              : t.type === 'info'
              ? Info
              : CheckCircle2;

          return (
            <div
              key={t.id}
              role="status"
              className={`pointer-events-auto rounded-control border p-3.5 shadow-premium flex items-center justify-between gap-3 transition-all duration-150 ${styles}`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <Icon className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold leading-snug">{t.message}</span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {t.action && (
                  <button
                    type="button"
                    onClick={() => {
                      t.action.onClick?.();
                      dismissToast(t.id);
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white/90 hover:bg-white border border-current/20 transition-colors duration-150"
                  >
                    {t.action.label}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  aria-label="Dismiss notification"
                  className="p-1 rounded-lg opacity-60 hover:opacity-100 transition-opacity"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
};
