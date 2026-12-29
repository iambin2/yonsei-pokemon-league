// A move key stands on its type's key colour let down into the page's ground (battle.css, "choices"): on all 18 its words keep 7 to 1 lit and
// 4.5 while the deck waits, and a weak matchup (--dim) 4.5, in both themes. A strong one is the ground's colour on the lit one.
// A set's move (.bt-cmove) is filled with its type's own key colour (--bt-key-*), and its white words keep 5 to 1 on all 18
// (DESIGN.md "What must not break").
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = f => readFileSync(new URL(`../src/styles/${f}`, import.meta.url), "utf8");
const battle = css("battle.css"), tokens = css("tokens.css");
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, share, b) => a.map((v, i) => v * share + b[i] * (1 - share));
const light = c => c.map(v => v / 255).map(v => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const token = (sheet, name) => rgb(sheet.match(new RegExp(`--${name}: (#[0-9A-F]{6})`, "i"))[1]);

test("a move key's words read on both grounds, lit and waiting", () => {
  const wait = Number(battle.match(/\.locked :is\(\.bt-move, [^{]*\{ opacity: ([.\d]+); \}/)?.[1]);
  assert.ok(wait > 0, "the waiting deck's opacity");
  const white = [255, 255, 255], navy = token(tokens, "navy");
  const fills = [battle.match(/\n\.bt-move, \.bt-target \{ --fill: (\d+)%/), battle.match(/\[data-theme="light"\] \.bt-move \{ --fill: (\d+)%/)].map(m => Number(m[1]) / 100);
  const keys = [...battle.matchAll(/--bt-key-([a-z]+): (#[0-9A-F]{6})/gi)];
  assert.equal(keys.length, 18);
  for (const [theme, lit, ground, fill, dim] of [["dark", white, token(tokens, "navy-0"), fills[0], token(tokens, "mist")], ["light", navy, white, fills[1], token(tokens, "slate")]])
    for (const [, type, hex] of keys) {
      const key = mix(rgb(hex), fill, ground), rest = c => mix(c, wait, ground), at = (name, got, least) => assert.ok(got >= least, `${theme} ${type} ${name}: ${got.toFixed(2)}`);
      at("lit", ratio(lit, key), 7); at("waiting", ratio(rest(lit), rest(key)), 4.5); at("matchup", ratio(dim, key), 4.5);
    }
});

test("a set's move reads on every type's key colour", () => {
  const types = [...new Set([...tokens.matchAll(/--type-([a-z]+): #[0-9A-F]{6}/gi)].map(m => m[1]))].filter(t => battle.includes(`--bt-key-${t}:`));
  assert.equal(types.length, 18);
  for (const type of types) {
    assert.match(battle, type === "normal" ? /--k: var\(--bt-key-normal\)/ : new RegExp(`\\.type-${type} \\{ --k: var\\(--bt-key-${type}\\); \\}`));
    const got = ratio([255, 255, 255], token(battle, `bt-key-${type}`));
    assert.ok(got >= 4.995, `${type}: ${got.toFixed(2)}`);
  }
});
