// A move's key is its type's own key colour (--bt-key-*, battle.css): all 18 stand 3 to 1 or more off the battle's dark ground, and their white
// words keep 4.5 to 1 at rest, under a pointer, pressed and while they wait (DESIGN.md "Emphasis", docs/design/BATTLE.md "Choices").
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = f => readFileSync(new URL(`../src/styles/${f}`, import.meta.url), "utf8");
const battle = css("battle.css"), tokens = css("tokens.css");
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, share, b) => a.map((v, i) => v * share / 100 + b[i] * (1 - share / 100));
const light = c => c.map(v => v / 255).map(v => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const token = name => rgb(battle.match(new RegExp(`--bt-${name}: (#[0-9A-F]{6})`, "i"))[1]);
const share = pattern => { const m = battle.match(pattern); assert.ok(m, String(pattern)); return Number(m[1]); };

test("a move key and its white words read on every type, in every state", () => {
  const ink = token("ink-deep"), wait = token("wait"), white = [255, 255, 255];
  const hover = share(/\.bt-move:hover:not\(:disabled\) \{ background: color-mix\(in srgb, var\(--k\) (\d+)%, var\(--white\)\)/);
  const pressed = share(/\.bt-move:active[^{]*\{ background: color-mix\(in srgb, var\(--k\) (\d+)%, var\(--bt-ink-deep\)\)/);
  const waiting = share(/\.locked \.bt-move:not\(\.on\) \{ background: color-mix\(in srgb, var\(--k\) (\d+)%, var\(--bt-wait\)\)/);
  const words = share(/\.locked \.bt-move:not\(\.on\) \{[^}]*color: color-mix\(in srgb, var\(--white\) (\d+)%, transparent\)/);
  const types = [...new Set([...tokens.matchAll(/--type-([a-z]+): #[0-9A-F]{6}/gi)].map(m => m[1]))].filter(t => battle.includes(`--bt-key-${t}:`));
  assert.equal(types.length, 18);
  for (const type of types) {
    const key = token(`key-${type}`), sunk = mix(key, waiting, wait);
    assert.match(battle, type === "normal" ? /--k: var\(--bt-key-normal\)/ : new RegExp(`\\.type-${type} \\{ --k: var\\(--bt-key-${type}\\); \\}`));
    const at = { "off the ground": [ratio(key, ink), 3], "at rest": [ratio(white, key), 5], "under a pointer": [ratio(white, mix(key, hover, white)), 4.5],
      pressed: [ratio(white, mix(key, pressed, ink)), 4.5], waiting: [ratio(mix(white, words, sunk), sunk), 4.5] };
    for (const [state, [got, least]] of Object.entries(at)) assert.ok(got >= least - .005, `${type} ${state}: ${got.toFixed(2)}`);
  }
});
