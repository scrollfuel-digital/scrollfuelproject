import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";

const ToastContext = createContext(null);

let toastIdCounter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (type, message, duration = 4500) => {
      const id = ++toastIdCounter;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      if (duration > 0) {
        setTimeout(() => {
          dismiss(id);
        }, duration);
      }
      return id;
    },
    [dismiss]
  );

  const api = useMemo(
    () => ({
      success: (msg, duration) => push("success", msg, duration),
      error: (msg, duration) => push("error", msg, duration),
      info: (msg, duration) => push("info", msg, duration),
      warning: (msg, duration) => push("warning", msg, duration),
      dismiss,
    }),
    [push, dismiss]
  );

  const styleMap = {
    success: {
      border: "border-[#8bc53f]/40",
      bg: "bg-white dark:bg-[#111827]",
      icon: <CheckCircle2 className="w-5 h-5 text-[#8bc53f] shrink-0" />,
    },
    error: {
      border: "border-red-500/40",
      bg: "bg-white dark:bg-[#111827]",
      icon: <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />,
    },
    warning: {
      border: "border-[#ffc93b]/50",
      bg: "bg-white dark:bg-[#111827]",
      icon: <AlertTriangle className="w-5 h-5 text-[#ffc93b] shrink-0" />,
    },
    info: {
      border: "border-blue-500/40",
      bg: "bg-white dark:bg-[#111827]",
      icon: <Info className="w-5 h-5 text-blue-500 shrink-0" />,
    },
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="fixed top-5 right-5 z-[9999] flex flex-col gap-3 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
      >
        {toasts.map((t) => {
          const s = styleMap[t.type] || styleMap.info;
          return (
            <div
              key={t.id}
              role="alert"
              className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl border shadow-xl backdrop-blur-md transition-all ${s.border} ${s.bg} text-gray-900 dark:text-white`}
            >
              {s.icon}
              <p className="text-sm font-medium flex-1 leading-snug">{t.message}</p>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Close notification"
                className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
