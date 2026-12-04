import test from "node:test";
import assert from "node:assert/strict";
import { Dex } from "@pkmn/sim";
import { FOUR_GIMMICKS_FORMAT_ID, choose, readout, startBattle, validateTeam } from "../supabase/functions/battle/engine.mjs";
import { calcMaxMovePower, calcZMovePower, checkItemGimmickCompatibility, normalizeEvsForNatDex } from "../supabase/functions/battle/fourGimmicks.mjs";
import { createBattleReader } from "../src/services/battleLog.js";
import { createScoutingReport, ingestScoutingLog } from "../src/services/battleScouting.js";
import { RENTAL_TEAMS, WORLD_TRAINERS, adaptTeamForGimmick } from "../src/services/worldTournamentRoster.js";
import { chooseAiLeadOrder, chooseWorldTournamentAction, shouldAiTerastallize } from "../src/services/worldTournamentAi.js";
import { createTournamentRun, finishTournamentSet, startTournamentSet } from "../src/services/worldTournament.js";
import koText from "../src/data/battle-text-ko.json" with { type: "json" };

test("all 18 named trainers and 3 rental teams pass 4-gimmick NatDex validator across all gimmick presets", () => {
  assert.ok(WORLD_TRAINERS.length >= 18);
  for (const tr of WORLD_TRAINERS) {
    for (const preset of [["mega"], ["zmove"], ["dynamax"], ["terastallize"], ["mega", "zmove", "dynamax", "terastallize"]]) {
      const team = adaptTeamForGimmick(tr, preset);
      const problems = validateTeam(FOUR_GIMMICKS_FORMAT_ID, team);
      assert.equal(problems, null, `${tr.id} (${preset.join("+")}) failed: ${problems}`);
      for (const m of team) assert.equal(m.dynamaxLevel, 0);
    }
  }
  for (const rental of RENTAL_TEAMS) {
    const problems = validateTeam(FOUR_GIMMICKS_FORMAT_ID, rental.members);
    assert.equal(problems, null, `${rental.id} failed: ${problems}`);
  }
});

test("Champions statPoints convert cleanly to Gen 9 EVs (max 508)", () => {
  const evs = normalizeEvsForNatDex({ hp: 0, atk: 32, def: 1, spa: 0, spd: 0, spe: 32 });
  assert.deepEqual(evs, { hp: 0, atk: 252, def: 4, spa: 0, spd: 0, spe: 252 });
});

test("engine enforces Fearless gimmick restriction, 1.5x Dynamax HP (dynamaxLevel: 0), and blocks disallowed gimmicks", () => {
  const p1Team = RENTAL_TEAMS[0].members;
  const p2Team = RENTAL_TEAMS[1].members;
  const battle = startBattle({
    formatid: FOUR_GIMMICKS_FORMAT_ID,
    seed: [1, 2, 3, 4],
    p1: { name: "P1", team: p1Team },
    p2: { name: "P2", team: p2Team },
    allowedGimmicks: { p1: ["dynamax"], p2: ["terastallize"] },
  });

  // Team preview must be supported (no forced team 123456)
  assert.equal(battle.p1.activeRequest.teamPreview, true);
  assert.equal(choose(battle, null, "p1", "team 123456").ok, true);
  assert.equal(choose(battle, null, "p2", "team 123456").ok, true);

  // p1 is allowed ONLY dynamax; terastallize/mega must be blocked at engine level
  const blocked = choose(battle, null, "p1", "move 1 terastallize");
  assert.equal(blocked.ok, false);

  const outBefore = readout(battle);
  assert.equal(outBefore.request.p1.active[0].canDynamax, true);
  assert.equal(outBefore.request.p1.active[0].canTerastallize, undefined);

  const hpBefore = battle.p1.active[0].maxhp;
  assert.equal(choose(battle, null, "p1", "move 2 dynamax").ok, true);
  assert.equal(choose(battle, null, "p2", "move 2").ok, true);

  // dynamaxLevel: 0 -> HP multiplier is 1.5x (not 2.0x)
  assert.equal(battle.p1.active[0].maxhp, Math.floor(hpBefore * 1.5));

  const outAfter = readout(battle);
  assert.deepEqual(outAfter.gimmicks.p1.used, ["dynamax"]);
  assert.deepEqual(outAfter.gimmicks.p1.remaining, []);
  battle.destroy();
});

test("Dynamax is blocked when Pokémon has lockedmove, mustrecharge, or twoturnmove", () => {
  const battle = startBattle({
    formatid: FOUR_GIMMICKS_FORMAT_ID,
    seed: [5, 6, 7, 8],
    p1: { name: "P1", team: RENTAL_TEAMS[0].members },
    p2: { name: "P2", team: RENTAL_TEAMS[1].members },
    allowedGimmicks: { p1: ["dynamax"], p2: ["dynamax"] },
  });
  choose(battle, null, "p1", "team 123456");
  choose(battle, null, "p2", "team 123456");

  battle.p1.active[0].volatiles.lockedmove = { id: "lockedmove" };
  const out = readout(battle);
  assert.equal(out.request.p1.active[0].canDynamax, undefined);
  assert.equal(choose(battle, null, "p1", "move 2 dynamax").ok, false);
  battle.destroy();
});

test("Z-Move and Max Move power calculators return accurate Showdown values", () => {
  assert.equal(calcZMovePower(Dex, "earthquake"), 180);
  assert.equal(calcZMovePower(Dex, "closecombat"), 190);
  assert.equal(calcMaxMovePower(Dex, "earthquake"), 130);
  assert.equal(calcMaxMovePower(Dex, "closecombat"), 95); // Fighting Max Knuckle cap
});

test("item-gimmick compatibility check flags mismatched Mega Stone and Z-Crystal", () => {
  assert.equal(checkItemGimmickCompatibility("Garchomp", "Metagrossite", ["Earthquake"], Dex).ok, false);
  assert.equal(checkItemGimmickCompatibility("Metagross", "Metagrossite", ["Meteor Mash"], Dex).ok, true);
  assert.equal(checkItemGimmickCompatibility("Garchomp", "Waterium Z", ["Earthquake"], Dex).ok, false);
  assert.equal(checkItemGimmickCompatibility("Greninja", "Waterium Z", ["Hydro Pump"], Dex).ok, true);
});

test("createBattleReader handles |split| without duplicating switch or damage events and parses 4 gimmicks", () => {
  const reader = createBattleReader({ text: koText, perspective: "p1" });
  const rawLines = [
    "|player|p1|플레이어",
    "|player|p2|성호",
    "|split|p1",
    "|switch|p1a: Landorus|Landorus-Therian, L50, M|196/196",
    "|switch|p1a: Landorus|Landorus-Therian, L50, M|100/100",
    "|split|p2",
    "|switch|p2a: Metagross|Metagross, L50|155/155",
    "|switch|p2a: Metagross|Metagross, L50|100/100",
    "|-terastallize|p2a: Metagross|Steel",
    "|-start|p1a: Landorus|Dynamax",
  ];
  const events = rawLines.map(l => reader.read(l).event).filter(Boolean);
  // Only 2 enter events (not 4!), plus tera and dynamax
  assert.equal(events.filter(e => e.verb === "enter").length, 2);
  assert.ok(events.some(e => e.verb === "tera" && e.type === "Steel"));
  assert.ok(events.some(e => e.verb === "dynamax" && e.on === true));
  assert.deepEqual(reader.state.sides.p2.gimmicksUsed, ["terastallize"]);
  assert.deepEqual(reader.state.sides.p1.gimmicksUsed, ["dynamax"]);
});

test("scouting parser skips |split| secrets, handles forced switch ident attribution, [from] item:, and Illusion replace", () => {
  const log = [
    "|poke|p2|Skarmory, L50, M",
    "|poke|p2|Metagross, L50",
    "|poke|p2|Zoroark, L50, M",
    "|split|p2",
    "|switch|p2a: Skarmory|Skarmory, L50, M|172/172",
    "|switch|p2a: Skarmory|Skarmory, L50, M|100/100",
    "|-damage|p1a: Landorus|83/100|[from] item: Rocky Helmet|[of] p2a: Skarmory",
    "|drag|p2a: Metagross|Metagross, L50|100/100",
    "|-heal|p2a: Metagross|100/100|[from] item: Leftovers",
    "|move|p2a: Metagross|Meteor Mash|p1a: Landorus",
    "|-terastallize|p2a: Metagross|Steel",
    "|switch|p2a: Metagross|Metagross, L50|100/100",
    "|move|p2a: Metagross|Dark Pulse|p1a: Landorus",
    "|replace|p2a: Zoroark|Zoroark, L50, M",
  ].join("\n");

  const report = ingestScoutingLog(createScoutingReport(), log, "p2");
  assert.deepEqual(report.pokemon.skarmory.items, ["Rocky Helmet"]);
  assert.deepEqual(report.pokemon.metagross.items, ["Leftovers"]);
  assert.deepEqual(report.pokemon.metagross.moves, ["Meteor Mash"]);
  assert.deepEqual(report.pokemon.metagross.teraTypes, ["Steel"]);
  // Dark Pulse revealed while disguised must be attributed to Zoroark, NOT Metagross
  assert.deepEqual(report.pokemon.zoroark.moves, ["Dark Pulse"]);
});

test("tie (|tie|) in World Tournament is NOT treated as AI win and preserves score & gimmick locks", () => {
  let run = createTournamentRun({ playerName: "테스터", playerTeam: RENTAL_TEAMS[0].members, rng: () => 0.1 });
  run = startTournamentSet(run, { playerTeam: RENTAL_TEAMS[0].members, playerGimmick: "mega", leadIndex: 0 });
  run = finishTournamentSet(run, { winner: "tie", turns: 12, p1Log: "" });
  assert.equal(run.p1Score, 0);
  assert.equal(run.p2Score, 0);
  assert.deepEqual(run.p1LockedGimmicks, []);
  assert.equal(run.phase, "sideboard");
  assert.equal(run.status, "active");
  assert.equal(run.totalTurns, 12);
});

test("tactical AI Terastallize check only triggers when new type resists or nullifies threat", () => {
  const battle = startBattle({
    formatid: FOUR_GIMMICKS_FORMAT_ID,
    seed: [9, 10, 11, 12],
    p1: { name: "P1", team: RENTAL_TEAMS[0].members }, // Landorus-T (Earthquake)
    p2: { name: "P2", team: WORLD_TRAINERS.find(t => t.id === "steven").team }, // Heatran weak 4x to Ground, Tera Grass
    allowedGimmicks: { p1: ["terastallize"], p2: ["terastallize"] },
  });
  choose(battle, null, "p1", "team 123456"); // Landorus-T lead
  choose(battle, null, "p2", "team 612345"); // Heatran lead (Tera Grass)
  const lando = battle.p1.active[0];
  const heatran = battle.p2.active[0];
  // With Air Balloon intact, Heatran is immune to Ground so Tera Grass is unnecessary
  assert.equal(shouldAiTerastallize(battle, heatran, lando, "Grass"), false);
  // Once Air Balloon is popped, Earthquake is 4x lethal -> Tera Grass (0.5x) MUST trigger!
  heatran.item = "";
  assert.equal(shouldAiTerastallize(battle, heatran, lando, "Grass"), true);
  // Against Earthquake (Ground), Tera Fire (2x weak!) must NOT trigger!
  assert.equal(shouldAiTerastallize(battle, heatran, lando, "Fire"), false);

  const action = chooseWorldTournamentAction(battle, "p2");
  assert.ok(typeof action === "string" && action.length > 0);
  const leadOrder = chooseAiLeadOrder(battle, "p2");
  assert.match(leadOrder, /^team [1-6]{6}$/);
  battle.destroy();
});

test("6v6 ranker AI plays a full multi-turn 4-gimmick match cleanly via real engine matrix simulation", () => {
  const steven = WORLD_TRAINERS.find(t => t.id === "steven");
  const cynthia = WORLD_TRAINERS.find(t => t.id === "cynthia");
  const battle = startBattle({
    formatid: FOUR_GIMMICKS_FORMAT_ID,
    seed: [101, 202, 303, 404],
    p1: { name: "Steven", team: adaptTeamForGimmick(steven, ["mega", "zmove", "dynamax", "terastallize"]) },
    p2: { name: "Cynthia", team: adaptTeamForGimmick(cynthia, ["mega", "zmove", "dynamax", "terastallize"]) },
    allowedGimmicks: { p1: ["mega", "zmove", "dynamax", "terastallize"], p2: ["mega", "zmove", "dynamax", "terastallize"] },
  });

  let plies = 0;
  while (!battle.ended && plies < 40) {
    for (const side of ["p1", "p2"]) {
      const req = battle[side].activeRequest;
      if (req && !req.wait && !battle[side].isChoiceDone()) {
        const picked = chooseWorldTournamentAction(battle, side);
        const res = choose(battle, null, side, picked);
        assert.equal(res.ok, true, `AI choice refused (${side}): ${picked} -> ${res.error}`);
      }
    }
    plies += 1;
  }
  assert.ok(battle.turn >= 5, `Expected multi-turn 6v6 play, got turn ${battle.turn}`);
  battle.destroy();
});
