import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Badge } from "./index";
import { inMacroOrder } from "../macroLegend";
import { translator } from "../i18n";

type Hint = { index: number; x: number; y: number; below: boolean; touch: boolean };

function position(el: HTMLElement, index: number, touch = false): Hint {
  const rect = el.getBoundingClientRect();
  const below = rect.top < 72;
  const inset = Math.min(130, window.innerWidth / 2);
  return {
    index, below, touch,
    x: Math.max(inset, Math.min(window.innerWidth - inset, rect.left + rect.width / 2)),
    y: below ? rect.bottom + 8 : rect.top - 8,
  };
}

export function MacroBadges({ total, pt }: { total: number[]; pt: boolean }) {
  const t = translator(pt);
  const names = [t("Proteínas"), t("Carboidratos"), t("Gorduras")];
  const grams = names.map((_, i) => Math.round(total[i + 1]).toLocaleString(pt ? "pt-BR" : "en-US"));
  const descriptions = names.map((name, i) => name + " · " + grams[i] + " g");
  const [hint, show] = useState<Hint | null>(null);
  const row = useRef<HTMLElement>(null);
  const pending = useRef<number | undefined>(undefined);
  const cancelHover = useCallback(function cancelHover() {
    window.clearTimeout(pending.current);
    pending.current = undefined;
    window.removeEventListener("scroll", cancelHover, true);
    window.removeEventListener("keydown", cancelHover, true);
  }, []);
  // Only the badge under the mouse needs to listen during the delay.
  function hover(el: HTMLElement, index: number) {
    cancelHover();
    window.addEventListener("scroll", cancelHover, true);
    window.addEventListener("keydown", cancelHover, true);
    pending.current = window.setTimeout(() => {
      cancelHover();
      if (el.matches(":hover")) show(position(el, index));
    }, 400);
  }
  useEffect(() => cancelHover, [cancelHover]);

  // Keep the recipe button as the only tab stop.
  useEffect(() => {
    const el = row.current;
    const button = el?.closest("button");
    if (!el || !button) return;
    const focus = () => {
      if (button.matches(":focus-visible")) show(position(el, -1));
    };
    const close = () => show(null);
    button.addEventListener("focus", focus);
    button.addEventListener("blur", close);
    return () => {
      button.removeEventListener("focus", focus);
      button.removeEventListener("blur", close);
    };
  }, []);

  useEffect(() => {
    if (!hint) return;
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    const close = () => show(null);
    const timer = hint.touch ? window.setTimeout(close, 3000) : undefined;
    window.addEventListener("scroll", close, options);
    window.addEventListener("resize", close, options);
    window.addEventListener("pointerdown", e => {
      if (!row.current?.contains(e.target as Node)) close();
    }, options);
    window.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    }, options);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [hint]);

  return (
    <small className="mini" ref={row}>
      {inMacroOrder(["P", "C", t("G")], (letter, i) => (
        <Badge
          key={letter}
          aria-label={descriptions[i]}
          data-nutrient={i + 1}
          className={"color" + i}
          onPointerEnter={e => {
            if (e.pointerType === "mouse") hover(e.currentTarget, i);
          }}
          onPointerLeave={e => {
            cancelHover();
            if (e.pointerType === "mouse") show(null);
          }}
          onClick={e => {
            cancelHover();
            e.stopPropagation();
            show(hint?.touch && hint.index === i ? null : position(e.currentTarget, i, true));
          }}
        >
          {grams[i]}g {letter}
        </Badge>
      ))}
      {hint && createPortal(
        <div role="tooltip" className="macro-hint"
          style={{ left: hint.x, top: hint.y, transform: hint.below ? "translateX(-50%)" : "translate(-50%, -100%)" }}>
          {hint.index < 0
            ? inMacroOrder(descriptions, (text, i) => <div key={i}>{text}</div>)
            : descriptions[hint.index]}
        </div>, document.body,
      )}
    </small>
  );
}
