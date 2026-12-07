// The battle's three layouts (docs/superpowers/specs/2026-11-30-battle-layout-reform-design.md, 7): the window's shape decides,
// both its width and its height, and the information column opens on the tab the one looking needs first
import test from "node:test";
import assert from "node:assert/strict";
import { layoutOf, firstInfoTab, showCastLog } from "../src/pages/battle/layout.js";

test("a phone held upright is tall, on its side short, a desktop wide", () => {
  assert.equal(layoutOf(390, 844), "tall");
  assert.equal(layoutOf(360, 740), "tall");
  assert.equal(layoutOf(859, 900), "tall");
  assert.equal(layoutOf(844, 390), "short");
  assert.equal(layoutOf(667, 375), "short");
  assert.equal(layoutOf(1440, 900), "wide");
  assert.equal(layoutOf(1024, 768), "wide");
});

test("a low window is short whatever its width, and only when it lies on its side", () => {
  assert.equal(layoutOf(932, 430), "short");
  assert.equal(layoutOf(1280, 600), "short");
  assert.equal(layoutOf(1366, 679), "short");
  assert.equal(layoutOf(1280, 680), "wide");
  assert.equal(layoutOf(1280, 720), "wide");
  assert.equal(layoutOf(680, 679), "short");
  assert.equal(layoutOf(500, 679), "tall");
  assert.equal(layoutOf(679, 679), "tall");
});

test("a seated player reads the foe first; a watcher, a replay and a full screen read the log", () => {
  assert.equal(firstInfoTab({ seated: true, ended: false, theater: false }), "foe");
  assert.equal(firstInfoTab({ seated: false, ended: false, theater: false }), "log");
  assert.equal(firstInfoTab({ seated: true, ended: true, theater: false }), "log");
  assert.equal(firstInfoTab({ seated: true, ended: false, theater: true }), "log");
});

test("spectator log band shows during live narrow play and steps aside when the match ends", () => {
  assert.equal(showCastLog({ cast: true, narrow: true, short: false, started: true, shownEnded: false, endBand: null, streak: false }), true);
  assert.equal(showCastLog({ cast: true, narrow: true, short: false, started: true, shownEnded: false, endBand: null, streak: true }), true);
  assert.equal(showCastLog({ cast: true, narrow: true, short: true, started: true, shownEnded: false, endBand: null, streak: false }), true);

  assert.equal(showCastLog({ cast: true, narrow: true, short: false, started: true, shownEnded: true, endBand: null, streak: true }), false);
  assert.equal(showCastLog({ cast: true, narrow: true, short: false, started: true, shownEnded: true, endBand: { title: "승리" }, streak: false }), false);
  assert.equal(showCastLog({ cast: true, narrow: true, short: false, started: true, shownEnded: true, endBand: null, streak: false }), false);

  assert.equal(showCastLog({ cast: true, narrow: true, short: true, started: true, shownEnded: true, endBand: { title: "승리" }, streak: false }), false);
  assert.equal(showCastLog({ cast: true, narrow: true, short: true, started: true, shownEnded: true, endBand: null, streak: true }), false);

  assert.equal(showCastLog({ cast: true, narrow: true, short: true, started: true, shownEnded: true, endBand: null, streak: false }), true);
  assert.equal(showCastLog({ cast: false, narrow: true, short: true, started: true, shownEnded: true, endBand: null, streak: false }), true);

  assert.equal(showCastLog({ cast: true, narrow: false, short: false, started: true, shownEnded: false, endBand: null, streak: false }), false);
  assert.equal(showCastLog({ cast: true, narrow: false, short: false, started: true, shownEnded: true, endBand: null, streak: false }), false);
});
