// The words on a move's key are white on its type's colour mixed into the stage's ink: all 18 types, at rest and lit, keep 4.5 to 1
// (DESIGN.md "Battle", 2026-12-23: electric and ice read at 3.1 once the mix was one share for every type).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = f => readFileSync(new URL(`../src/styles/${f}`, import.meta.url), "utf8");
const battle = css("battle.css"), tokens = css("tokens.css");
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const light = c => c.map(v => v / 255).map(v => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);

test("white words on every move key keep 4.5 to 1", () => {
  const ink = rgb(battle.match(/--bt-ink-deep: (#[0-9A-F]{6})/i)[1]);
  const types = [...tokens.matchAll(/--type-([a-z]+): (#[0-9A-F]{6})/gi)];
  assert.ok(new Set(types.map(m => m[1])).size >= 18);
  const rules = [...battle.matchAll(/^([^\n{]*\.bt-cmove[^\n{]*)\{ --mix: (\d+)%; --mix-on: (\d+)%; \}/gm)];
  assert.ok(rules.length);
  for (const [, type, hex] of types) {
    const [, , rest, on] = rules.filter(r => !r[1].includes(".type-") || r[1].includes(`.type-${type}`)).at(-1);
    for (const share of [rest, on]) {
      const ratio = 1.05 / (light(rgb(hex).map((v, i) => v * share / 100 + ink[i] * (1 - share / 100))) + .05);
      assert.ok(ratio >= 4.5, `${type} at ${share}%: ${ratio.toFixed(2)}`);
    }
  }
});
