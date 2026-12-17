import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { POOLS, TRACK_TITLES, pickTrack } from "../src/pages/battle/music.js";
import { LENGTH } from "../src/pages/battle/musicMeta.js";

const musicDir = new URL("../public/music/", import.meta.url);
const src = f => readFileSync(new URL(f, import.meta.url), "utf8");

test("every pool track exists in musicMeta, public/music, and TRACK_TITLES", () => {
  const poolKeys = new Set(Object.values(POOLS).flat());
  for (const key of poolKeys) {
    assert.ok(LENGTH[key] > 0, `musicMeta missing positive LENGTH for ${key}`);
    assert.ok(existsSync(new URL(`${key}.m4a`, musicDir)), `public/music/${key}.m4a missing`);
    const title = TRACK_TITLES[key];
    assert.ok(title && title.ko && title.en && title.ja, `TRACK_TITLES incomplete for ${key}`);
  }
});

test("public/music holds no orphaned tracks", () => {
  const poolKeys = new Set(Object.values(POOLS).flat());
  const files = readdirSync(musicDir).filter(f => f.endsWith(".m4a"));
  assert.ok(files.length >= 46);
  for (const file of files) {
    const key = file.replace(/\.m4a$/, "");
    assert.ok(poolKeys.has(key), `orphaned music file: ${file}`);
  }
});

test("battle and lobby pools offer wide mainline variety", () => {
  assert.ok(POOLS.lobby.length >= 2);
  assert.ok(POOLS.battle.length >= 40);
  assert.ok(POOLS["wt-final"].length >= 8);
});

test("pickTrack never repeats the immediately previous track when pool has 2+ entries", () => {
  const pool = POOLS.lobby;
  let prev = pool[0];
  for (let i = 0; i < 100; i++) {
    const next = pickTrack(pool, [prev]);
    assert.notEqual(next, prev);
    prev = next;
  }
});

test("last-pokemon heat switching is completely removed", () => {
  const musicSrc = src("../src/pages/battle/music.js");
  const pageSrc = src("../src/pages/BattlePage.jsx");
  assert.equal(musicSrc.includes("battle-heat"), false);
  assert.equal(musicSrc.includes("switchHeat"), false);
  assert.equal(pageSrc.includes("battle-heat"), false);
  assert.equal(pageSrc.includes("const heat ="), false);
});
