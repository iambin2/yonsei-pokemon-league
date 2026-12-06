// The battle's sound (DESIGN.md "Battle", Sound): every sound the stage names exists, every type lands with its own sound, and every
// verb a move's script uses makes a sound, through its drawing, its gesture or the event it sets.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LIBRARY, VERB_SOUNDS, EVENT_VERBS, TYPE_HIT } from "../src/pages/battle/sfx.js";

const read = f => readFileSync(new URL(`../src/pages/battle/${f}`, import.meta.url), "utf8");
const TYPES = ["normal", "fire", "water", "electric", "grass", "ice", "fighting", "poison", "ground", "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel", "fairy"];

test("every named sound is in the library", () => {
  const files = ["stageFx.js", "moveFx.js", "Stage.jsx", "sfx.js", "../BattlePage.jsx"].map(read).join("\n");
  const named = [...files.matchAll(/\bsfx\(\s*"([A-Za-z_]+)"/g)].map(m => m[1]);
  assert.ok(named.length > 40);
  const extra = [
    ...Object.values(VERB_SOUNDS),
    "st_brn", "st_par", "st_psn", "st_slp", "st_frz",
    "rain", "sun", "sand", "snow",
    "win", "lose", "draw", "lowHp",
    "megaStart", "megaEnd", "teraStart", "teraEnd", "dynamaxStart", "dynamaxEnd", "zMoveStart", "zMoveEnd",
  ];
  for (const n of [...named, ...extra]) assert.ok(LIBRARY[n], `no sound "${n}"`);
});

test("every type lands with its own sound", () => {
  for (const t of TYPES) assert.equal(typeof TYPE_HIT[t], "function", t);
});

test("every verb of every move sounds", () => {
  const src = read("moveFx.js");
  const loud = /\b(charge|aura|lunge|fly|stream|fallOn|beamStrip|boltStrip|slashStrip|pathStrip|orbs|quake|heal|boost|ailment|sway|morph|leave|gatherUp|underneath|dropOnto|sfx)\(|\bD\.\w+\(/;
  const bodies = Object.fromEntries(src.split(/\n {2}D\.(\w+) = /).slice(1).reduce((out, part, i, all) => (i % 2 ? out : [...out, [part, all[i + 1].split(/\n {2}(?:D\.|const \w+ = \(|function |\/\/ |\/\*)/)[0]]]), []));
  const moves = JSON.parse(readFileSync(new URL("../src/data/move-fx.json", import.meta.url), "utf8"));
  const verbs = new Set(Object.values(moves).flatMap(s => s.split(" then ").map(p => p.trim().split(/\s+/)[0])));
  for (const v of verbs) {
    assert.ok(bodies[v] !== undefined, `verb "${v}" is not drawn`);
    assert.ok(loud.test(bodies[v]) || VERB_SOUNDS[v] || EVENT_VERBS.includes(v), `verb "${v}" makes no sound`);
  }
});

test("every clip a sound plays is in the sprite, and the sprite holds no clip nothing plays", async () => {
  const { CLIPS } = await import("../src/pages/battle/sfx.js");
  const src = read("sfx.js");
  const used = new Set([
    ...[...src.matchAll(/\bS\(c, t, "([A-Za-z0-9_]+)"/g)].map(m => m[1]),
    ...[...src.matchAll(/["'](t_[a-z]+|tick|tickHi|lightScreen|auroraVeil|reflect|tElec|tGrass|tMisty|tPsychic|beam)["']/g)].map(m => m[1]),
  ]);
  for (const id of used) {
    assert.ok(CLIPS[id] && CLIPS[id].length > 0, `no clip "${id}"`);
    for (const [off, len] of CLIPS[id]) {
      assert.ok(off >= 0 && len > 0, `invalid clip range for "${id}"`);
    }
  }
  for (const id of Object.keys(CLIPS)) assert.ok(used.has(id), `clip "${id}" is never played`);
});

test("a lead cries its own cry on the team preview's court", () => {
  assert.match(read("Stage.jsx"), /fx\.enter\(ref\.current, slotKey\("p1", slot\), \{ ball, cry: ball && res \? \(\) => cry\(cryKey\(res, sp\)\) : null \}\)/);
  assert.match(read("Sets.jsx"), /<LobbyStage ball res=\{res\}/);
});
