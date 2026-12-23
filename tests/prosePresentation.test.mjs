import test from "node:test";
import assert from "node:assert/strict";
import { blocksOf, groupsOf, inlineOf, proseOf } from "../src/services/prosePresentation.js";

test("a notice body splits into paragraphs, and a run of three or more short lists becomes one grid", () => {
  const body = "관동 레즈\n팀장: 이제빈\n송하준\n\n 성도 울브즈\n팀장: 이상준\n\n호연 제츠\n팀장: 김원의\n\n팀장분들은 각 팀 톡방을 하나씩 만들어서 팀원들을 초대해 주세요!\n대회 전까지 간단하게 인사도 나누고요.\n\n각 지역 화이팅입니다!";
  const groups = groupsOf(blocksOf(body));
  assert.deepEqual(groups.map(g => [g.grid, g.items.length]), [[true, 3], [false, 2]]);
  assert.equal(groups[0].items[1], "성도 울브즈\n팀장: 이상준", "a block's stray leading space is trimmed");
});

test("two short lists, single lines and an empty body stay plain", () => {
  assert.deepEqual(groupsOf(blocksOf("가\n나\n\n다\n라\n\n마")).map(g => g.grid), [false, false]);
  assert.deepEqual(groupsOf(blocksOf("  \n\n ")), []);
});

const kinds = text => proseOf(text).map(p => p.kind);
test("the structure already in the text is read: headings, small headings, lists, notes; a hashtag is only a word", () => {
  assert.deepEqual(kinds("## 📅 대회 일정\n1월 3일입니다."), ["h", "p"]);
  assert.deepEqual(kinds("# 규칙\n- 싱글 배틀\n- 레벨 50"), ["h", "ul"]);
  assert.deepEqual(kinds("#해시태그 아님"), ["p"]);
  assert.deepEqual(kinds("【 구축 경위 】\n처음에는 이렇게 짰습니다.\n\n◎ 개체 소개"), ["h", "p", "h"]);
  assert.deepEqual(kinds("1. 한카리아스\n선발로 가장 많이 나왔습니다.\n2. 메타그로스\n마무리를 맡았습니다."), ["sub", "p", "sub", "p"], "a numbered line with its words under it is a small heading");
  assert.deepEqual(kinds("1. 신청\n2. 파티 제출\n3. 대진 확인\n그 밖의 것은 운영진에게 물어봐 주세요."), ["ul", "p"], "the last of a list stays in the list");
  assert.deepEqual(kinds("📋 규칙\n1. 구성\n- 여섯 마리\n2. 기준\n- 처음 나온 세대"), ["h", "sub", "ul", "sub", "ul"], "a numbered heading after a list is still a heading, and the one over them all is larger");
});
test("a line under a line stays near it, a blank line opens a new paragraph, and depth follows the indent", () => {
  assert.deepEqual(proseOf("첫 줄입니다.\n둘째 줄입니다.\n\n새 문단입니다.").map(p => Boolean(p.near)), [false, true, false]);
  assert.deepEqual(proseOf("- 가\n  - 나\n    - 다")[0].items.map(i => i.depth), [0, 1, 2]);
});
test("no letter of the writer's is dropped", () => {
  const text = "# 제목\n\n<요약>\n가. 나 **다** [라](https://a.b/c)\n1. 마\n2) 바\n * 사\n\n원문: https://a.b/c";
  const all = proseOf(text).flatMap(p => p.items ? p.items.map(i => (i.n || "") + i.text) : [p.text]).join("");
  const bare = s => s.replace(/[\s#<>*.]/g, "");
  assert.equal(bare(all), bare(text));
});

test("bold, markdown links and bare links become parts; the rest stays text", () => {
  assert.deepEqual(inlineOf("NPC [목록](https://docs.google.com/x?a=1#b)을 보세요"), [{ text: "NPC " }, { text: "목록", href: "https://docs.google.com/x?a=1#b" }, { text: "을 보세요" }]);
  assert.deepEqual(inlineOf("**필수** 확인: https://ypl.gg/a."), [{ text: "필수", bold: true }, { text: " 확인: " }, { text: "https://ypl.gg/a", href: "https://ypl.gg/a" }, { text: "." }]);
  assert.deepEqual(inlineOf("그냥 글"), [{ text: "그냥 글" }]);
});
