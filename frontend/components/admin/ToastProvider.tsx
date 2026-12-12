"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { CircleCheck, X } from "lucide-react";

type ToastItem = {
  id: number;
  text: string;
};

const ToastContext = createContext<((text: string) => void) | null>(null);

let sequence = 0;

/* =========================================================
   Avisos flotantes del panel administrativo
   ========================================================= */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((toast) => toast.id !== id));
  }, []);

  const toast = useCallback(
    (text: string) => {
      const id = ++sequence;
      setToasts((list) => [...list, { id, text }]);
      window.setTimeout(() => dismiss(id), 3400);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}

      <div
        className="pointer-events-none fixed bottom-5 right-5 z-[70] grid w-[min(92vw,340px)] gap-2"
        aria-live="polite"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            className="pointer-events-auto flex items-start gap-2.5 rounded-xl border border-brand-border bg-surface px-3.5 py-3 text-xs font-semibold text-primary shadow-xl"
          >
            <CircleCheck size={17} className="mt-0.5 shrink-0 text-emerald-600" />
            <span className="flex-1 leading-relaxed">{item.text}</span>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Cerrar aviso"
              className="grid h-5 w-5 shrink-0 place-items-center rounded text-brand-gray transition hover:bg-brand-light hover:text-primary"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): (text: string) => void {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast debe usarse dentro de <ToastProvider>");
  }
  return context;
}
