import test from "node:test";
import assert from "node:assert/strict";
import { askAgain } from "../src/components/common/pictureRetry.js";

// a picture that is refused every time it is asked for
const refused = (src, wanted) => {
  let n = 0, at = src;
  const img = { get src() { return at; }, set src(v) { at = v; n++; askAgain(img, wanted); } };
  return { img, asked: () => n };
};

test("a refused picture is asked for again past the edge's block, then given up on", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const p = refused("/sprites/pokemon/arbok.webp");
  askAgain(p.img);
  t.mock.timers.tick(400); assert.equal(p.asked(), 1);
  for (let i = 0; i < 120; i++) t.mock.timers.tick(1000);
  assert.equal(p.asked(), 5);
});

test("a picture no longer wanted, or changed to another, is left alone", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const no = () => false, gone = refused("/a.webp", no), other = refused("/a.webp");
  askAgain(gone.img, no); askAgain(other.img);
  Object.defineProperty(other.img, "src", { value: "/b.webp" });
  t.mock.timers.tick(60000);
  assert.equal(gone.asked(), 0); assert.equal(other.asked(), 0);
});
