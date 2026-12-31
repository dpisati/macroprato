import { isSnack } from "./mealSlots";
import { useEffect, useRef, type ReactNode } from "react";
import type { Meal } from "./calendar";
export function summaryCounts(meals: Meal[], pt: boolean) {
  const snacks = meals.filter((m) => isSnack(m.i)).length,
    mains = meals.length - snacks;
  return [
    mains +
      " " +
      (pt
        ? mains === 1
          ? "refeição"
          : "refeições"
        : mains === 1
          ? "meal"
          : "meals"),
    snacks + " " + (pt ? "lanche" : "snack") + (snacks === 1 ? "" : "s"),
  ].join(" + ");
}

export function MealRow({
  slot,
  meals,
  children,
  move,
}: {
  slot: number;
  meals: Meal[];
  children: ReactNode;
  move: (i: number) => void;
}) {
  const index = meals.findIndex((m) => m.i === slot);
  const element = useRef<HTMLElement>(null);
  const latest = useRef(move);
  useEffect(() => {
    latest.current = move;
  }, [move]);
  useEffect(() => {
    if (meals.length < 2) return;
    const row = element.current!;
    const owner = row.parentElement!;
    const listeners = new AbortController();
    const { signal } = listeners;
    let cancel: (() => void) | undefined;

    function begin(x: number, y: number, touch: boolean) {
      cancel?.();

      if (owner.querySelector("[data-drag]")) return;
      const session = new AbortController();
      const opts = { signal: session.signal };
      let armed = false,
        dragging = false,
        frame = 0,
        pointer = y,
        to = index;
      let list: HTMLElement[] = [],
        bounds: DOMRect[] = [];
      const localScroll = getComputedStyle(owner).overflowY === "auto";
      const scrollPosition = () => window.scrollY + owner.scrollTop;
      let scroll = scrollPosition();
      const timer = window.setTimeout(
        () => {
          armed = true;
          row.dataset.held = "";
        },
        touch ? 260 : 120,
      );

      function finish(commit = false) {
        session.abort();
        cancel = undefined;
        clearTimeout(timer);
        cancelAnimationFrame(frame);
        delete row.dataset.held;
        delete row.dataset.drag;
        for (const el of list) el.style.removeProperty("transform");
        // A browser click can arrive after React has reordered the DOM.
        // Guard that release only, never the next intentional press.
        if (dragging) {
          const guard = new AbortController();
          const capture = { capture: true, signal: guard.signal };
          window.addEventListener(
            "click",
            (event) => {
              if (event.detail && owner.contains(event.target as Node)) {
                event.preventDefault();
                event.stopPropagation();
              }
              guard.abort();
            },
            capture,
          );
          window.addEventListener("pointerdown", () => guard.abort(), capture);
          window.setTimeout(() => guard.abort(), 400);
        }
        if (commit && dragging && to !== index)
          latest.current(Number(list[to].dataset.order));
      }
      cancel = () => finish();
      function draw() {
        const first = bounds[index];
        const delta = pointer - y + scrollPosition() - scroll;
        const dy = Math.max(
          bounds[0].top - first.top,
          Math.min(bounds.at(-1)!.bottom - first.bottom, delta),
        );
        // Use the leading edge so a tall row can cross a shorter neighbour.
        const edge = (dy > 0 ? first.bottom : first.top) + dy;
        to = bounds.reduce(
          (n, r, i) => (i !== index && edge > r.top + r.height / 2 ? n + 1 : n),
          0,
        );
        list.forEach((el, i) => {
          const offset =
            i === index
              ? dy
              : i < index && i >= to
                ? first.height
                : i > index && i <= to
                  ? -first.height
                  : 0;
          el.style.transform = "translateY(" + offset + "px)";
        });
        const area = localScroll ? owner.getBoundingClientRect() : null;
        const speed = pointer < (area?.top ?? 0) + 48 ? -8 : pointer > (area?.bottom ?? innerHeight) - 48 ? 8 : 0;
        if (speed) {
          const before = scrollPosition();
          if (localScroll) owner.scrollTop += speed;
          else window.scrollBy(0, speed);
          if (scrollPosition() !== before) frame = requestAnimationFrame(draw);
        }
      }
      function track(cx: number, cy: number, ev: Event) {
        const distance = Math.hypot(cx - x, cy - y);
        if (!dragging) {
          if (touch && !armed) {
            if (distance > 7) finish();
            return;
          }
          if (distance < (armed ? 5 : 10)) return;
          if (Math.abs(cy - y) < 4 || (touch && !ev.cancelable)) {
            finish();
            return;
          }
          list = Array.from(
            owner.querySelectorAll<HTMLElement>("article[data-order]"),
          );
          if (list[index] !== row) {
            finish();
            return;
          }
          bounds = list.map((el) => el.getBoundingClientRect());
          scroll = scrollPosition();
          row.dataset.drag = "true";
          dragging = true;
        }
        if (ev.cancelable) ev.preventDefault();
        pointer = cy;
        cancelAnimationFrame(frame);
        draw();
      }

      window.addEventListener("blur", cancel, opts);
      window.addEventListener(
        "keydown",
        (e) => {
          if (e.key === "Escape") finish();
        },
        opts,
      );
      window.addEventListener(
        "scroll",
        () => {
          if (!dragging) finish();
        },
        { ...opts, capture: true },
      );
      if (touch) {
        // Only cancel scrolling once a deliberate long press has become a drag.
        row.addEventListener(
          "touchmove",
          (e) => {
            if (e.touches.length !== 1) {
              finish();
              return;
            }
            track(e.touches[0].clientX, e.touches[0].clientY, e);
          },
          { ...opts, passive: false },
        );
        row.addEventListener(
          "touchend",
          (e) => {
            if (dragging && e.cancelable) e.preventDefault();
            finish(true);
          },
          { ...opts, passive: false },
        );
        row.addEventListener("touchcancel", cancel, opts);
      } else {
        window.addEventListener(
          "mousemove",
          (e) => track(e.clientX, e.clientY, e),
          opts,
        );
        window.addEventListener("mouseup", () => finish(true), opts);
      }
    }
    function accepts(target: EventTarget | null) {
      return (
        target instanceof Element && !target.closest(".row-actions,.more-meal")
      );
    }
    row.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length !== 1) {
          cancel?.();
          return;
        }
        if (accepts(e.target))
          begin(e.touches[0].clientX, e.touches[0].clientY, true);
      },
      { signal, passive: true },
    );
    row.addEventListener(
      "mousedown",
      (e) => {
        if (e.button === 0 && accepts(e.target))
          begin(e.clientX, e.clientY, false);
      },
      { signal },
    );
    row.addEventListener("dragstart", (e) => e.preventDefault(), { signal });
    row.addEventListener(
      "contextmenu",
      (e) => {
        if (cancel && row.hasAttribute("data-held")) e.preventDefault();
      },
      { signal },
    );
    return () => {
      cancel?.();
      listeners.abort();
    };
  }, [index, meals.length]);
  return (
    <article
      data-order={slot}
      ref={element}
      onKeyDown={(e) => {
        if (
          !(e.target instanceof Element) ||
          !e.target.matches(".meal,.add") ||
          !["ArrowUp", "ArrowDown"].includes(e.key)
        )
          return;
        e.preventDefault();
        const next = meals[index + (e.key === "ArrowUp" ? -1 : 1)];
        if (next) move(next.i);
      }}
    >
      {children}
    </article>
  );
}
