import { useEffect, useMemo, useState } from "react";

export function useSearchPagination(items, matchFn, pageSize = 8) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [q]);

  const kw = q.trim().toLowerCase();
  const filtered = useMemo(
    () => (kw ? items.filter(item => matchFn(item, kw)) : items),
    [items, kw, matchFn]
  );

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages);
  const shown = filtered.slice((cur - 1) * pageSize, cur * pageSize);

  return { q, setQ, kw, page: cur, pages, setPage, filtered, shown };
}
