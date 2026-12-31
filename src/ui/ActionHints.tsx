import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

// Keep hints out of scrolling lists and let the button's accessible name
// describe its current state (e.g. Favourite vs Unfavourite).
export function ActionHints() {
  const [hint, setHint] = useState<{ label: string; x: number; y: number; below: boolean } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal, capture: true };
    let timer: number | undefined;
    let current: Element | null = null;
    function clear() {
      if (!current) return;
      current = null;
      window.clearTimeout(timer);
      setHint(null);
    }
    function enter(event: PointerEvent | FocusEvent) {
      const keyboard = event.type === "focusin";
      const target = event.target instanceof Element && event.target.closest("button[data-hint]");
      if (!target || (!keyboard && (event as PointerEvent).pointerType !== "mouse")) return;
      if (keyboard && !target.matches(":focus-visible")) return;
      if (target === current && !keyboard) return;
      clear();
      current = target;
      function show() {
        if (!target || !target.isConnected) return;
        const label = target.getAttribute("data-hint") || target.getAttribute("aria-label");
        if (!label) return;
        const rect = target.getBoundingClientRect();
        const below = rect.top < 58;
        const inset = Math.min(125, innerWidth / 2);
        setHint({ label, below, y: below ? rect.bottom + 6 : rect.top - 6,
          x: Math.min(innerWidth - inset, Math.max(inset, rect.left + rect.width / 2)) });
      }
      if (keyboard) show();
      else timer = window.setTimeout(show, 400);
    }
    document.addEventListener("pointerover", enter, options);
    document.addEventListener("focusin", enter, options);
    document.addEventListener("pointerout", e => {
      if (!(e.relatedTarget instanceof Node && current?.contains(e.relatedTarget))) clear();
    }, options);
    for (const name of ["focusout", "pointerdown", "keydown", "scroll", "resize", "blur"])
      window.addEventListener(name, clear, options);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, []);
  return hint && createPortal(
    <div role="tooltip" className="macro-hint" style={{
      top: hint.y, left: hint.x, transform: hint.below ? "translateX(-50%)" : "translate(-50%, -100%)",
    }}>{hint.label}</div>, document.body,
  );
}
