import { useEffect, useRef } from "react";

export const portalHost = () =>
  (typeof document !== "undefined" ? document.querySelector(".ypl") || document.body : null);

export function stepFocus(container, selector, dir) {
  const list = [...(container?.querySelectorAll(selector) || [])];
  if (!list.length) return;
  const i = list.indexOf(document.activeElement);
  list[i < 0 ? (dir > 0 ? 0 : list.length - 1) : (i + dir + list.length) % list.length].focus();
}

export function useDismissLayer(active, refs, onClose, { onResize = false, restoreFocusRef } = {}) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!active) return undefined;
    const list = (Array.isArray(refs) ? refs : [refs]).filter(Boolean);
    const contains = target => list.some(r => (r?.current || r)?.contains?.(target));
    const outside = e => {
      if (!contains(e.target)) closeRef.current?.();
    };
    const key = e => {
      if (e.key === "Escape") {
        closeRef.current?.();
        const target = restoreFocusRef?.current || restoreFocusRef;
        target?.focus?.({ preventScroll: true });
      }
    };
    const resize = () => closeRef.current?.();
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", key);
    if (onResize) window.addEventListener("resize", resize);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", key);
      if (onResize) window.removeEventListener("resize", resize);
    };
  }, [active, onResize]);
}
