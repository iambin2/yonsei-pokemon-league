import test from "node:test";
import assert from "node:assert/strict";
import { Dex } from "@pkmn/sim";
import { FOUR_GIMMICKS_FORMAT_ID, choose, readout, replay, startBattle, validateTeam } from "../supabase/functions/battle/engine.mjs";
import { calcMaxMovePower, calcZMovePower, checkItemGimmickCompatibility, normalizeEvsForNatDex } from "../supabase/functions/battle/fourGimmicks.mjs";
import { createBattleReader } from "../src/services/battleLog.js";
import { createScoutingReport, ingestScoutingLog } from "../src/services/battleScouting.js";
import { RENTAL_TEAMS, WORLD_TRAINERS, adaptTeamForGimmick, trainerLine } from "../src/services/worldTournamentRoster.js";
import { chooseAiLeadOrder, chooseWorldTournamentAction, shouldAiTerastallize } from "../src/services/worldTournamentAi.js";
import {
  TOURNAMENT_ROUNDS,
  applyReinforcement,
  buildReinforceChoices,
  confirmTournamentDraft,
  confirmTournamentSetup,
  createTournamentRun,
  finishTournamentSet,
  openTournamentSetup,
  pickDraftSlot,
  startTournamentSet,
} from "../src/services/worldTournament.js";
import { CORE_POOL, DRAFT_POOL, buildTournamentDraft } from "../src/services/worldTournamentDraft.js";
import {
  buildDefaultTeamFromPicks,
  buildNatDexDraft,
  getNatDexDraftPool,
  getSpeciesCatalog,
} from "../supabase/functions/battle/natDexDraft.mjs";
import koText from "../src/data/battle-text-ko.json" with { type: "json" };

test("all 30 named trainers (10 per tier) and 3 rental teams pass 4-gimmick NatDex validator across all gimmick presets", () => {
  assert.ok(WORLD_TRAINERS.length >= 30);
  assert.equal(WORLD_TRAINERS.filter(t => t.tier === 1).length, 10);
  assert.equal(WORLD_TRAINERS.filter(t => t.tier === 2).length, 10);
  assert.equal(WORLD_TRAINERS.filter(t => t.tier === 3).length, 10);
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

test("tie (|tie|) in World Tournament is NOT treated as AI win and returns to bracket cleanly", () => {
  let run = createTournamentRun({ playerName: "테스터", playerTeam: RENTAL_TEAMS[0].members, rng: () => 0.1 });
  run = startTournamentSet(run, { playerTeam: RENTAL_TEAMS[0].members, leadIndex: 0 });
  run = finishTournamentSet(run, { winner: "tie", turns: 12, p1Log: "" });
  assert.equal(run.p1Score, 0);
  assert.equal(run.p2Score, 0);
  assert.equal(run.roundIndex, 0);
  assert.equal(run.phase, "bracket");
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

test("DRAFT_POOL 60+ sets all pass gen9ypl4gimmicks validation with dynamaxLevel 0", () => {
  assert.ok(DRAFT_POOL.length >= 60, `Expected 60+ draft pool entries, got ${DRAFT_POOL.length}`);
  for (const mon of DRAFT_POOL) {
    assert.equal(mon.dynamaxLevel, 0, `${mon.species} dynamaxLevel must be 0`);
    const problems = validateTeam(FOUR_GIMMICKS_FORMAT_ID, [mon]);
    assert.equal(problems, null, `${mon.species} failed validation: ${problems}`);
  }
});

test("buildTournamentDraft guarantees Mega slot, Z-Move slot, and zero duplicate species", () => {
  const draft = buildTournamentDraft(() => 0.37);
  assert.equal(draft.length, 6);
  const seen = new Set();
  for (let i = 0; i < 6; i += 1) {
    assert.equal(draft[i].length, 3);
    for (const c of draft[i]) {
      assert.equal(seen.has(c.species), false, `Duplicate species in draft: ${c.species}`);
      seen.add(c.species);
      if (i === 0) assert.equal(checkItemGimmickCompatibility(c.species, c.item, c.moves, Dex).kind, "mega");
      if (i === 1) assert.equal(checkItemGimmickCompatibility(c.species, c.item, c.moves, Dex).kind, "zmove");
    }
  }
});

test("64-player 6-round bracket progresses cleanly with fixed initial 6-mon roster (no scout swap)", () => {
  let run = createTournamentRun({ playerName: "도전자", rng: () => 0.25 });
  assert.equal(run.phase, "draft");
  assert.equal(TOURNAMENT_ROUNDS.length, 6);
  for (let i = 0; i < 6; i += 1) {
    run = pickDraftSlot(run, i, run.draft[i][0].species);
  }
  run = confirmTournamentDraft(run);
  assert.equal(run.phase, "setup");
  const initialSpecies = run.playerTeam.map(m => m.species);
  run = confirmTournamentSetup(run, run.playerTeam);
  assert.equal(run.phase, "bracket");
  assert.equal(run.playerTeam.length, 6);
  assert.equal(validateTeam(FOUR_GIMMICKS_FORMAT_ID, run.playerTeam), null);

  // 64강 -> 32강 -> 16강 -> (8강 결선 보강) -> 8강 -> 4강 -> 결승
  for (let r = 0; r < 6; r += 1) {
    assert.equal(run.roundIndex, r);
    run = startTournamentSet(run);
    assert.deepEqual(run.currentSet.p1Allowed, ["mega", "zmove", "dynamax", "terastallize"]);
    run = finishTournamentSet(run, { winner: "p1", turns: 12 + r, p1Log: "" });
    assert.deepEqual(run.playerTeam.map(m => m.species), initialSpecies);
    if (r < 5) {
      if (r === 2) {
        assert.equal(run.phase, "reinforce");
        assert.equal(run.reinforceChoices.length, 3);
        run = applyReinforcement(run);
      }
      assert.equal(run.phase, "bracket");
      assert.equal(run.roundIndex, r + 1);
      if (r === 0) assert.ok(run.bracket.matches.early.r32[0].b, "32강 상대가 자동 진출해야 한다");
      if (r === 3) assert.ok(run.bracket.matches.finals.sf[0].b, "4강 상대가 자동 진출해야 한다");
      // 라운드 사이 초기 엔트리 세팅 편집(기술/도구/EV)은 가능
      run = openTournamentSetup(run);
      assert.equal(run.phase, "setup");
      run = confirmTournamentSetup(run, run.playerTeam);
      assert.equal(run.phase, "bracket");
    } else {
      assert.equal(run.phase, "result");
      assert.equal(run.status, "won");
      assert.equal(run.history.length, 6);
      assert.equal(run.totalTurns, 12 + 13 + 14 + 15 + 16 + 17);
    }
  }
});

test("natDexDraft provides 400+ legal National Dex species, Mega slot 0, legal defaults, and species catalog", () => {
  const pool = getNatDexDraftPool();
  assert.ok(pool.length >= 400, `Expected 400+ NatDex pool, got ${pool.length}`);
  const draft = buildNatDexDraft(() => 0.42);
  assert.equal(draft.length, 6);
  const seen = new Set();
  for (let i = 0; i < 6; i += 1) {
    assert.equal(draft[i].length, 3);
    for (const mon of draft[i]) {
      assert.equal(seen.has(mon.species), false);
      seen.add(mon.species);
      if (i === 0) assert.equal(mon.canMega, true);
    }
  }
  const team = buildDefaultTeamFromPicks(draft.map(slot => slot[0].species));
  assert.equal(team.length, 6);
  assert.equal(validateTeam(FOUR_GIMMICKS_FORMAT_ID, team), null);

  const cat = getSpeciesCatalog("Garchomp");
  assert.ok(cat.abilities.length >= 1);
  assert.ok(cat.learnset.length >= 20);
  assert.ok(cat.megaStones.includes("Garchompite"));
});

test("all 18 WORLD_TRAINERS carry signatureGimmick and ko/en/ja battle lines", () => {
  const validGimmicks = new Set(["mega", "zmove", "dynamax", "terastallize"]);
  for (const tr of WORLD_TRAINERS) {
    assert.ok(validGimmicks.has(tr.signatureGimmick), `${tr.id} missing signatureGimmick`);
    for (const kind of ["intro", "gimmick", "clutch", "defeat"]) {
      for (const lang of ["ko", "en", "ja"]) {
        const line = trainerLine(tr, kind, lang);
        assert.ok(typeof line === "string" && line.length > 0, `${tr.id} missing ${kind}.${lang}`);
      }
    }
  }
});

test("replay() attaches 4-gimmicks rules so Dynamax logs replay cleanly", () => {
  const team = WORLD_TRAINERS[0].team;
  const battle = startBattle({
    formatid: FOUR_GIMMICKS_FORMAT_ID,
    seed: [1, 2, 3, 4],
    p1: { name: "도전자", team },
    p2: { name: "상대", team: WORLD_TRAINERS[1].team },
  });
  assert.equal(choose(battle, {}, "p1", "team 123456").ok, true);
  assert.equal(choose(battle, {}, "p2", "team 123456").ok, true);
  assert.equal(choose(battle, {}, "p1", "move 1 dynamax").ok, true);
  assert.equal(choose(battle, {}, "p2", "move 1").ok, true);
  const out = readout(battle);
  const replayed = replay(out.inputLog);
  assert.equal(replayed.turn, battle.turn);
  replayed.destroy();
  battle.destroy();
});

test("Illusion Terastallize does not lock disguised ally out of Mega Evolution", () => {
  const p1Team = [
    { species: "Zoroark", ability: "Illusion", item: "Focus Sash", moves: ["Dark Pulse", "Flamethrower", "U-turn", "Protect"], evs: { spa: 252, spe: 252, hp: 4 }, nature: "Timid", teraType: "Dark", level: 50, dynamaxLevel: 0 },
    { species: "Lopunny", ability: "Limber", item: "Lopunnite", moves: ["Return", "Close Combat", "Fake Out", "Protect"], evs: { atk: 252, spe: 252, hp: 4 }, nature: "Jolly", teraType: "Normal", level: 50, dynamaxLevel: 0 },
  ];
  const p2Team = [
    { species: "Garchomp", ability: "Rough Skin", item: "Leftovers", moves: ["Protect", "Earthquake", "Dragon Claw", "Swords Dance"], evs: { atk: 252, spe: 252, hp: 4 }, nature: "Jolly", teraType: "Ground", level: 50, dynamaxLevel: 0 },
    { species: "Rotom-Wash", ability: "Levitate", item: "Leftovers", moves: ["Protect", "Hydro Pump", "Volt Switch", "Will-O-Wisp"], evs: { hp: 252, def: 252, spd: 4 }, nature: "Bold", teraType: "Steel", level: 50, dynamaxLevel: 0 },
  ];
  const battle = startBattle({ formatid: FOUR_GIMMICKS_FORMAT_ID, seed: [7, 8, 9, 10], p1: { name: "도전자", team: p1Team }, p2: { name: "상대", team: p2Team } });
  choose(battle, {}, "p1", "team 12");
  choose(battle, {}, "p2", "team 12");
  choose(battle, {}, "p1", "move 4 terastallize");
  choose(battle, {}, "p2", "move 1");
  choose(battle, {}, "p1", "switch 2");
  choose(battle, {}, "p2", "move 1");
  const out = readout(battle);
  assert.equal(Boolean(out.request.p1.active[0].canMegaEvo), true, "Real Lopunny must still be able to Mega Evolve");
  battle.destroy();
});

test("World Tournament AI picks KO move even when p1 already submitted a choice, and handles Revival Blessing", () => {
  const chomp = [{ species: "Garchomp", ability: "Rough Skin", item: "Leftovers", moves: ["Earthquake", "Dragon Claw", "Swords Dance", "Protect"], evs: { atk: 252, spe: 252, hp: 4 }, nature: "Jolly", teraType: "Ground", level: 50, dynamaxLevel: 0 }];
  const pika = [{ species: "Pikachu", ability: "Static", item: "Light Ball", moves: ["Thunderbolt", "Quick Attack", "Protect", "Surf"], evs: { spa: 252, spe: 252, hp: 4 }, nature: "Timid", teraType: "Electric", level: 50, dynamaxLevel: 0 }];
  const battle = startBattle({ formatid: FOUR_GIMMICKS_FORMAT_ID, seed: [1, 2, 3, 4], p1: { name: "P1", team: pika }, p2: { name: "P2", team: chomp } });
  choose(battle, {}, "p1", "team 1");
  choose(battle, {}, "p2", "team 1");
  choose(battle, {}, "p1", "move 4");
  const aiMove = chooseWorldTournamentAction(battle, "p2", { roundIndex: 5 });
  assert.match(aiMove, /^move 1(\s|$)/, `Expected Earthquake KO (move 1), got ${aiMove}`);
  battle.destroy();
});

test("8강 reinforce blocks Species Clause alternate formes and built-in sets have no dead Z-Move or Assault Vest conflict", () => {
  const rotomHeat = { species: "Rotom-Heat", ability: "Levitate", item: "Heavy-Duty Boots", moves: ["Overheat", "Volt Switch", "Pain Split", "Will-O-Wisp"], evs: { hp: 252, def: 252, spd: 4 }, nature: "Bold", level: 50 };
  const team = [
    rotomHeat,
    ...WORLD_TRAINERS[0].team.slice(1, 6),
  ];
  for (let i = 0; i < 20; i += 1) {
    const choices = buildReinforceChoices(team, () => ((i * 37) % 100) / 100);
    assert.equal(choices.some(c => /^Rotom/i.test(c.species)), false, "Must not offer Rotom-Wash when Rotom-Heat is owned");
  }
  const rotomWash = CORE_POOL.find(m => m.species === "Rotom-Wash");
  const baseRun = { status: "active", phase: "reinforce", playerTeam: team };
  const blocked = applyReinforcement(baseRun, rotomWash, 1);
  assert.equal(blocked.playerTeam[1].species, team[1].species, "Must reject alternate forme on different slot");

  const giovanni = WORLD_TRAINERS.find(t => t.id === "giovanni");
  const lando = giovanni.team.find(m => m.species === "Landorus-Therian");
  const zAdapted = adaptTeamForGimmick(giovanni, ["zmove"]).find(m => m.species === "Landorus-Therian");
  assert.equal(checkItemGimmickCompatibility(zAdapted.species, zAdapted.item, zAdapted.moves, Dex).ok, true);

  const slowking = CORE_POOL.find(m => m.species === "Slowking-Galar");
  if (slowking?.item === "Assault Vest") {
    for (const mv of slowking.moves) assert.notEqual(Dex.moves.get(mv).category, "Status");
  }
});
