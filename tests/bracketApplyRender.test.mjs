import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as awardPolicy from "../src/services/bracketRankingAwardSnapshot.js";
import * as bracketWinnerPlan from "../src/services/bracketWinnerPlan.js";
import * as i18n from "../src/i18n/t.js";

const require = createRequire(import.meta.url);
const { transformSync } = createRequire(require.resolve("vite"))("esbuild");

test("completed bracket opens record application with the supplied save callback", () => {
  const bracket = {
    id: "runtime-1", eventId: "event-1", name: "Completed cup",
    format: "elim", mode: "single", participants: [],
    graph: { kind: "single", rounds: [[{
      id: "final", a: { pid: "entry-a" }, b: { pid: "entry-b" }, winner: "a",
    }]] },
  };
  const states = [[bracket], "", true, bracket.id];
  let cursor = 0;
  const react = { ...React,
    useState(initial) {
      const index = cursor++;
      if (!(index in states)) states[index] = typeof initial === "function" ? initial() : initial;
      return [states[index], value => { states[index] = value; }];
    },
    useEffect() {},
    useRef: value => ({ current: value }),
  };
  const module = { exports: {} };
  const { code } = transformSync(readFileSync(new URL("../src/pages/BracketsPage.jsx", import.meta.url), "utf8"), {
    loader: "jsx", format: "cjs",
  });
  vm.runInNewContext(code, {
    module, exports: module.exports, URLSearchParams,
    window: { location: { search: "" } },
    require: name => name === "react" ? react
      : name.endsWith("historicalBracketReadModel.js") ? { buildBracketPageList: rows => rows }
      // the graph helpers are pure and shared with the battle server: the real ones
      : name.endsWith("bracketWinnerPlan.js") ? bracketWinnerPlan
      // the screen's words: the real t(), which says the Korean source here
      : name.endsWith("i18n/t.js") ? i18n
      : name.endsWith("components/index.js") ? { Button: "button", ErrorNote: "div", Field: "div", FormError: "p", Icon: "span", Loader: "div" }
      // the page's one hook from the shared parts: the list's arrival light, a ref that never lights here
      // the tab's title (layout/title.js) names the open bracket in the browser; nothing to name here
      : name.endsWith("brackets/BracketApply.jsx") ? { __esModule: true, default: function BracketApply() {} }
      : name.endsWith("brackets/BracketWizard.jsx") ? { __esModule: true, default: function BracketWizard() {} }
      : name.endsWith("layout/title.js") ? { useItemTitle() {} }
      // the winners' parties are read after the page stands; none are read here
      : name.endsWith("common/useEventWinners.js") ? { useEventWinners() {} }
      // no next competition is announced here
      : name.endsWith("HomePage.jsx") ? { nextEvent: () => null }
      : name.endsWith("common/Board.jsx") ? { useArrival: () => ({ current: null }) }
      : {},
  });
  function findElement(node, name) {
    if (!node) return null;
    if (Array.isArray(node)) return node.map(child => findElement(child, name)).find(Boolean);
    if (node.type?.name === name) return node;
    return findElement(node.props?.children, name);
  }
  const save = async () => true;
  const props = { data: {}, admin: true, save, flash() {} };
  const render = () => { cursor = 0; return module.exports.default(props); };
  const board = findElement(render(), "BracketBoard");
  assert.ok(board, "completed bracket remains viewable");
  const result = { champ: "entry-a", ru: "entry-b", sf: [], done: true };
  board.props.onApply(bracket, result);
  const modal = findElement(render(), "BracketApply");
  assert.ok(modal, "record application opens without a render exception");
  assert.strictEqual(modal.props.save, save);
  assert.strictEqual(modal.props.b, bracket);
  assert.strictEqual(modal.props.res, result);
});

for (const mode of ["single", "team"]) {
  test(`${mode} record modal renders after Event context loads and opens confirmation`, async () => {
    const states = [];
    let applied = null;
    const effects = [];
    let cursor = 0;
    let mounted = false;
    const react = { ...React,
      useState(initial) {
        const index = cursor++;
        if (!(index in states)) states[index] = typeof initial === "function" ? initial() : initial;
        return [states[index], value => { states[index] = typeof value === "function" ? value(states[index]) : value; }];
      },
      useEffect(effect) { if (!mounted) effects.push(effect); },
    };
    const context = { season: { name: "YPL Season 3" }, event: {
      id: "event-1", event_type: "pokecup", division: "master", is_team_event: mode === "team",
    } };
    const module = { exports: {} };
    const source = readFileSync(new URL("../src/pages/brackets/BracketApply.jsx", import.meta.url), "utf8");
    const { code } = transformSync(`${source}\nexport { BracketApply };`, { loader: "jsx", format: "cjs" });
    vm.runInNewContext(code, {
      module, exports: module.exports,
      require: name => name === "react" ? react
        : name.endsWith("bracketRankingAwardSnapshot.js") ? awardPolicy
        : name.endsWith("services/index.js") ? {
          getEventRecordContext: async () => context,
          getIndividualPlacementPointPolicy: awardPolicy.getIndividualPlacementPointPolicy,
          buildChampionshipRecordApplyCompletionOptions: () => ({ revealOfficialRosters: true }),
          validateEventTeamEntries: async () => true, validateEventParticipantEntries: async () => true,
          applyEventRecord: async (...args) => { applied = args; return { status: "completed" }; },
        }
        : name.endsWith("components/index.js") ? {
          Button: "button", ErrorNote: "div", Field: "div", FormError: "p", Modal: ({ children }) => React.createElement("section", null, children), Icon: "span", Loader: ({ label = "불러오는 중" }) => React.createElement("div", { role: "status", "aria-label": label }),
        } : {},
    });
    const b = { eventId: "event-1", mode, projection: { source: "normalized" }, participants: [
      { id: "entry-a", name: "A", playerId: "player-a", registrationId: "reg-a", entryId: "entry-a", members: ["Alice", "Ann", "Amy"] },
      { id: "entry-b", name: "B", playerId: "player-b", registrationId: "reg-b", entryId: "entry-b", members: ["Bob", "Ben", "Bea"] },
    ] };
    const props = { b, res: { champ: "entry-a", ru: "entry-b", sf: [] }, data: {
      tournaments: [{ key: "master", label: "Master", rounds: [] }], seasons: [], rankings: [{ key: "master", label: "마스터", rows: [] }],
    }, save() { assert.fail("render must not save"); }, onClose() {}, flash() {} };
    const render = () => { cursor = 0; return module.exports.BracketApply(props); };
    assert.match(renderToStaticMarkup(render()), /불러오는 중/);
    mounted = true;
    effects.forEach(effect => effect());
    await new Promise(resolve => setImmediate(resolve));
    const form = render();
    const html = renderToStaticMarkup(form);
    assert.doesNotMatch(html, /불러오는 중|not defined/);
    assert.match(html, /YPL Season 3/);
    const find = (node, test) => !node ? null : Array.isArray(node) ? node.map(child => find(child, test)).find(Boolean)
      : test(node) ? node : find(node.props?.children, test);
    // the points stand as rows: the place, then what it adds
    if (mode === "single") assert.match(html, /우승<\/span><b[^>]*>\+60<\/b>[\s\S]*준우승<\/span><b[^>]*>\+40<\/b>/);
    else {
      // a team's share stands filled in, and the host moves it: down by the key, up by typing, and an emptied field is the share again
      const field = name => find(render(), node => node.type === "input" && node.props["aria-label"] === `${name} 한 사람당 점수`);
      assert.match(html, /준우승 3명, 40점을 나누면 13점/);
      assert.deepEqual([field("A").props.value, field("B").props.value], ["20", "13"]);
      find(render(), node => node.type === "button" && node.props["aria-label"] === "1점 내리기").props.onClick();
      assert.equal(field("A").props.value, "19");
      field("A").props.onChange({ target: { value: "" } });
      assert.equal(field("A").props.value, "");
      field("A").props.onBlur();
      assert.equal(field("A").props.value, "20");
      field("B").props.onChange({ target: { value: "15점" } });
      assert.match(renderToStaticMarkup(render()), /40점을 나누면 13점, 2점 올림/);
    }
    function findPrepare(node) {
      if (!node) return null;
      if (Array.isArray(node)) return node.map(findPrepare).find(Boolean);
      if (node.type === "button" && [].concat(node.props.children)[0] === "기록에 반영") return node;
      return findPrepare(node.props?.children);
    }
    const prepare = findPrepare(render());
    assert.ok(prepare);
    assert.equal(prepare.props.disabled, false);
    prepare.props.onClick();
    const confirmation = render();
    assert.equal(confirmation.props.title, "반영 전 확인");
    const sure = renderToStaticMarkup(confirmation);
    assert.match(sure, /이대로 반영/);
    if (mode === "single") return;
    // what the confirmation shows is what is written
    assert.match(sure, /Alice[\s\S]*\+20[\s\S]*Bob[\s\S]*\+15/);
    await find(render(), node => node.type === "button" && [].concat(node.props.children)[0] === "이대로 반영").props.onClick();
    assert.deepEqual(JSON.parse(JSON.stringify(applied[3])), { revealOfficialRosters: true, teamPoints: { "entry-a": 20, "entry-b": 15 } });
  });
}
