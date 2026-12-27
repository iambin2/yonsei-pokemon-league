// audit helpers: every viewport, a picture and what each piece of battle information does there
const fs = require("fs"), path = require("path");
const L = require("../streak/lib.cjs");
const OUT = process.env.OUTDIR ? path.resolve(process.env.OUTDIR) : path.resolve(__dirname, "../../../docs/visual-audit/shots/battle-info/run");
const VPS = (process.env.VPS || "360x740,390x844,430x932,844x390,667x375,740x360,932x430,768x1024,1024x768,1280x600,1280x720,1440x900,1920x1080").split(",").map(s => s.split("x").map(Number));

// the information a player needs, by group; each a selector
const GROUPS = {
  "머리: 대전자": ".bt-head-names", "머리: 상태": ".bt-head .status", "머리: 턴/층": ".bt-win",
  "상대 줄(파티)": ".bt-band.foe", "내 줄(파티)": ".bt-party, .bt-band.own .bt-mons",
  "상대 이름표": ".bt-band.foe .bt-plate", "내 이름표": ".bt-band.own .bt-plate", "HP 숫자": ".bt-plate-num", "랭크/상태변화": ".bt-marks", "상태이상": ".bt-plate .bt-st",
  "필드/날씨/벽": ".bt-fieldchips > span", "메시지": ".bt-say p, .bt-say.bt-result", "시계": ".bt-clock",
  "기술 키": ".bt-move", "기술 PP": ".bt-move-pp", "기술 상성": ".bt-move .bt-eff", "교체 키": ".bt-sw", "메가": ".bt-mega", "대상": ".bt-target",
  "선출 카드": ".bt-pick", "선출 확정": ".bt-pickdock button",
  "파티 정보(옆)": "#bt-read-foe, .bt-side .bt-teaminfo, .bt-side [class*=teaminfo]", "전체 기록": "#bt-read-log, .bt-logbox, .bt-castlog", "메뉴": ".bt-menu", "기권": ".bt-forfeit",
  "리플레이 키": ".bt-rkey", "결과": ".bt-end-head, .bt-result, .streak-result",
};

const MEASURE = groups => {
  const vw = innerWidth, vh = innerHeight, docH = document.documentElement.scrollHeight;
  const seen = el => { const r = el.getBoundingClientRect(); if (!r.width || !r.height) return false; const cs = getComputedStyle(el); return cs.visibility !== "hidden" && +cs.opacity > 0.05 && el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) !== false; };
  // clipped by an ancestor with overflow hidden/auto
  const cut = el => { const r = el.getBoundingClientRect(); let p = el.parentElement; while (p && p !== document.body) { const cs = getComputedStyle(p); if (/(hidden|clip|auto|scroll)/.test(cs.overflowX + cs.overflowY)) { const q = p.getBoundingClientRect(); if (r.right > q.right + 1 || r.left < q.left - 1 || r.bottom > q.bottom + 1 || r.top < q.top - 1) return p.className.toString().slice(0, 30) || p.tagName; } p = p.parentElement; } return ""; };
  const covered = el => { const r = el.getBoundingClientRect(); const x = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(vh - 1, Math.max(0, r.top + r.height / 2)); if (r.top + r.height / 2 > vh || r.top + r.height / 2 < 0) return ""; const t = document.elementFromPoint(x, y); if (!t || el.contains(t) || t.contains(el)) return ""; return (t.className?.toString?.() || t.tagName).slice(0, 30); };
  const out = {};
  for (const [k, sel] of Object.entries(groups)) {
    const all = [...document.querySelectorAll(sel)], vis = all.filter(seen);
    if (!all.length) continue;
    const row = { n: all.length, shown: vis.length, off: 0, cut: [], cov: [], txt: [] };
    for (const el of vis) {
      const r = el.getBoundingClientRect();
      if (r.bottom > vh + 1 || r.top < -1 || r.right > vw + 1 || r.left < -1) row.off++;
      const c = cut(el); if (c) row.cut.push(c);
      const v = covered(el); if (v) row.cov.push(v);
      for (const leaf of [el, ...el.querySelectorAll("*")]) if (leaf.children.length === 0 && leaf.textContent.trim() && leaf.scrollWidth > leaf.clientWidth + 1 && getComputedStyle(leaf).overflow !== "visible") row.txt.push(leaf.textContent.trim().slice(0, 16));
    }
    row.cut = [...new Set(row.cut)].slice(0, 3); row.cov = [...new Set(row.cov)].slice(0, 3); row.txt = [...new Set(row.txt)].slice(0, 4);
    out[k] = row;
  }
  // type under 12px anywhere in the match
  const small = {};
  for (const el of document.querySelectorAll(".bt-page *, .streak *")) { if (!seen(el)) continue; if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue; const f = parseFloat(getComputedStyle(el).fontSize); if (f < 12) small[f] = (small[f] || []).concat(el.textContent.trim().slice(0, 10)).slice(0, 4); }
  const touch = [...document.querySelectorAll(".bt-page button, .streak button")].filter(seen).map(b => b.getBoundingClientRect()).filter(r => r.width < 44 || r.height < 44).length;
  return { vw, vh, docH, scrolls: docH > vh + 1, groups: out, small, touch };
};

async function capture(page, tag, { theme = "dark", vps = VPS, settle = 700, fn = null } = {}) {
  const rows = [];
  const was = page.viewportSize();
  for (const [w, h] of vps) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(settle);
    if (fn) await fn(page, w, h);
    const dir = path.join(OUT, tag); fs.mkdirSync(dir, { recursive: true });
    await page.screenshot({ path: path.join(dir, `${w}x${h}-${theme}.png`) });
    const m = await page.evaluate(MEASURE, GROUPS);
    rows.push({ tag, w, h, theme, ...m });
  }
  await page.setViewportSize(was);
  fs.appendFileSync(path.join(OUT, "measure.jsonl"), rows.map(r => JSON.stringify(r)).join("\n") + "\n");
  return rows;
}
module.exports = { L, OUT, VPS, capture, GROUPS, MEASURE };
