import React, { useLayoutEffect, useState } from "react";

export function useSheetGeo(ref, deps = []) {
  const [geo, setGeo] = useState(null);
  useLayoutEffect(() => {
    const tree = ref.current;
    if (!tree) return undefined;
    const measure = () => {
      const next = [...tree.querySelectorAll(":scope > .bk-col2")].map(col => {
        const body = col.querySelector(":scope > .bk-col-body");
        return col.offsetParent && body ? { x: col.offsetLeft, w: col.offsetWidth, y: col.offsetTop + body.offsetTop } : null;
      });
      const maxX = Math.max(...next.filter(Boolean).map(c => c.x + c.w), 0);
      next.size = { w: maxX || tree.scrollWidth, h: tree.scrollHeight };
      setGeo(prev =>
        JSON.stringify(prev) === JSON.stringify(next) && prev?.size?.w === next.size.w && prev?.size?.h === next.size.h
          ? prev
          : next
      );
    };
    measure();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    ro?.observe(tree);
    return () => ro?.disconnect();
  }, deps);
  return geo;
}

export function computeSheetRects(geo, layout, { won, champ = null, inset = 12 }) {
  const rects = [];
  const H = (x0, x1, y, lit) => rects.push(lit ? { x: x0, y: y - 1, w: Math.max(0, x1 - x0), h: 2, lit } : { x: x0, y, w: Math.max(0, x1 - x0), h: 1, lit });
  const V = (x, y0, y1, lit) => rects.push(lit ? { x: x - 2, y: y0 - 1, w: 2, h: y1 - y0 + 2, lit } : { x: x - 1, y: y0, w: 1, h: y1 - y0 + 1, lit });
  layout.slots.forEach((col, c) => {
    const g = geo[c];
    if (!g) return;
    const xr = g.x + g.w;
    const x0 = fed => (c && !fed ? g.x + inset : g.x);
    col.forEach(({ ya, yb, ym, m, fa, fb }) => {
      const wa = Boolean(won(m, "a"));
      const wb = Boolean(won(m, "b"));
      H(x0(fa), xr, g.y + ya, wa);
      H(x0(fb), xr, g.y + yb, wb);
      V(xr, g.y + ya, g.y + ym, wa);
      V(xr, g.y + ym, g.y + yb, wb);
    });
  });
  const last = layout.slots.length - 1;
  const gc = geo[last + 1];
  if (champ && gc && layout.slots[last]?.[0]) {
    H(gc.x, gc.x + gc.w, gc.y + layout.slots[last][0].ym, Boolean(champ.name));
  }
  rects.sort((a, b) => a.lit - b.lit);
  return rects;
}

export function SheetWires({ geo, rects }) {
  if (!geo) return null;
  return (
    <svg className="bk-wires" width={geo.size.w} height={geo.size.h} shapeRendering="crispEdges" aria-hidden="true">
      {rects.map((r, i) => (
        <rect key={i} className={r.lit ? "lit" : "dim"} x={r.x} y={r.y} width={r.w} height={r.h} />
      ))}
    </svg>
  );
}
