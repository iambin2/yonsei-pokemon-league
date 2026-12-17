import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { backWith, popHandlers, pushHistory } from "../layout/history.js";
import { transition } from "./motion.js";

export function useDetailRoute({ param, stateKey = param, sharedPrefix, extraParams, onClose } = {}) {
  const [id, setId] = useState(() =>
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get(param) : null
  );
  const listScroll = useRef(0);

  useEffect(() => {
    const onPop = () => setId(new URLSearchParams(window.location.search).get(param) || null);
    popHandlers.add(onPop);
    return () => { popHandlers.delete(onPop); };
  }, [param]);

  const open = useCallback((nextId, { extra } = {}) => {
    listScroll.current = window.scrollY;
    const url = new URL(window.location.href);
    const pairs = typeof extraParams === "function" ? extraParams(nextId, extra) : extra;
    if (pairs) {
      for (const [k, v] of Object.entries(pairs)) {
        if (v == null || v === "") url.searchParams.delete(k);
        else url.searchParams.set(k, String(v));
      }
    }
    url.searchParams.set(param, nextId);
    pushHistory({ ...window.history.state, [stateKey]: nextId }, url);
    transition(() => flushSync(() => setId(nextId)), sharedPrefix ? { shared: sharedPrefix + nextId } : undefined);
  }, [param, stateKey, sharedPrefix, extraParams]);

  const close = useCallback(() => {
    const cur = id;
    onClose?.(cur);
    if (window.history.state?.[stateKey]) {
      if (sharedPrefix && cur) backWith(sharedPrefix + cur);
      else window.history.back();
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete(param);
    window.history.replaceState(window.history.state, "", url);
    transition(
      () => flushSync(() => setId(null)),
      { ...(sharedPrefix && cur ? { shared: sharedPrefix + cur } : {}), dir: "back", scrollY: listScroll.current }
    );
  }, [id, param, stateKey, sharedPrefix, onClose]);

  return [id, open, close, setId];
}
