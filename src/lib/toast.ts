// Popup messages. A tiny store outside React, so a message survives moving to another page.
export type Toast = { id: number; tone: "success" | "error"; text: string };

let toasts: Toast[] = [];
let next = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const snapshot = () => toasts;
const none: Toast[] = [];
export const serverSnapshot = () => none;

export function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

// Good news goes away by itself after a while. An error stays until it is closed.
export function notify(text: string, tone: Toast["tone"] = "success") {
  if (typeof window === "undefined") return;
  const id = (next += 1);
  // The same message again replaces the old one, so repeated presses do not stack up.
  toasts = [...toasts.filter((t) => t.text !== text), { id, tone, text }].slice(-4);
  emit();
  if (tone === "success") window.setTimeout(() => dismiss(id), 8000);
}
