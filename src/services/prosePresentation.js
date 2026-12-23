/* 공지와 게시판 본문을 읽는 조각으로 나눈다(DESIGN.md "Reading"). 글은 사람들이 붙여 넣은 그대로 두고, 이미 그 안에 있는 구조만 읽는다:
   제목(#, ◎, 【 】, 그림문자로 여는 짧은 줄), 목록(1. - * •), 짧은 묶음의 나란한 칸, 굵게와 링크. 글자는 하나도 버리지 않는다. */

/* 빈 줄이 묶음의 경계다. 짧은 줄 여러 개로 된 묶음이 셋 이상 이어지면(팀 편성처럼 목록인 부분) 칸으로 나란히 놓을 한 무리로 묶는다. */
export const blocksOf = text => String(text || "").split(/\n[ \t]*\n/).map(b => b.replace(/^\n+|\s+$/g, "")).filter(b => b.trim());

const MARK = /^(\s*)(?:([-*•・▸–])|(\d+)\.)[ \t]+/;
const listy = b => { const lines = b.split("\n"); return lines.length >= 2 && lines.every(l => l.trim().length <= 28 && !MARK.test(l)); };

export function groupsOf(blocks) {
  const out = [];
  for (const b of blocks) {
    const last = out[out.length - 1], grid = listy(b);
    if (last && last.grid === grid) last.items.push(b); else out.push({ grid, items: [b] });
  }
  // 두 개 이하로 이어진 짧은 묶음은 칸으로 나누지 않는다
  return out.map(g => !g.grid ? g : g.items.length < 3 ? { grid: false, items: g.items } : { grid: true, items: g.items.map(b => b.trim()) });
}

const INLINE = /\*\*([^*\n]+?)\*\*|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>()]+[^\s<>().,!?"'])/g;
export function inlineOf(text) {
  const out = []; let at = 0;
  for (const m of String(text || "").matchAll(INLINE)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index) });
    if (m[1]) out.push({ text: m[1], bold: true });
    else out.push({ text: m[2] || m[4], href: m[3] || m[4] });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}

const SENTENCE = /[.!?다요]$/; // i18n-keep: 문장의 끝을 알아보는 글자
const SOURCE = /^원문\s*:/; // i18n-keep: 번역 글의 출처 줄
const HEAD = /^(?:#{1,3}[ \t]+|[◎■◆●][ \t]*)(?=\S)/;
const FRAMED = /^(?:<([^<>]{1,20})>|【([^】]{1,24})】)$/;
const BOLD = /^\*\*([^*]{1,30})\*\*$/;

/* 한 줄의 갈래. 앞뒤 줄을 함께 본다: 짧은 번호 줄 뒤에 설명이 오면 그 번호는 작은 제목이고, 번호 줄이 이어지면 목록이다. */
function lineOf(raw, next, first, numbered) {
  const line = raw.trim(), m = raw.match(MARK), after = next.match(MARK);
  if (HEAD.test(line)) return { kind: "h", text: line.replace(HEAD, "") };
  const framed = line.match(FRAMED);
  if (framed) return { kind: "h", text: framed[1] || framed[2] };
  if (BOLD.test(line)) return { kind: "sub", text: line.match(BOLD)[1] };
  if (/^\p{Extended_Pictographic}/u.test(line) && line.length <= 30) return { kind: "sub", text: line };
  if (m) {
    const text = raw.slice(m[0].length).trim();
    if (!numbered && text.length <= 60 && next && (m[3] ? !after?.[3] : !after && /[・•]/.test(m[2]))) return { kind: "sub", text: m[3] ? `${m[3]}. ${text}` : text };
    if (first && !after) return { kind: "note", text };
    return { kind: "li", text, n: m[3] || "", depth: Math.min(2, Math.floor(m[1].replace(/\t/g, "  ").length / 2)) };
  }
  if (SOURCE.test(line)) return { kind: "note", text: line };
  if (line.length <= 24 && after && !after[3] && !SENTENCE.test(line)) return { kind: "sub", text: line };
  return { kind: "p", text: line };
}

/* 본문 → 조각들. kind: h(큰 제목), sub(작은 제목), p(문단, near 는 바로 윗줄에 이어진 줄), ul(items: text, n, depth), note(머리의 안내, 출처), grid(items) */
export function proseOf(text) {
  const out = [];
  let any = false;
  for (const group of groupsOf(blocksOf(text))) {
    if (group.grid) { out.push({ kind: "grid", items: group.items }); any = true; continue; }
    const lines = group.items.flatMap(b => [...b.split("\n"), ""]);
    let gap = true;
    lines.forEach((raw, i) => {
      if (!raw.trim()) { gap = true; return; }
      const piece = lineOf(raw, lines.slice(i + 1).find(l => l.trim()) || "", !any, Boolean(out[out.length - 1]?.items?.at(-1).n)), last = out[out.length - 1];
      any = true;
      if (piece.kind === "li") { if (last?.kind === "ul") last.items.push(piece); else out.push({ kind: "ul", items: [piece] }); }
      else out.push(piece.kind === "p" && !gap && last?.kind === "p" ? { ...piece, near: true } : piece);
      gap = false;
    });
  }
  // 작은 제목 바로 아래에 작은 제목이 오면 앞의 것이 그 둘을 거느리는 큰 제목이다
  return out.map((p, i) => p.kind === "sub" && out[i + 1]?.kind === "sub" ? { ...p, kind: "h" } : p);
}
