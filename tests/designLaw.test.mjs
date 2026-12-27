// What must not break in how the site looks (DESIGN.md): the checks that protect the people who use it, not a taste. Size, space, form and
// composition are judged by eye, never here. An exception is listed in EXCEPT under its reason, and one that no longer occurs fails too.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const STYLES = join(ROOT, "src/styles");
const read = f => readFileSync(f, "utf8");
const src = p => read(join(ROOT, p)).replace(/\r\n/g, "\n");
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]);
const rel = f => relative(ROOT, f).replaceAll("\\", "/");
const TOKENS = src("src/styles/tokens.css");

// ---------- declarations ----------
function cssDecls(file) {
  const text = read(file).replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " "));
  const out = [], stack = []; let buf = "";
  const flush = () => {
    const t = buf.trim(), i = t.indexOf(":");
    if (i > 0 && stack.length) out.push({ file: rel(file), sel: stack.at(-1).sel, prop: t.slice(0, i).trim(), value: t.slice(i + 1).trim() });
    buf = "";
  };
  for (const ch of text) {
    if (ch === "{") { stack.push({ sel: buf.trim().replace(/\s+/g, " ") }); buf = ""; }
    else if (ch === "}") { flush(); stack.pop(); }
    else if (ch === ";") flush();
    else buf += ch;
  }
  return out;
}
// React adds px to bare numbers on length properties
const unit = (prop, v) => /margin|padding|gap|size|radius|width|height/.test(prop) ? v.replace(/(^|[?:\s])(-?\d*\.?\d+)(?=$|[?:\s])/g, "$1$2px") : v;
const kebab = k => k.replace(/[A-Z]/g, c => "-" + c.toLowerCase());
function inlineDecls(file) {
  const out = [];
  for (const [, body] of read(file).matchAll(/style=\{\{([^{}]*)\}\}/g))
    for (const [, k, v] of body.matchAll(/(\w+)\s*:\s*((?:"[^"]*"|'[^']*'|[^,"'])+)/g))
      out.push({ file: rel(file), sel: "style", prop: kebab(k), value: unit(kebab(k), v.trim().replace(/^["']|["']$/g, "")) });
  return out;
}
const SRC = walk(join(ROOT, "src")).filter(f => /\.(jsx?|mjs)$/.test(f) && !rel(f).startsWith("src/data/") && !rel(f).startsWith("src/pages/battle/"));
// the battle and 도전의 탑 are games: their files keep colours of their own
const STAGE = ["battle-stage.css", "battle.css", "tower-play.css", "world-tournament-play.css"];
const CSS = readdirSync(STYLES).filter(f => f.endsWith(".css"));
const ALL = [...CSS.flatMap(f => cssDecls(join(STYLES, f))), ...SRC.flatMap(inlineDecls)];
const DECLS = ALL.filter(d => !STAGE.some(f => d.file.endsWith(f)));
const keyOf = d => `${d.file} | ${d.sel} | ${d.prop}: ${d.value}`;
const noVars = v => v.replace(/var\([^()]*(\([^()]*\))?[^()]*\)/g, "");
const pxs = v => [...noVars(v).matchAll(/(-?\d*\.?\d+)px/g)].map(m => Math.abs(+m[1]));
const COLOR = /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(|\b(white|black|red|green|blue|gray|grey)\b/i;

// ---------- the rules ----------
const RULES = {
  "colour: literals live only in tokens.css": d => d.file !== "src/styles/tokens.css" && !/mask/.test(d.prop) && COLOR.test(d.value),
  "colour: components read semantic tokens, never primitives": d => d.file !== "src/styles/tokens.css" && /var\(--(navy(-[0-3])?|white|mist|haze|amber(-deep)?|paper-[123]|slate(-2)?)\)/.test(d.value),
  "motion: a shadow, filter, clip, mask or background never moves": d => /^transition(-property)?$/.test(d.prop) && /box-shadow|\bfilter\b|clip|mask|background-(position|image|size)/.test(d.value),
  "depth: a z-index is a named step": d => d.prop === "z-index" && !/^(auto|calc\(var\(--z-sticky\) \+ 1\)|var\(--z-[a-z]+\))$/.test(d.value),
  "set: a Korean word never breaks inside itself; a spaceless run breaks by overflow-wrap": d => d.prop === "word-break" && !/^(keep-all|normal|inherit)$/.test(d.value) && !(d.value === "auto-phrase" && /:lang\(ja\)/.test(d.sel)), // Japanese breaks between phrases, its own way of never breaking a word
  "set: nothing is faked or turned off in the faces": d => (d.prop === "font-synthesis" && d.value !== "none") || (d.prop === "font-variant-numeric" && !/^(tabular-nums|inherit)$/.test(d.value)) || (d.prop === "font-kerning" && d.value === "none"),
};

// ---------- deliberate exceptions, by rule and reason ----------
const C = "src/styles/components.css";
const EXCEPT = {
  "depth: a z-index is a named step": {
    "a stack orders itself: toasts by their place": ["src/components/common/Toaster.jsx | style | z-index: 10 - index"],
  },
  "colour: literals live only in tokens.css": {
    "a video letterbox is black in both themes": ["src/styles/posts.css | .bd-yt | background: #000"],
    "a QR code is navy on white in both themes: a phone camera reads dark squares on a light ground, and the light theme's inverted panel is the reverse":
      ["src/styles/brackets.css | .bk-qr | background: var(--white)"],
  },
  "colour: components read semantic tokens, never primitives": {
    "a QR code is navy on white in both themes (see the colour rule above)":
      ["src/styles/brackets.css | .bk-qr | background: var(--white)", "src/styles/brackets.css | .bk-qr path | fill: var(--navy)"],
  },
};

for (const [rule, broken] of Object.entries(RULES)) {
  test(rule, () => {
    const allowed = new Set(Object.values(EXCEPT[rule] || {}).flat());
    const hits = new Set(DECLS.filter(broken).map(keyOf));
    const fresh = [...hits].filter(k => !allowed.has(k));
    const stale = [...allowed].filter(k => !hits.has(k));
    assert.deepEqual(fresh, [], `breaks the design law; fix it, or add it to EXCEPT with its reason:\n  ${fresh.join("\n  ")}`);
    assert.deepEqual(stale, [], `listed in EXCEPT but no longer occurs; remove it:\n  ${stale.join("\n  ")}`);
  });
}

const hex = (theme, name) => {
  const prim = n => new RegExp(`--${n}:\\s*(#[0-9A-F]{6})`, "i").exec(TOKENS)?.[1];
  const block = theme === "dark" ? /:root \{\n  color-scheme: dark;([\s\S]*?)\n\}/.exec(TOKENS)[1] : /:root\[data-theme="light"\] \{([\s\S]*?)\n\}/.exec(TOKENS)[1];
  const v = new RegExp(`--${name}:\\s*([^;]+);`).exec(block)?.[1].trim();
  return /^var\(--([\w-]+)\)$/.test(v) ? prim(/^var\(--([\w-]+)\)$/.exec(v)[1]).toUpperCase() : v;
};
test("every word is AA on every surface, the lamp 3 or more, in both themes", () => {
  const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0);
  const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  for (const theme of ["dark", "light"])
    for (const bg of ["ground", "panel", "panel-2"]) {
      for (const fg of ["lit", "dim", "mute"]) assert.ok(cr(hex(theme, fg), hex(theme, bg)) >= 4.5, `${theme} ${fg} on ${bg}`);
      assert.ok(cr(hex(theme, "signal"), hex(theme, bg)) >= 3, `${theme} lamp on ${bg}`);
    }
});
test("고대비 is a real high contrast on the platform's convention: every word 7 or more on its ground and its step, what acts and its highlight 7 or more, the main key's words 7 or more on its fill, the mark 3 or more, both themes", () => {
  const p = n => new RegExp(`--${n}:\\s*(#[0-9A-F]{6})`, "i").exec(TOKENS)?.[1];
  const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0);
  const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((q, r) => r - q); return (x + .05) / (y + .05); };
  // [ink, dim, mute, ground, step, mark, act, hi, the words on a filled act or hi]
  const sets = [["#FFFFFF", p("hc-ink-1"), p("hc-ink-2"), p("hc-black"), p("hc-step"), p("hc-yellow"), p("hc-yellow"), p("hc-cyan"), p("hc-black")],
    [p("hc-black"), p("hc-ink-3"), p("hc-ink-4"), "#FFFFFF", p("hc-step-light"), p("hc-amber"), p("hc-blue"), p("hc-purple"), "#FFFFFF"]];
  for (const [lit, dim, mute, ground, step, mark, act, hi, onAct] of sets) {
    for (const bg of [ground, step]) for (const ink of [lit, dim, mute, act]) assert.ok(cr(ink, bg) >= 7, `${ink} on ${bg}: ${cr(ink, bg).toFixed(2)}`);
    for (const c of [act, hi]) { assert.ok(cr(c, ground) >= 7, `${c} on ${ground}`); assert.ok(cr(onAct, c) >= 7, `${onAct} on ${c}`); }
    assert.ok(cr(mark, ground) >= 3, `mark ${mark} on ${ground}`);
  }
  // the yellow is the convention's own (Windows' and the browsers' forced-colours LinkText), and --act and --hl exist only under 고대비
  assert.equal(p("hc-yellow").toUpperCase(), "#FFFF00");
  assert.equal((TOKENS.match(/--act:/g) || []).length, 2);
});
test("dark is the first visit; a chosen theme is stored and set before the first paint", () => {
  assert.match(src("index.html"), /localStorage\.getItem\("ypl-theme"\)[\s\S]*?t==="light"/);
  // anything but a stored "light" or "system" opens dark; "system" follows the device, before the first paint too (고대비 is its own toggle)
  assert.match(src("src/App.jsx"), /t==="light"\|\|t==="system"\?t:"dark"/);
  assert.match(src("index.html"), /t==="system"\)t=matchMedia\("\(prefers-color-scheme: light\)"\)/);
});
test("no word is under 12px, in the site or in a battle", () => {
  const small = ALL.filter(d => d.prop === "font-size" && pxs(d.value).some(px => px < 12)).map(keyOf);
  assert.deepEqual(small, []);
});
test("reduced motion is respected", () => {
  assert.match(TOKENS, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(src("src/components/common/motion.js"), /prefers-reduced-motion/);
});
test("the body sets the type: keep-all, no faked faces, tabular digits", () => {
  const body = /\nbody \{([\s\S]*?)\n\}/.exec(TOKENS)[1];
  for (const rule of [/word-break: keep-all/, /font-synthesis: none/, /font-variant-numeric: tabular-nums/]) assert.match(body, rule);
});
test("the touch floor raises a control but never lowers a field or a row", () => {
  const floor = DECLS.filter(d => d.file === C && d.prop === "min-height" && d.value === "var(--h-control)" && d.sel.includes(".ypl button"));
  assert.ok(floor.length > 0, "the touch floor is still there");
  assert.deepEqual(floor.filter(d => !d.sel.startsWith(":where(")).map(keyOf), [], "the floor's height must carry no weight (:where)");
});

// ---------- motion ----------
test("scripted animations move transform and opacity only", () => {
  const hits = SRC.flatMap(f => [...read(f).matchAll(/\.animate\(\s*\[[^\]]*\]/g)].filter(([m]) => /\b(filter|clipPath|backgroundPosition|boxShadow|width|height)\s*:/.test(m)).map(([m]) => `${rel(f)}: ${m.slice(0, 80)}`));
  assert.deepEqual(hits, [], "move it by transform and opacity, or give it a still picture to move");
});
test("css keyframes move transform and opacity only", () => {
  const css = CSS.filter(f => !STAGE.includes(f)).map(f => read(join(STYLES, f))).join("\n");
  const blocks = [...css.matchAll(/@keyframes ([\w-]+) \{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)].map(([, name, body]) => ({ name, props: [...body.matchAll(/([\w-]+)\s*:/g)].map(m => m[1]) }));
  assert.ok(blocks.length >= 3);
  assert.deepEqual(blocks.filter(b => b.props.some(p => !["transform", "opacity"].includes(p))).map(b => `${b.name}: ${b.props}`), []);
});
// A button's own transition list replaces the global one (tokens.css, press and hover), so it has to carry the press itself or the
// press snaps. Only a selector that names the button element can be checked here; a class that sits on a button cannot be told from CSS.
test("a button's own transition keeps the press: scale at --move-press", () => {
  const subject = sel => sel.split(",").some(part => /(^|[\s>+~])button(?![\w-])[^\s>+~]*$/.test(part.trim()));
  const hits = DECLS.filter(d => d.prop === "transition" && d.value !== "none" && subject(d.sel) && !/\bscale var\(--move-press\)/.test(d.value));
  assert.deepEqual(hits.map(keyOf), []);
});

// ---------- voice ----------
test("a sentence ends with a period wherever it stands: headline, empty state, error or toast", () => {
  const close = /(니다|세요|에요|예요|해요|돼요|네요)\s*$/;
  const hits = SRC.flatMap(f => read(f).split("\n").flatMap((l, i) => /^\s*(\/\/|\/?\*)/.test(l) ? []
    : [...l.matchAll(/"([^"\n]*[가-힣][^"\n]*)"|`([^`\n]*[가-힣][^`\n]*)`|>([^<>{}\n]*[가-힣][^<>{}\n]*)</g)]
      .map(m => m[1] ?? m[2] ?? m[3]).filter(t => close.test(t)).map(t => `${rel(f)}:${i + 1}: ${t}`)));
  assert.deepEqual(hits, [], "end it with a period");
});
test("Korean copy has no middle dot separators", () => {
  const hits = SRC.flatMap(f => read(f).split("\n").map((l, i) => ({ l, at: `${rel(f)}:${i + 1}` })))
    .filter(({ l }) => l.includes("·") && !/^\s*(\/\/|\/?\*)/.test(l) && !/\/[^/\n]*·[^/\n]*\/[gimsuy]*/.test(l)); // a regex that strips dots is fine
  assert.deepEqual(hits.map(h => h.at), []);
});
test("no middle-dot list separator in Japanese copy", () => {
  const ja = JSON.parse(src("src/i18n/ja.json"));
  const hits = Object.entries(ja).filter(([, v]) => typeof v === "string" && v.includes("・")).map(([k]) => k);
  assert.deepEqual(hits, [], "use 、 instead of ・ in Japanese lists");
});
// The site's own words, the strings in its source, never what people write in it (Made by people).
const COPY = SRC.flatMap(f => read(f).split("\n").map((l, i) => ({ l, at: `${rel(f)}:${i + 1}` })))
  .filter(({ l }) => !/^\s*(\/\/|\/?\*)/.test(l)).map(({ l, at }) => ({ at, t: l.replace(/\/\/.*$|\/\*.*?\*\//g, "") }));
test("no emoji in the site's own words", () => {
  assert.deepEqual(COPY.filter(({ t }) => /\p{Extended_Pictographic}/u.test(t.replace(/[©®™↗→←↑↓✓×]/g, ""))).map(h => h.at), []);
});
test("no sales words or AI prose tells a machine reaches for", () => {
  const words = /혁신적|획기적|놀라운|탁월한|포괄적|심층적|주목할|패러다임|특별한 경험|새로운 차원|완벽한|손쉽게|간편하게|한눈에|지금 바로|만나보세요|경험하세요|여정|당신을 위한|모든 것을 한 곳에|단순한 [가-힣]+(이|가) 아니라|가 아닙니다\. .*입니다|무엇이든 물어보세요|AI 검수|읽는 데 \d+분|환영합니다|함께해요|함께하세요|다양한|최고의|강력한|스마트한|원활한|효율적인|최적의|다채로운|언제 어디서나|누구나 쉽게|놓치지 마세요|즐겨 ?보세요|즐기세요|자세히 보기|더 알아보기|준비 중인 기능/;
  assert.deepEqual(COPY.filter(({ t }) => words.test(t)).map(h => `${h.at}: ${words.exec(h.t)[0]}`), []);
});
test("no raw markdown bold (**...**) or em dashes in the site's own strings", () => {
  const hits = COPY.filter(({ t }) => /"[^"\n]*(\*\*[^*\n]+\*\*|—)[^"\n]*"|`[^`\n]*(\*\*[^`\n]+\*\*|—)[^`\n]*`/.test(t));
  assert.deepEqual(hits.map(h => h.at), []);
});
test("no exclamation marks in i18n Korean keys and consistent 포켓몬 센터 연세점 spacing", () => {
  const enKeys = Object.keys(JSON.parse(src("src/i18n/en.json")));
  assert.deepEqual(enKeys.filter(k => /[가-힣a-zA-Z0-9]\s*!/.test(k)), [], "no exclamation marks in site copy");
  const badSpace = ["index.html", ...SRC.map(rel)].filter(f => src(f).includes("포켓몬센터"));
  assert.deepEqual(badSpace, [], "write 포켓몬 센터 연세점, with the space");
});
test("no stock English keys and no placeholder people", () => {
  const words = /["'`>]\s*(Welcome|Get started|Learn more|Dashboard|Coming soon|Read more|Sign up now)\b|홍길동|John Doe|Jane Doe|[Ll]orem ipsum/;
  assert.deepEqual(COPY.filter(({ t }) => words.test(t)).map(h => `${h.at}: ${words.exec(h.t)[0]}`), []);
});

// ---------- shared parts ----------
test("the middle is measured by ink: text from the font's baseline, a sprite from its own pixels", () => {
  assert.match(TOKENS, /ascent-override: 97%; descent-override: 25%;/, "without it text rides above the middle of its box");
  assert.match(src("src/main.jsx"), /centreInk\(e\.target\)/, "every sprite stands on its ink");
});
test("every sheet closes the same way: the X is not tied to a title", () => {
  assert.doesNotMatch(src("src/components/common/Modal.jsx"), /title !== undefined && <>\s*<button type="button" className="modal-x/);
});
test("a generation is written one way: 1대, never 초대", async () => {
  const { generationText } = await import("../src/services/seasonLabel.js");
  assert.equal(generationText("초대"), "1대");
  assert.equal(generationText("초대 챔피언"), "1대");
  assert.equal(generationText("6대 챔피언"), "6대");
  for (const f of ["src/pages/TitlesPage.jsx", "src/pages/ChampionsPage.jsx", "src/pages/RecordsPage.jsx"])
    assert.match(src(f), /generationText/, `${f} shows generations through generationText`);
});
test("one button: every button that is a button comes from Button.jsx", () => {
  const hits = SRC.filter(f => !f.endsWith("Button.jsx")).flatMap(f => [...read(f).matchAll(/className=["{][^>\n]*\b(ypl-btn|btn-primary|btn-ghost|btn-danger)\b/g)].map(m => `${rel(f)}: ${m[1]}`));
  assert.deepEqual(hits, []);
});
test("a switch is the one .sw, a span inside its key", () => {
  // the switch itself as a button takes a phone's 44 minimum and stands 52 by 44 with its square at the top (the sound sheet, 2026-11-22)
  const hits = SRC.flatMap(f => [...read(f).matchAll(/<(\w+)[^<>]*className=\{"sw"/g)].filter(m => m[1] !== "span").map(() => rel(f)));
  assert.deepEqual(hits, []);
  assert.ok(SRC.some(f => /<span className=\{"sw"/.test(read(f))));
});
