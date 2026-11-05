import { useEffect, useRef } from "react";

export function useOverlayHistory(open: boolean, onClose: () => void): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    let pushed = false;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      const current = window.history.state as object | null;
      window.history.pushState({ ...(current ?? {}), vkidonOverlay: "open" }, "");
      pushed = true;
    }, 0);
    const onPop = () => {
      pushed = false;
      onCloseRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener("popstate", onPop);
      if (pushed) {
        pushed = false;
        window.history.back();
      }
    };
  }, [open]);
}
