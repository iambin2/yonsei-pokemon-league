// what each capture lost: groups present in the page but hidden, off the window, cut by a box, covered or with cut words
const fs = require("fs"), path = require("path");
const rows = fs.readFileSync(path.join(process.env.OUTDIR ? path.resolve(process.env.OUTDIR) : path.resolve(__dirname, "../../../docs/visual-audit/shots/battle-info/run"), "measure.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l));
const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
for (const r of rows) {
  if (only && !only.test(r.tag)) continue;
  const bad = [];
  for (const [k, g] of Object.entries(r.groups)) {
    const b = [];
    if (g.shown < g.n) b.push(`숨김 ${g.n - g.shown}/${g.n}`);
    if (g.off) b.push(`창밖 ${g.off}`);
    if (g.cut.length) b.push(`잘림(${g.cut.join("|")})`);
    if (g.cov.length) b.push(`가림(${g.cov.join("|")})`);
    if (g.txt.length) b.push(`글자잘림[${g.txt.join("|")}]`);
    if (b.length) bad.push(`${k}: ${b.join(", ")}`);
  }
  const small = Object.keys(r.small).length ? ` 12px미만:${JSON.stringify(r.small)}` : "";
  console.log(`${r.tag} ${r.w}x${r.h} ${r.theme}${r.scrolls ? ` 스크롤(${r.docH})` : ""} 작은키:${r.touch}${small}\n   ${bad.join("\n   ") || "-"}`);
}
