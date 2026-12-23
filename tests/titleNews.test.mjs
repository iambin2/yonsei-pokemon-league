import test from "node:test";
import assert from "node:assert/strict";
import { heldTitles, newTitles } from "../src/services/titleNews.js";

const groups = [
  { key: "type", items: [{ id: "t1", name: "비행 엑스퍼트", holders: ["가", "나"] }, { id: "t2", name: "물 엑스퍼트", holders: ["나"] }] },
  { key: "partner", items: [{ id: "p1", name: "가", holders: ["망나뇽"] }] },
];
test("a trainer's titles, the partners read the other way round", () => {
  assert.deepEqual(heldTitles(groups, "가").map(x => x.key), ["type:t1", "partner:망나뇽"]);
  assert.deepEqual(heldTitles(groups, ""), []);
});
test("only what came after the last look is new; the first look sets the measure", () => {
  const held = heldTitles(groups, "가");
  assert.deepEqual(newTitles(held, null, "가"), []);
  assert.deepEqual(newTitles(held, { name: "나", keys: [] }, "가"), []);
  assert.deepEqual(newTitles(held, { name: "가", keys: ["type:t1"] }, "가").map(x => x.key), ["partner:망나뇽"]);
});
