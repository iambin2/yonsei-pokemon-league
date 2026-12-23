import assert from "node:assert/strict";
import test from "node:test";
import { eventGroup, eventTitle, eventWinners, lastGroup, thisMonthBefore, winDates } from "../src/services/eventWinners.js";

const roster = (...names) => ({ pokemon: names, spriteNames: names.map(n => n.toLowerCase()) });
test("an event's winner comes with the party the records already show, a team with one Pokémon a member", () => {
  const won = eventWinners([
    { eventId: "e1", win: "가", partyPreviews: { win: [roster("A", "B")] }, rosters: [{ owner: "가", ...roster("A", "B") }, { owner: "다", ...roster() }] },
    { eventId: "e2", win: "나", partyPreviews: { win: [null] } },
    { eventId: "e3", win: "팀", team: true, teamParticipants: [{ placement: "win", roster: roster("C", "D") }, { placement: "ru", roster: roster("E") }, { placement: "win", roster: null }] },
    { eventId: "e4", win: "" },
  ]);
  assert.deepEqual(won.get("e1").party, [{ name: "A", sprite: "a" }, { name: "B", sprite: "b" }]);
  assert.deepEqual([...won.get("e1").parties], [["가", [{ name: "A", sprite: "a" }, { name: "B", sprite: "b" }]]], "a match shows the six of whoever sent one in");
  assert.deepEqual(won.get("e2").party, [], "a party not yet public stays out");
  assert.equal(won.get("e2").parties.size, 0);
  assert.deepEqual(won.get("e3").party, [{ name: "C", sprite: "c" }]);
  assert.equal(won.has("e4"), false, "an event with no winner is not one that ended");
});
test("the leagues a notice took in together stand together, the master first", () => {
  const row = (eventId, division, date, round) => ({ eventId, win: eventId, division, date, round });
  const won = eventWinners([row("a", "master", "2026.11.07", 38), row("r", "rookie", "2026.11.22", 39), row("m", "master", "2026.11.22", 39), row("solo", "", "2026.09.13", 7)]);
  assert.deepEqual(eventGroup(won, "r").map(w => w.eventId), ["m", "r"]);
  assert.deepEqual(lastGroup(won).map(w => w.eventId), ["m", "r"]);
  assert.deepEqual(eventGroup(won, "solo").map(w => w.eventId), ["solo"]);
  assert.deepEqual(eventGroup(won, "none"), []);
  assert.deepEqual(lastGroup(new Map()), []);
});
test("이맘때 is a winner of the same month in an earlier year, a new one each day, and nothing in a month with none", () => {
  const list = winDates(new Map([["a", { name: "가", date: "2024.12.07" }], ["b", { name: "나", date: "2025-12-20" }], ["c", { name: "다", date: "2026.12.05" }], ["d", { name: "라", date: "2025.11.01" }], ["t", { name: "팀", team: true, date: "2024.12.08" }]]));
  assert.deepEqual([1, 2, 3].map(d => thisMonthBefore(list, new Date(2026, 11, d)).name), ["가", "나", "가"]);
  assert.equal(thisMonthBefore(list, new Date(2026, 5, 1)), null);
  assert.equal(thisMonthBefore(null), null);
});
test("an event's name parts into what everyone calls it and the rest", () => {
  assert.deepEqual(eventTitle("39회 파이컵 마스터 리그 리전 더블배틀"), ["39회 파이컵", "리전 더블배틀"]);
  assert.deepEqual(eventTitle("7회 파이컵 라이트"), ["7회 파이컵 라이트", ""]);
  assert.deepEqual(eventTitle("YPL 챔피언스 본선"), ["YPL 챔피언스 본선", ""]);
});
