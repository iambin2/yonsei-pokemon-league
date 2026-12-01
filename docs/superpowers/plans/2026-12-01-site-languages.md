# 사이트 언어 전환 (한국어, English, 日本語) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 방문자가 보는 사이트 전체를 한국어, 영어, 일본어 중 하나로 읽을 수 있게 하고, 기기마다 고른 언어를 기억한다.

**Architecture:** 화면 문구는 한국어 원문 그대로를 키로 하는 사전(`src/i18n/en.json`, `src/i18n/ja.json`)을 거친다. 코드는 `t("한국어 원문 {0}", [값])`로 쓰고, 한국어는 사전 없이 원문을 채운다. 게임 데이터(배틀 메시지, 이름, 설명)는 지금처럼 스크립트가 언어별 JSON을 만들고, 언어를 바꾸면 그 언어의 파일을 불러온다. 배틀 화면에 먼저 넣은 `L("한국어", "English")`는 코드 변환 스크립트로 `t()`와 `en.json`에 옮긴다.

**Tech Stack:** React 18 + Vite, plain ES modules, `node:test`, Python fontTools (글꼴 슬라이스), Showdown `data/text` (MIT), PokeAPI CSV (BSD-3).

**Spec:** 이 세션에서 정한 범위(2026-12-01, 사용자 "이 범위로 진행"): 방문자 화면 전체(약 2,200줄), 관리자와 개발 도구 제외(약 630줄), 데이터베이스에 쓰인 글(공지 본문, 게시글, 대회 이름, 선수 이름, 대진 라벨) 제외, 일본어 글꼴 추가, 한국어 문장 키 사전 방식, 배틀의 `L()` 이관.

## Global Constraints

- 언어 값은 `"ko" | "en" | "ja"` 셋뿐이다. 기본은 `"ko"`. 저장 키는 `ypl:lang:v1`이고, 배틀에서 먼저 쓴 `ypl-battle:lang:v1`이 있으면 한 번 읽어 옮긴다.
- 한국어 화면은 이번 작업 전과 글자 하나 다르지 않아야 한다(`t()`가 원문을 그대로 채운다). 기존 테스트는 바꾸지 않고 통과해야 한다.
- 관리자 파일(`src/admin/**`, `AdminEditors.jsx`, `BracketWizard.jsx`, `BracketApply.jsx`, `LinkRequests.jsx`, `ClientErrors.jsx`, `DevKitPage.jsx`, `BattleLabPage.jsx`, `ChampionsBracketControls.jsx`, `adminTasks.js`, `changeLog.js`)는 번역하지 않는다.
- 데이터베이스와 RPC가 돌려주는 글(오류 문구 포함)은 받은 그대로 보인다.
- 영어: sentence case, 느낌표 없음(게임 메시지 원문 제외), em dash 없음, 가운뎃점(·) 없음. 일본어: です・ます체, 느낌표 없음(게임 메시지 원문 제외), 가운뎃점 대신 쉼표(、). 게임 고유명사는 그 언어판 게임의 공식 이름(쇼다운과 PokeAPI가 주는 이름)을 쓴다. 도전의 탑은 Challenge Tower / チャレンジタワー.
- 디자인 규칙(DESIGN.md)은 언어와 상관없이 같다. 새 색, 새 크기, 새 부품을 만들지 않는다. 언어 스위치는 상단 바의 기존 "화면" 메뉴 안에 둔다.
- 다운로드(일본어 글꼴)는 받기 전에 이름, 출처, 크기를 사용자에게 묻는다(CLAUDE.md "Originals are looked at").
- 커밋 메시지는 네 절(문제 인식, 사고 과정, 기획 방향성, 프롬프트 (사용자 지시))을 갖춘다.

## Review Focus

1. 사전에 없는 문장: 영어나 일본어에서 키가 빠지면 한국어 원문이 그대로 보여야 하고(빈칸이나 키 이름이 아니라), 테스트가 빠진 키를 이름으로 알려야 한다. Task 2의 `catalogCoverage` 테스트가 잡는다.
2. 자리표시자 불일치: 한국어 `{0}`, `{1}`이 번역문에 빠지거나 남으면 값이 사라진다. Task 2의 같은 테스트가 키마다 자리표시자 집합을 비교한다.
3. 언어를 바꾼 직후의 화면: 이미 그려진 목록, 열린 시트, 진행 중인 배틀 로그가 새 언어로 다시 그려져야 한다. Task 1의 `useLang` 재렌더 테스트와 Task 9의 브라우저 확인이 잡는다.
4. 조사가 붙은 이름: 한국어 `{0:topic}`이 영어와 일본어에서 조사 없이 이름만 남아야 한다. Task 1의 `t` 테스트가 잡는다.
5. 일본어 글꼴이 없는 글자: 사전과 게임 데이터의 한자가 슬라이스에 빠지면 다른 글꼴로 섞여 보인다. Task 4의 슬라이스 스크립트가 사전과 데이터에서 글자를 모으고, 빠진 글자 수를 출력해 0이어야 한다.

---

### Task 0: 배틀 영어 작업 커밋

이 계획 전에 끝낸 배틀 화면 영어 전환(`src/services/battleLang.js`, `L()`, `battle-text-en.json`, `battle-info-en.json`)이 아직 커밋되지 않았다. 이 계획은 그 위에서 시작한다.

- [ ] **Step 1:** Run: `npm test` Expected: 714 pass, 0 fail
- [ ] **Step 2: Commit** (지금 바뀐 파일 전부, `docs/db/README.md`는 이 작업과 무관하므로 빼고)

### Task 1: 언어 상태와 `t()`

**Files:**
- Create: `src/i18n/lang.js`, `src/i18n/t.js`, `src/i18n/en.json` (`{}`), `src/i18n/ja.json` (`{}`)
- Modify: `src/services/battleLang.js` (`lang.js`를 다시 내보내는 얇은 층으로 줄이고, Task 3에서 지운다)
- Test: `tests/i18n.test.mjs`

**Interfaces:**
- Produces (`src/i18n/lang.js`): `LANGS = [["ko","한국어"],["en","English"],["ja","日本語"]]`, `lang(): "ko"|"en"|"ja"`, `setLang(next)`, `onLang(listener) => unsubscribe`, `useLang()` (React `useSyncExternalStore`). `setLang`는 `document.documentElement.lang`도 바꾼다.
- Produces (`src/i18n/t.js`): `t(ko: string, values?: any[]): string`, `loadCatalog(lang): Promise<void>` (en/ja JSON을 동적 import로 한 번 불러 둔다), `catalogReady(): boolean`.
- 사전 값은 문자열, 또는 영어 복수형을 위한 `{ "one": "...", "other": "..." }`(첫 값 `values[0] === 1`이면 one).
- 자리표시자: `{0}`, `{1}` …, 한국어에서만 뒤에 조사 수식어를 붙일 수 있다: `{0:topic}`, `{0:subject}`, `{0:object}`, `{0:conjunctive}`, `{0:directional}` (`src/services/josa.js`의 `josa`). 번역문에서는 수식어를 쓰지 않는다.

- [ ] **Step 1: Write the failing test** (`tests/i18n.test.mjs`)

```js
test("ko fills the source itself, particles chosen by the name", () => {
  setLangForTest("ko");
  assert.equal(t("{0:subject} 기권했다.", ["리자몽"]), "리자몽이 기권했다.");
  assert.equal(t("저장한 팀 {0}개", [3]), "저장한 팀 3개");
});
test("en and ja read the catalog, and a missing key falls back to the Korean", () => {
  setCatalogForTest("en", { "{0:subject} 기권했다.": "{0} forfeited.", "저장한 팀 {0}개": { one: "{0} saved team", other: "{0} saved teams" } });
  setLangForTest("en");
  assert.equal(t("{0:subject} 기권했다.", ["Charizard"]), "Charizard forfeited.");
  assert.equal(t("저장한 팀 {0}개", [1]), "1 saved team");
  assert.equal(t("저장한 팀 {0}개", [2]), "2 saved teams");
  assert.equal(t("사전에 없는 문장"), "사전에 없는 문장");
});
test("the old battle key moves over once", () => {
  storage.setItem("ypl-battle:lang:v1", "en");
  assert.equal(readStoredLang(storage), "en");
  assert.equal(storage.getItem("ypl:lang:v1"), "en");
});
```

`setLangForTest`, `setCatalogForTest`, `readStoredLang(storage)`는 `t.js`와 `lang.js`가 테스트용으로 내보낸다(이름에 ForTest가 붙은 것만).

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/i18n.test.mjs`
Expected: FAIL, `Cannot find module '../src/i18n/t.js'`

- [ ] **Step 3: Implement `lang.js` and `t.js`**

`lang()`가 `"ko"`가 아니면 `App.jsx`가 첫 렌더 전에 `loadCatalog(lang())`를 기다린다(그동안 기존 로더). `setLang`은 사전을 먼저 불러온 뒤 알린다.

- [ ] **Step 4: Run test to verify it passes**

Run: `node tests/i18n.test.mjs`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit** (`src/i18n/*`, `src/services/battleLang.js`, `tests/i18n.test.mjs`)

### Task 2: 사전 검사 테스트

**Files:**
- Create: `scripts/i18n-keys.mjs` (src에서 `t("…")`, `` t(`…`) `` 첫 인자 문자열을 모으는 함수 `collectKeys(files): Map<key, file[]>`와 번역 안 된 한국어를 찾는 `findUnwrapped(files): {file,line,text}[]`)
- Test: `tests/i18nCatalog.test.mjs`

**Interfaces:**
- Consumes: Task 1의 사전 형식.
- Produces: `npm run i18n:keys` (package.json): 사전에 없는 키를 `en.json`, `ja.json`에 값 `null`로 추가하고 쓰이지 않는 키를 지운다. 번역가(사람이나 에이전트)는 `null`을 채운다.

- [ ] **Step 1: Write the failing test**

```js
test("every t() key has an English and a Japanese entry with the same placeholders", () => {
  const keys = collectKeys(sourceFiles());
  for (const lang of ["en", "ja"]) {
    const catalog = readCatalog(lang);
    const missing = [...keys.keys()].filter(k => typeof catalog[k] !== "string" && typeof catalog[k]?.other !== "string");
    assert.deepEqual(missing, [], `${lang}.json is missing`);
    for (const k of keys.keys()) assert.deepEqual(holes(valueOf(catalog[k])), holes(k).map(h => h.split(":")[0]), `${lang}: ${k}`);
  }
});
test("no visitor file shows Korean outside t()", () => {
  assert.deepEqual(findUnwrapped(visitorFiles()), []);
});
```

`visitorFiles()`는 `src/pages`, `src/components`, `src/services`의 `.js/.jsx`에서 Global Constraints의 관리자 파일과 `src/data/**`를 뺀 것. 주석, `t()`의 첫 인자, 정규식 리터럴, 객체 키로 쓰인 한국어(`{ 공개: "open" }`)는 `findUnwrapped`가 건너뛴다. 데이터 키처럼 한국어 값이 남아야 하는 줄은 그 줄 끝 `// i18n-keep: 이유` 주석으로만 건너뛴다.

- [ ] **Step 2: Run to verify it fails**

Run: `node tests/i18nCatalog.test.mjs`
Expected: FAIL, 두 번째 테스트가 약 2,860줄을 나열한다(첫 테스트는 키가 없어 통과).

- [ ] **Step 3: Implement `scripts/i18n-keys.mjs`**

배틀 작업에 쓴 스캐너(주석 제거 후 한글이 남은 줄)를 바탕으로 한다. 두 번째 테스트는 Task 8이 끝날 때까지 실패한다. 그동안은 `I18N_PENDING` 목록(아직 옮기지 않은 파일)에 든 파일을 건너뛰고, 각 화면 Task가 자기 파일을 목록에서 지운다.

- [ ] **Step 4: Run to verify it passes with every file in `I18N_PENDING`**

Run: `node tests/i18nCatalog.test.mjs`
Expected: PASS

- [ ] **Step 5: Commit**

### Task 3: 배틀의 `L()`을 `t()`로 옮기기

**Files:**
- Create: `scripts/codemod-l-to-t.mjs` (한 번 쓰고 지운다)
- Modify: `src/pages/BattlePage.jsx`, `src/pages/battle/*.jsx|js`, `src/services/{battleService,battleDamage,cpuLevels,streak}.js`, `src/components/common/StandTable.jsx`, `src/i18n/en.json`
- Delete: `src/services/battleLang.js` (부르는 곳은 `src/i18n/lang.js`와 `t.js`로)

**Interfaces:**
- Consumes: Task 1의 `t`, `useLang`, `lang`.
- `liveRow(key, ...words)`의 `[ko, en]` 쌍은 `liveRow(key, "한국어")`가 되고 getter가 `t("한국어")`를 읽는다. `wordTable({ k: [ko, en] })`도 같다. `trainerName`은 `src/i18n/lang.js`로 옮긴다. `StandTable`의 `en` prop은 지우고 안에서 `t()`를 쓴다.

- [ ] **Step 1:** 변환 스크립트: `L(a, b)`의 `a`가 템플릿이면 `${expr}`를 순서대로 `{0}`, `{1}`로 바꾸고, `b` 안의 같은 `expr`를 같은 번호로 바꿔 `en.json[a'] = b'`에 쓴다. `L(…josa(x, "subject")…)`는 `{0:subject}`가 된다. 일치하지 않는 호출(식이 다른 것)은 바꾸지 않고 목록으로 출력한다.
- [ ] **Step 2:** 실행하고, 출력된 남은 호출을 손으로 옮긴다. `grep -rn "\bL(" src`가 비어야 한다.
- [ ] **Step 3:** 배틀 키를 `ja.json`에 `null`로 넣는다(`npm run i18n:keys`). Run: `npm test` Expected: `i18nCatalog`의 첫 테스트만 FAIL하고 빠진 키가 모두 `ja`이며, 나머지는 PASS. Task 5의 Step 5가 이 실패를 PASS로 만든다.
- [ ] **Step 4:** 브라우저로 컴퓨터 배틀 하나를 영어로 진행해 이번 세션의 결과와 같은지 본다(로비, 선출, 로그, 메뉴).
- [ ] **Step 5: Commit**

### Task 4: 일본어 글꼴

**Files:**
- Create: `public/fonts/<일본어 글꼴>/` (원본과 OFL), `scripts/build-font-slices.py`에 일본어 슬라이스 추가
- Modify: `src/styles/tokens.css`(슬라이스 블록은 스크립트가 씀, `--font` 묶음에 일본어 글꼴 추가), `index.html`, `DESIGN.md` "Typesetting"과 CLAUDE.md의 "One font stack" 줄

**Interfaces:**
- Produces: `--font`가 `Albert Sans, Freesentation, <일본어 글꼴>` 순서. 일본어 글꼴은 `:lang(ja)`일 때만 preload한다(한국어 방문자는 받지 않는다).

- [ ] **Step 1:** 사용자에게 묻는다: 후보는 Noto Sans JP(Google Fonts 저장소, OFL, 가변 글꼴 약 9MB 원본, 슬라이스 후 첫 화면 약 300KB 예상)와 M PLUS 1p(OFL). Freesentation의 획 굵기와 가장 가까운 것을 400, 600, 700에서 나란히 찍은 시안(같은 일본어 문장, 390폭)을 보여 주고 고르게 한다.
- [ ] **Step 2:** 고른 글꼴을 받고, 슬라이스 스크립트가 `ja` core(가나, `ja.json`과 `battle-text-ja.json`, `battle-info-ja.json`, 일본어 이름 표에 나오는 한자)와 rest(나머지 CJK 통합 한자)로 자른다. 스크립트는 core에서 빠진 글자 수를 출력한다.
- [ ] **Step 3:** Run: `npm run font:slices` Expected: "ja core missing: 0"
- [ ] **Step 4:** Run: `node tests/designLaw.test.mjs` Expected: PASS
- [ ] **Step 5: Commit**

### Task 5: 일본어와 영어 게임 데이터

**Files:**
- Modify: `scripts/build-battle-text.mjs` (`battle-text-ja.json`: `ja/*.ts`, 빠진 줄은 영어로), `scripts/build-battle-info.mjs` (`battle-info-ja.json`: PokeAPI `languages.csv`의 `ja` 우선, 없으면 `ja-Hrkt`), `scripts/build-champions-data.mjs`(`speciesNames`에 `japaneseById` 추가)
- Create: `scripts/build-names-ja.mjs`(PokeAPI의 기술, 도구, 특성, 성격 일본어 이름으로 `src/data/names-ja.json`을 만든다. 한국어 표 `teamBuilderLocalization.js`는 손으로 쓴 표라 그대로 둔다. 영어는 쇼다운 원문이라 표가 없다), package.json `data:names-ja`
- Modify: `src/pages/BattlePage.jsx` `useResources` (언어별 세 파일), `src/services/teamBuilderCore.js` 635, 639, 781-783, 869, 874줄(`KO.` 대신 `namesFor(lang())`)
- Test: `tests/battleTextLangs.test.mjs`

**Interfaces:**
- Produces: `namesFor(lang): { moves, items, abilities, natures }` (`ko`는 `KO`, `ja`는 `names-ja.json`을 동적으로 불러 둔 것, `en`은 빈 표라서 영어 원문이 그대로), `speciesLabel(record, lang)`.

- [ ] **Step 1: Write the failing test**

```js
test("Japanese battle text speaks Japanese", () => {
  const ja = JSON.parse(readFileSync("src/data/battle-text-ja.json", "utf8"));
  assert.equal(ja.pokedex.charizard, "リザードン");
  assert.equal(ja.moves.flamethrower.name, "かえんほうしゃ");
  assert.match(ja.default.default.opposingPokemon, /相手/);
});
test("the builder names a move in the chosen language", () => {
  assert.equal(namesFor("ja").moves.flamethrower, "かえんほうしゃ");
  assert.equal(namesFor("en").moves.flamethrower, undefined);
});
```

- [ ] **Step 2:** Run: `node tests/battleTextLangs.test.mjs` Expected: FAIL (파일 없음)
- [ ] **Step 3:** 스크립트를 고치고 `node scripts/build-battle-text.mjs`, `npm run data:battle-info`, `npm run data:champions`, `npm run data:names-ja`를 실행한다. 쇼다운 일본어 `default.ts`의 `null`(번역 없음)은 영어 줄을 쓰지 않고 이 Task에서 `JA_FILL`(한국어의 `KO_FILL`처럼)로 채운다. 채운 줄은 일본어판 게임 메시지를 찾아본 것만 쓴다(CLAUDE.md "Originals are looked at").
- [ ] **Step 4:** Run: `node tests/battleTextLangs.test.mjs && npm test` Expected: PASS
- [ ] **Step 5:** `ja.json`의 배틀 키(Task 3에서 `null`로 넣은 것)를 채운다. Run: `node tests/i18nCatalog.test.mjs` Expected: 첫 테스트 PASS
- [ ] **Step 6: Commit**

### Task 6: 날짜, 숫자, 문서 제목, 언어 스위치

**Files:**
- Modify: `src/services/dateFormat.js`, `src/components/common/Board.jsx:10` (`koNumber`), `src/components/layout/title.js`, `src/components/layout/SiteHeader.jsx`(화면 메뉴), `src/components/layout/themes.js`, `src/App.jsx`, `index.html`(`lang` 초기값은 head 스크립트에서 저장값으로)
- Test: `tests/dateFormat.test.mjs`(있는 파일에 추가)

**Interfaces:**
- Produces: `formatDate(value, { now, time, lang })`, `dotDate(value, lang)`: `lang` 기본값은 `lang()`. 영어는 `Oct 4 (Sun)`, `Oct 4, 2025 (Sat)`, `Aug 2026`, `4:00 PM`. 일본어는 `10月4日(日)`, `2025年10月4日(土)`, `2026年8月`, `午後4:00`. `koNumber`는 이름을 그대로 두고 `Intl.NumberFormat(lang())`를 쓴다.

- [ ] **Step 1: Write the failing test**

```js
test("dates in each language", () => {
  const now = new Date(2026, 0, 1);
  assert.equal(formatDate("2026-10-04", { now, lang: "ko" }), "10월 4일 (일)");
  assert.equal(formatDate("2026-10-04", { now, lang: "en" }), "Oct 4 (Sun)");
  assert.equal(formatDate("2025-10-04", { now, lang: "en" }), "Oct 4, 2025 (Sat)");
  assert.equal(formatDate("2026-10-04", { now, lang: "ja" }), "10月4日(日)");
  assert.equal(formatDate("2026-10-04T07:00:00Z", { now, lang: "ja", time: true }), "10月4日(日) 午後4:00");
});
```

(마지막 값은 테스트를 Asia/Seoul로 돌린다: 기존 테스트가 시간대를 맞추는 방식을 따른다.)

- [ ] **Step 2:** Run: `node tests/dateFormat.test.mjs` Expected: FAIL
- [ ] **Step 3:** 구현. 화면 메뉴(`SiteHeader`의 "화면" `Menu`)에 테마 항목 아래 `t("언어")` 묶음으로 `LANGS`를 그 언어 자신의 이름으로 놓는다. 배틀의 `LangQuestion`은 그대로 두되 `LANGS` 셋을 보인다.
- [ ] **Step 4:** Run: `node tests/dateFormat.test.mjs && npm test` Expected: PASS
- [ ] **Step 5:** 화면 메뉴를 390과 1440, 두 테마에서 찍어 사용자에게 보인다(새 모양이므로 CLAUDE.md "Drafts before a new look"). 승인 뒤 커밋.

### Task 7: 화면 묶음별 번역 (여덟 묶음, 서로 독립)

각 묶음은 같은 절차를 따른다: 파일의 한국어 화면 문구를 `t()`로 감싸고(`L()`과 같은 규칙: 모듈 상수는 그릴 때 읽기, 조사는 자리표시자 수식어로), `npm run i18n:keys`로 키를 넣고, 영어와 일본어를 채우고, 자기 파일을 `I18N_PENDING`에서 지운다.

| 묶음 | 파일 | 한국어 줄 수 |
|---|---|---|
| 7a 껍데기와 홈 | `HomePage`, `AboutPage`, `MorePage`, `PrivacyPage`, `StatusPage`, `SiteHeader`, `SiteFooter`, `Navigation`, `src/components/common/*` | 약 260 |
| 7b 공지, 게시판, 알림 | `NewsPage`, `BoardPage`, `AlertsPage`, `PushControl`, `communityStore`, `communityItems`, `announcementPush`, `announcementPushPolicy` | 약 270 |
| 7c 기록 | `RecordsPage`, `recordsAnalytics`, `normalizedRecordsProjection`, `normalizedRecordsService`, `recordsExport`, `recordsPresentation`, `recordsPokemon` | 약 235 |
| 7d 대진표 | `BracketsPage`, `src/pages/brackets/*`, `bracketProjection`, `bracketMatchSnapshot`, `bracketWinnerPlan`, `bracketTeamParticipants`, `bracketResultSnapshot`, `bracketRankingAwardSnapshot` | 약 470 |
| 7e 챔피언, 칭호, 명예의 전당 | `ChampionsPage`, `TitlesPage`, `championsService`, `championsCore`, `titleLooks`, `titleAwards`, `titleMedal`, `TitleFaces`, `hallOfFamePresentation`, `ChampionSheet`, `ChampionPlaques` | 약 225 |
| 7f 팀 빌더와 계산기 | `TeamBuilderPage`, `src/pages/builder/*`, `BuilderPanels`, `teamBuilderCore`, `CalculatorPage`, `calculatorCore`, `TeamSheet`, `teamSheetImage` | 약 490 |
| 7g 대회 등록과 제출 | `normalizedCompetitionService`, `normalizedParticipantService`, `teamSubmission`, `finalSubmissionLifecycle`, `eventName`, `visitorAuth`, `AccountKeys` | 약 270 |
| 7h 나머지 공용 서비스 | `i18nCatalog` 테스트가 남은 것으로 보여 주는 파일 | 약 115 |

**각 묶음의 단계:**
- [ ] **Step 1:** Run: `node tests/i18nCatalog.test.mjs` 이 묶음의 파일을 `I18N_PENDING`에서 지운 상태로. Expected: FAIL, 이 묶음 파일들의 줄만 나열.
- [ ] **Step 2:** 감싸기. 서비스의 오류문 중 관리자만 보는 것은 `// i18n-keep: 관리자만 봄`으로 둔다.
- [ ] **Step 3:** Run: `npm run i18n:keys` 후 `en.json`, `ja.json`의 이 묶음 `null`을 채운다.
- [ ] **Step 4:** Run: `node tests/i18nCatalog.test.mjs && npm test` Expected: PASS
- [ ] **Step 5:** 이 묶음의 화면을 세 언어, 390과 1440, 두 테마로 찍고 넘치거나 잘리는 글을 고친다(영어와 일본어는 한국어보다 길거나 짧다; 디자인 값은 바꾸지 않고 문구를 줄인다).
- [ ] **Step 6: Commit** (묶음마다 하나)

7a는 다른 묶음보다 먼저 한다(공용 부품의 문구를 다른 묶음이 함께 쓴다). 나머지 일곱 묶음은 서로 파일이 겹치지 않아 동시에 할 수 있지만, `en.json`과 `ja.json`은 모두가 쓰므로 묶음마다 `npm run i18n:keys`를 다시 돌리고 충돌은 키 단위로 합친다.

### Task 8: 규칙 문서

**Files:**
- Modify: `DESIGN.md` Voice and tone(영어와 일본어 문체, Global Constraints의 문장을 그대로), `CLAUDE.md`(Architecture에 `src/i18n/`, Commands에 `npm run i18n:keys`, Product and design constraints의 "Korean copy" 줄에 사전 규칙), `docs/ADDING_A_FEATURE.md`(새 화면의 문구는 `t()`로)
- Modify: `scripts/i18n-keys.mjs`에서 `I18N_PENDING` 상수 삭제

- [ ] **Step 1:** Run: `grep -n "I18N_PENDING" -r scripts tests` Expected: 목록이 빈 배열인 줄 하나뿐. 상수를 지운다.
- [ ] **Step 2:** Run: `npm test && npm run build` Expected: 전부 PASS, 빌드 경고 없음
- [ ] **Step 3: Commit**

### Task 9: 전체 확인

- [ ] **Step 1:** 세 언어로 각각: 홈 → 공지 하나 → 기록 → 대진표 → 팀 빌더에서 팀 하나 만들기 → 계산기 → 배틀 열기에서 컴퓨터와 한 판 → 도전의 탑 탭. 각 화면을 390과 1440, 두 테마로 찍어 접촉 시트로 만든다.
- [ ] **Step 2:** 진행 중인 배틀에서 언어를 바꿔 로그가 새 언어로 다시 읽히는지 본다. 상단 메뉴에서 바꾼 언어가 배틀 메뉴에도 같게 보이는지 본다.
- [ ] **Step 3:** 사용자에게 접촉 시트와 함께, 확인하지 못한 것(서버가 필요한 도전의 탑 진행, 방 대전, 제출)을 적어 보고한다. 일본어는 원어민 검토를 받기 전까지 미리보기로 둘지 사용자에게 묻는다.
