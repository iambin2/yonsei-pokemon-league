import assert from "node:assert/strict";
import test from "node:test";

import {
  DEFAULT_POINT_TABLE,
  buildBracketRankingAwardSyncPlan,
  buildEventRankingAwardSnapshot,
  getIndividualPlacementPointPolicy,
  getTeamPlacementPointPolicy,
  setPointTable,
  teamMemberPoints,
} from "../src/services/bracketRankingAwardSnapshot.js";

const runtimeResults = [
  { id: "result-a", entry_id: "entry-a", placement_code: "champion", source: "normalized_bracket_runtime" },
  { id: "result-b", entry_id: "entry-b", placement_code: "runner_up", source: "normalized_bracket_runtime" },
  { id: "result-c", entry_id: "entry-c", placement_code: "semifinalist", source: "normalized_bracket_runtime" },
];

const entryParticipants = [
  { id: "ep-a", entry_id: "entry-a", player_id: "player-a" },
  { id: "ep-b", entry_id: "entry-b", player_id: "player-b" },
  { id: "ep-c", entry_id: "entry-c", player_id: "player-c" },
];

const event = (division, settings = {}) => ({
  event_type: "pokecup",
  division,
  is_team_event: false,
  competition_settings: settings,
});

const teamEvent = (division, settings = {}) => ({
  event_type: "pokecup",
  division,
  is_team_event: true,
  competition_settings: settings,
});

const teamResult = (id, entryId, placement_code) => ({
  id,
  entry_id: entryId,
  placement_code,
  source: "normalized_bracket_runtime",
});

const teamMembers = (entryId, count = 4) => Array.from({ length: count }, (_, index) => ({
  id: `${entryId}-participant-${index + 1}`,
  entry_id: entryId,
  player_id: `${entryId}-player-${index + 1}`,
  member_order: index + 1,
}));

test("Master placement policy is 60 / 40 / 20", () => {
  assert.deepEqual(getIndividualPlacementPointPolicy(event("master")).points, {
    win: 60,
    ru: 40,
    sf: 20,
  });
});

test("파이컵 라이트 awards no points, whatever the event's setting or an old point table says", () => {
  const none = { win: 0, ru: 0, sf: 0 };
  setPointTable({ individual: { light: { win: 30, ru: 20, sf: 10 } }, team: { light: { win: 15, ru: 10 } } });
  const light = event("light", { rankingEnabled: true }), team = teamEvent("light", { rankingEnabled: true });
  const legacy = { event_type: "light", division: null, is_team_event: false, competition_settings: {} };
  for (const policy of [getIndividualPlacementPointPolicy(light), getIndividualPlacementPointPolicy(legacy), getTeamPlacementPointPolicy(team)]) {
    assert.equal(policy.enabled, false);
    assert.equal(policy.division, "light");
    assert.deepEqual(policy.points, none);
  }
  assert.deepEqual(buildEventRankingAwardSnapshot(light, runtimeResults, entryParticipants).rows, []);
  assert.deepEqual(Object.keys(DEFAULT_POINT_TABLE.individual), ["master"]);
  setPointTable(null);
});

test("a team event starts from the same 60 / 40 / 20, for the whole team, with no personal wins", () => {
  const policy = getTeamPlacementPointPolicy(teamEvent("master"));
  assert.deepEqual(policy.points, { win: 60, ru: 40, sf: 20 });
  for (const place of Object.values(policy.placements))
    assert.deepEqual([place.win_delta, place.runner_up_delta, place.top4_delta], [0, 0, 0]);
});

test("Rookie creates no RankingAward even if incorrectly enabled", () => {
  const rookie = event("rookie", { rankingEnabled: true });
  assert.equal(getIndividualPlacementPointPolicy(rookie).enabled, false);
  assert.deepEqual(
    buildEventRankingAwardSnapshot(rookie, runtimeResults, entryParticipants).rows,
    []
  );
});

test("rankingEnabled=false creates no RankingAward", () => {
  const disabled = event("master", { rankingEnabled: false });
  const snapshot = buildEventRankingAwardSnapshot(disabled, runtimeResults, entryParticipants);
  assert.equal(snapshot.reason, "ranking_disabled");
  assert.deepEqual(snapshot.rows, []);
});

test("maps champion, runner-up, and semifinalist deltas", () => {
  const snapshot = buildEventRankingAwardSnapshot(event("master"), runtimeResults, entryParticipants);
  assert.deepEqual(snapshot.rows.map(row => ({
    points: row.points_delta,
    win: row.win_delta,
    runnerUp: row.runner_up_delta,
    top4: row.top4_delta,
  })), [
    { points: 60, win: 1, runnerUp: 0, top4: 0 },
    { points: 40, win: 0, runnerUp: 1, top4: 0 },
    { points: 20, win: 0, runnerUp: 0, top4: 1 },
  ]);
});

const teamAwards = (teams, options) => buildEventRankingAwardSnapshot(
  teamEvent("master"),
  teams.map(([entryId, placement]) => teamResult(`result-${entryId}`, entryId, placement)),
  teams.flatMap(([entryId, , count]) => teamMembers(entryId, count)),
  options
).rows;
const pointsOfTeam = (rows, entryId) => rows.filter(row => row.result_id === `result-${entryId}`).map(row => row.points_delta);

test("a team's points are divided by its own size, to a whole number", () => {
  const shares = { champion: [60, 30, 20, 15, 12], runner_up: [40, 20, 13, 10, 8], semifinalist: [20, 10, 7, 5, 4] };
  for (const [placement, bySize] of Object.entries(shares)) bySize.forEach((share, i) => {
    assert.deepEqual(pointsOfTeam(teamAwards([["t", placement, i + 1]]), "t"), Array(i + 1).fill(share), `${placement}, ${i + 1}`);
  });
  for (const size of [0, undefined, NaN, 1.5]) assert.throws(() => teamMemberPoints(60, size), /팀원 수를 알 수 없어/);
});

test("teams of different sizes in one event divide by their own size", () => {
  const rows = teamAwards([["a", "champion", 3], ["b", "runner_up", 2], ["c", "semifinalist", 3], ["d", "semifinalist", 2]]);
  assert.deepEqual(["a", "b", "c", "d"].map(id => pointsOfTeam(rows, id)), [[20, 20, 20], [20, 20], [7, 7, 7], [10, 10]]);
  assert.ok(rows.every(row => row.win_delta === 0 && row.runner_up_delta === 0 && row.top4_delta === 0 && row.counts_series && row.counts_season));
});

test("the host's own number is final, raised or lowered, and touches no other team", () => {
  const teams = [["a", "champion", 3], ["b", "runner_up", 3], ["c", "semifinalist", 3]];
  const rows = teamAwards(teams, { teamPoints: { b: 15, c: 5 } });
  assert.deepEqual(["a", "b", "c"].map(id => pointsOfTeam(rows, id)), [[20, 20, 20], [15, 15, 15], [5, 5, 5]]);
  assert.deepEqual(pointsOfTeam(teamAwards(teams, { teamPoints: { a: 0 } }), "a"), [0, 0, 0]);
  // written as it was set, and read again it asks for no change back to the share
  const written = buildBracketRankingAwardSyncPlan([], rows).inserts;
  assert.deepEqual(written.map(row => row.points_delta), [20, 20, 20, 15, 15, 15, 5, 5, 5]);
  const existing = written.map((row, i) => ({ ...row, id: `award-${i}`, source: "normalized_bracket_runtime" }));
  assert.deepEqual(buildBracketRankingAwardSyncPlan(existing, rows), { inserts: [], updates: [], deleteIds: [] });
});

test("a number that is not a clean one, or not for a placed team, stops the record", () => {
  for (const points of [-1, 13.5, 1001, NaN, "15", null]) assert.throws(() => teamAwards([["a", "champion", 3]], { teamPoints: { a: points } }), /0에서 1000 사이의 정수/);
  assert.throws(() => teamAwards([["a", "champion", 3]], { teamPoints: { z: 15 } }), /입상한 팀의 것이 아닙니다/);
  assert.throws(() => teamAwards([["a", "champion", 3], ["p", "placed", 3]], { teamPoints: { p: 15 } }), /입상한 팀의 것이 아닙니다/);
  assert.throws(() => buildEventRankingAwardSnapshot(event("master"), runtimeResults, entryParticipants, { teamPoints: { "entry-a": 50 } }), /입상한 팀의 것이 아닙니다/);
});

test("multiple members create multiple Awards for one Team Result", () => {
  const snapshot = buildEventRankingAwardSnapshot(
    teamEvent("master"),
    [teamResult("team-result-a", "team-entry-a", "runner_up")],
    teamMembers("team-entry-a", 2)
  );

  assert.deepEqual(snapshot.rows.map(row => row.player_id), [
    "team-entry-a-player-1",
    "team-entry-a-player-2",
  ]);
  assert.ok(snapshot.rows.every(row => row.result_id === "team-result-a"));
});

test("team Result requires members and a unique Player identity for every member", () => {
  const result = teamResult("team-result-a", "team-entry-a", "champion");
  assert.throws(
    () => buildEventRankingAwardSnapshot(teamEvent("master"), [result], []),
    /최소 1명이어야 합니다/
  );

  const members = teamMembers("team-entry-a", 2);
  assert.throws(
    () => buildEventRankingAwardSnapshot(teamEvent("master"), [result], [
      { ...members[0], player_id: null },
      members[1],
    ]),
    /선수 정보가 없습니다/
  );
  assert.throws(
    () => buildEventRankingAwardSnapshot(teamEvent("master"), [result], [
      members[0],
      { ...members[1], player_id: members[0].player_id },
    ]),
    /중복되어 있습니다/
  );
});

test("team rankingEnabled=false creates no RankingAward", () => {
  const snapshot = buildEventRankingAwardSnapshot(
    teamEvent("master", { rankingEnabled: false }),
    [teamResult("team-result-a", "team-entry-a", "champion")],
    teamMembers("team-entry-a")
  );

  assert.equal(snapshot.reason, "ranking_disabled");
  assert.deepEqual(snapshot.rows, []);
});

test("uses Result.entry_id to map exactly one EntryParticipant.player_id", () => {
  const [award] = buildEventRankingAwardSnapshot(
    event("master"),
    runtimeResults.slice(0, 1),
    entryParticipants
  ).rows;
  assert.equal(award.result_id, "result-a");
  assert.equal(award.player_id, "player-a");
  assert.equal(award.award_kind, "placement");
  assert.equal(award.counts_series, true);
  assert.equal(award.counts_season, true);
});

test("blocks a missing EntryParticipant", () => {
  assert.throws(
    () => buildEventRankingAwardSnapshot(event("master"), runtimeResults.slice(0, 1), []),
    /정확히 1명이어야 하지만 0명/
  );
});

test("blocks multiple EntryParticipants for an individual Result", () => {
  assert.throws(
    () => buildEventRankingAwardSnapshot(event("master"), runtimeResults.slice(0, 1), [
      entryParticipants[0],
      { id: "ep-a2", entry_id: "entry-a", player_id: "player-a2" },
    ]),
    /정확히 1명이어야 하지만 2명/
  );
});

const desiredAward = {
  result_id: "result-a",
  player_id: "player-a",
  award_kind: "placement",
  points_delta: 60,
  win_delta: 1,
  runner_up_delta: 0,
  top4_delta: 0,
  counts_series: true,
  counts_season: true,
  reason: "normalized bracket placement",
};

test("same desired snapshot is idempotent", () => {
  const existing = [{ id: "award-a", source: "normalized_bracket_runtime", ...desiredAward }];
  assert.deepEqual(
    buildBracketRankingAwardSyncPlan(existing, [desiredAward]),
    { inserts: [], updates: [], deleteIds: [] }
  );
});

test("team Result/Player keyed Award snapshot remains idempotent", () => {
  const desired = buildEventRankingAwardSnapshot(
    teamEvent("master"),
    [teamResult("team-result-a", "team-entry-a", "champion")],
    teamMembers("team-entry-a")
  ).rows;
  const existing = desired.map((row, index) => ({
    id: `team-award-${index + 1}`,
    source: "normalized_bracket_runtime",
    ...row,
  }));

  assert.deepEqual(
    buildBracketRankingAwardSyncPlan(existing, desired),
    { inserts: [], updates: [], deleteIds: [] }
  );
});

test("stale runtime placement is deleted", () => {
  const existing = [
    { id: "award-a", source: "normalized_bracket_runtime", ...desiredAward },
    { id: "award-b", source: "normalized_bracket_runtime", ...desiredAward, result_id: "result-b", player_id: "player-b" },
  ];
  assert.deepEqual(
    buildBracketRankingAwardSyncPlan(existing, [desiredAward]).deleteIds,
    ["award-b"]
  );
});

test("other source placement Award is protected and conflicts clearly", () => {
  assert.throws(
    () => buildBracketRankingAwardSyncPlan([
      { id: "historical", source: "legacy_tournament", ...desiredAward },
    ], [desiredAward]),
    /덮어쓸 수 없습니다/
  );
});

test("adjustment and reversal Awards are never cleanup targets", () => {
  const existing = [
    { id: "adjustment", source: "manual", award_kind: "adjustment", result_id: "result-a", player_id: "player-a" },
    { id: "reversal", source: "manual", award_kind: "reversal", result_id: "result-a", player_id: "player-a" },
    { id: "runtime", source: "normalized_bracket_runtime", ...desiredAward },
  ];
  const plan = buildBracketRankingAwardSyncPlan(existing, []);
  assert.deepEqual(plan.deleteIds, ["runtime"]);
});

test("future team Result can create placement Awards for different Players", () => {
  const secondPlayer = { ...desiredAward, player_id: "player-b", points_delta: 30 };
  const plan = buildBracketRankingAwardSyncPlan([], [desiredAward, secondPlayer]);
  assert.equal(plan.inserts.length, 2);
  assert.deepEqual(plan.inserts.map(row => row.player_id), ["player-a", "player-b"]);
});

test("duplicate Result/Player placement in one desired snapshot is rejected", () => {
  assert.throws(
    () => buildBracketRankingAwardSyncPlan([], [desiredAward, { ...desiredAward }]),
    /중복되어 있습니다/
  );
});

test("changed placement delta updates the existing runtime Award", () => {
  const existing = [{ id: "award-a", source: "normalized_bracket_runtime", ...desiredAward }];
  const changed = {
    ...desiredAward,
    points_delta: 40,
    win_delta: 0,
    runner_up_delta: 1,
  };
  const plan = buildBracketRankingAwardSyncPlan(existing, [changed]);
  assert.equal(plan.inserts.length, 0);
  assert.equal(plan.updates.length, 1);
  assert.equal(plan.updates[0].id, "award-a");
});

test("a Champions Final pays the Master points to the series ranking only, and its Qualifier pays none", () => {
  const qualifier = {
    event_type: "champions",
    division: "master",
    is_team_event: false,
    competition_settings: { rankingEnabled: true },
  };
  const final = { ...qualifier, championship_phase: "final" };
  assert.deepEqual(getIndividualPlacementPointPolicy(qualifier).points, { win: 0, ru: 0, sf: 0 });
  assert.deepEqual(
    buildEventRankingAwardSnapshot(qualifier, runtimeResults, entryParticipants),
    { skipped: true, reason: "champions_qualifier", rows: [] }
  );
  const master = buildEventRankingAwardSnapshot(event("master"), runtimeResults, entryParticipants).rows;
  // every pair is saved with division null and rankingEnabled false
  for (const saved of [final, { ...final, division: null, competition_settings: { rankingEnabled: false } }]) {
    const awards = buildEventRankingAwardSnapshot(saved, runtimeResults, entryParticipants);
    assert.equal(awards.skipped, false);
    assert.deepEqual(awards.rows, master.map(row => ({ ...row, counts_series: true, counts_season: false })));
  }
  assert.equal(getIndividualPlacementPointPolicy({
    ...event("master"),
    is_team_event: true,
  }).enabled, false);
});

test("the operators' point table changes the points a recorded place gives, and nothing else", async () => {
  const { setPointTable, DEFAULT_POINT_TABLE } = await import("../src/services/bracketRankingAwardSnapshot.js");
  assert.deepEqual(DEFAULT_POINT_TABLE.individual.master, { win: 60, ru: 40, sf: 20 });
  setPointTable({ individual: { master: { win: 100, ru: "60", sf: -5 } } });
  try {
    const policy = getIndividualPlacementPointPolicy(event("master"));
    assert.deepEqual(policy.points, { win: 100, ru: 60, sf: 20 }); // a negative number falls back to the default
    assert.equal(policy.placements.champion.win_delta, 1);
    // a team event divides the same table
    assert.deepEqual(getTeamPlacementPointPolicy(teamEvent("master")).points, { win: 100, ru: 60, sf: 20 });
  } finally {
    setPointTable(null);
  }
  assert.deepEqual(getIndividualPlacementPointPolicy(event("master")).points, { win: 60, ru: 40, sf: 20 });
});
