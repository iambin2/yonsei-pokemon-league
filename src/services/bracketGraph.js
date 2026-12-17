/* Pure bracket graph traversal and BYE/winner slot evaluation. Zero environment or i18n dependencies. */

export const BYE = "\u2205BYE";

export function collectGraphMatches(graph) {
  const all = [];
  if (!graph) return all;
  (graph.rounds || []).forEach(round => round.forEach(match => all.push(match)));
  if (graph.lb) graph.lb.forEach(round => round.forEach(match => all.push(match)));
  if (graph.gf) all.push(graph.gf);
  if (graph.reset) all.push(graph.reset);
  if (graph.third) all.push(graph.third);
  return all;
}

export function collectGraphEntries(graph) {
  const all = [];
  if (!graph) return all;
  (graph.rounds || []).forEach((round, ri) =>
    round.forEach(match => all.push({ match, stage: graph.kind === "double" ? `WB R${ri + 1}` : `R${ri + 1}` }))
  );
  (graph.lb || []).forEach((round, ri) =>
    round.forEach(match => all.push({ match, stage: `LB R${ri + 1}` }))
  );
  if (graph.gf) all.push({ match: graph.gf, stage: "Grand Final" });
  if (graph.reset) all.push({ match: graph.reset, stage: "Reset Final", reset: true });
  if (graph.third) all.push({ match: graph.third, stage: "Third Place" });
  return all;
}

const lookup = (store, key) => (store instanceof Map ? store.get(key) : store?.[key]);

export function resolveSlot(slot, win, lose) {
  if (!slot) return null;
  if (slot.bye) return BYE;
  if (slot.pid) return slot.pid;
  if (slot.win) return lookup(win, slot.win) ?? null;
  if (slot.lose) return lookup(lose, slot.lose) ?? null;
  return null;
}

export function evalGraph(graph) {
  const win = {};
  const lose = {};
  const sp = slot => resolveSlot(slot, win, lose);
  for (const m of collectGraphMatches(graph)) {
    const pa = sp(m.a);
    const pb = sp(m.b);
    let w = null;
    let l = null;
    if (m.winner === "a") {
      w = pa;
      l = pb;
    } else if (m.winner === "b") {
      w = pb;
      l = pa;
    } else if (pa === BYE && pb && pb !== BYE) {
      w = pb;
      l = BYE;
    } else if (pb === BYE && pa && pa !== BYE) {
      w = pa;
      l = BYE;
    } else if (pa === BYE && pb === BYE) {
      w = BYE;
      l = BYE;
    }
    win[m.id] = w;
    lose[m.id] = l;
  }
  return { win, lose, sp };
}
