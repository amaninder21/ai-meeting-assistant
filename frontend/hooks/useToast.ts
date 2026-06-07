/**
 * useToast.ts
 * -----------
 * A tiny toast notification system. Returns the current list of toasts plus
 * helpers to show/dismiss them. Each toast auto-dismisses after a few seconds.
 *
 * Usage:
 *   const { toasts, showToast, dismissToast } = useToast();
 *   showToast("Recording started", "success");
 */

import { useCallback, useRef, useState } from "react";
import type { ToastMessage, ToastType } from "@/types";

export function useToast() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const idRef = useRef(0);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = "info", durationMs = 3500) => {
      const id = ++idRef.current;
      setToasts((prev) => [...prev, { id, type, message }]);
      // Auto-dismiss.
      window.setTimeout(() => dismissToast(id), durationMs);
    },
    [dismissToast]
  );

  return { toasts, showToast, dismissToast };
}
