import assert from "node:assert/strict";
import test from "node:test";
import { formatDate } from "../src/services/dateFormat.js";

const now = new Date(2026, 9, 11);

test("every stored date shape reads the same way", () => {
  assert.equal(formatDate("2026-10-04", { now }), "10월 4일 (일)");
  assert.equal(formatDate("2026.10.04", { now }), "10월 4일 (일)");
  assert.equal(formatDate("2025.11.26", { now }), "2025년 11월 26일 (수)");
  assert.equal(formatDate("2026.08", { now }), "2026년 8월");
  assert.equal(formatDate("2026.06.", { now }), "2026년 6월");
  assert.equal(formatDate("2024년 11월", { now }), "2024년 11월");
  assert.equal(formatDate(new Date(2026, 7, 18, 22, 57), { now, time: true }), "8월 18일 (화) 오후 10:57");
  assert.equal(formatDate("2026-10-04T00:05", { now, time: true }), "10월 4일 (일) 오전 12:05");
});

test("missing or unreadable dates render as nothing, never a dash", () => {
  for (const value of [null, undefined, "", "-", "날짜 미정"]) assert.equal(formatDate(value, { now }), "");
});

test("a tight row reads digits and dots, with the weekday beside and a clock when there is a time", async () => {
  const { dotDate } = await import("../src/services/dateFormat.js");
  assert.deepEqual(dotDate("2026-11-07"), { day: "11.07", weekday: "토", clock: "" });
  assert.deepEqual(dotDate("2026.11.07 13:00"), { day: "11.07", weekday: "토", clock: "13:00" });
  assert.equal(dotDate("2026.08"), null);
  assert.equal(dotDate("2026-11-07", "ja").weekday, "(土)");
  assert.equal(dotDate("2026-11-07", "en").weekday, "Sat");
});

test("dates in each language", () => {
  const now = new Date(2026, 0, 1);
  assert.equal(formatDate("2026-10-04", { now, lang: "ko" }), "10월 4일 (일)");
  assert.equal(formatDate("2026-10-04", { now, lang: "en" }), "Oct 4 (Sun)");
  assert.equal(formatDate("2025-10-04", { now, lang: "en" }), "Oct 4, 2025 (Sat)");
  assert.equal(formatDate("2026.08", { now, lang: "en" }), "Aug 2026");
  assert.equal(formatDate("2026-10-04", { now, lang: "ja" }), "10月4日(日)");
  assert.equal(formatDate("2025-10-04", { now, lang: "ja" }), "2025年10月4日(土)");
  assert.equal(formatDate(new Date(2026, 9, 4, 16, 0), { now, lang: "en", time: true }), "Oct 4 (Sun) 4:00 PM");
  assert.equal(formatDate(new Date(2026, 9, 4, 16, 0), { now, lang: "ja", time: true }), "10月4日(日) 午後4:00");
});
