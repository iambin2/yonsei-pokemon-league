import { useCallback, useState } from "react";

export function replaceQueryParams(pairs) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(pairs)) {
    if (value == null || value === "") url.searchParams.delete(key);
    else url.searchParams.set(key, String(value));
  }
  window.history.replaceState(window.history.state, "", url);
}

export function useQueryTab(param, validKeys, fallback) {
  const [tab, setTabState] = useState(() => {
    if (typeof window === "undefined") return fallback;
    const raw = new URLSearchParams(window.location.search).get(param);
    return validKeys.includes(raw) ? raw : fallback;
  });

  const setTab = useCallback((next, { omitValue } = {}) => {
    setTabState(next);
    replaceQueryParams({ [param]: omitValue !== undefined && next === omitValue ? null : next });
  }, [param]);

  return [tab, setTab, setTabState];
}
