"use client";

import { useSyncExternalStore } from "react";
import { dismiss, serverSnapshot, snapshot, subscribe } from "@/lib/toast";

// The popup messages, on top of everything, wherever the page is scrolled to.
export default function Toaster() {
  const toasts = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return (
    <div className="pointer-events-none fixed inset-x-3 top-3 z-[60] flex flex-col items-end gap-2 sm:left-auto sm:w-96 print:hidden">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.tone === "error" ? "alert" : "status"}
          className={`pointer-events-auto flex w-full items-start gap-3 rounded-sm border border-line border-l-4 bg-white py-3 pr-2 pl-4 text-sm text-foreground shadow-[0_8px_28px_rgba(0,0,0,0.18)] ${t.tone === "error" ? "border-l-[#B42318]" : "border-l-[#16A34A]"}`}
        >
          <span aria-hidden className={`mt-0.5 flex size-5 shrink-0 items-center justify-center text-xs font-bold text-white ${t.tone === "error" ? "bg-[#B42318]" : "bg-[#166534]"}`}>
            {t.tone === "error" ? "!" : "✓"}
          </span>
          <p className="min-w-0 flex-1 leading-relaxed">{t.text}</p>
          <button type="button" aria-label="Close message" onClick={() => dismiss(t.id)} className="flex size-8 shrink-0 cursor-pointer items-center justify-center text-xl leading-none text-muted hover:text-foreground">
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
