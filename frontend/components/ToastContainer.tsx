"use client";
import React from "react";

export interface ToastItem {
  id: number;
  message: string;
  type: "success" | "error" | "info";
}

export default function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] sm:w-auto pointer-events-none">
      {toasts.map((t) => {
        const colors =
          t.type === "success"
            ? "bg-emerald-950/95 border-emerald-500/40 text-emerald-200"
            : t.type === "error"
            ? "bg-rose-950/95 border-rose-500/40 text-rose-200"
            : "bg-slate-900/95 border-blue-500/40 text-blue-200";
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-md text-xs font-medium transition-all ${colors}`}
          >
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="opacity-70 hover:opacity-100 cursor-pointer text-sm leading-none"
              aria-label="Kapat"
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
