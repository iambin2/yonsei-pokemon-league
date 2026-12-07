# ?붾뱶 ?좊꼫癒쇳듃 ?꾨㈃ 媛쒗렪 援ы쁽 怨꾪쉷

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** ?붾뱶 ?좊꼫癒쇳듃瑜?66 National Dex 湲곕? 蹂댁옣 ?쒕옒?꾪듃 + 8??Bo1 ?쇱씠釉?釉뚮옒??+ ?ㅼ뭅?고듃/?쒕떇 蹂댁긽 + ?ㅼ씠?섎? 移대찓?셋?? 湲곕? 而룹씤쨌湲곕? ??蹂?졖텻PC ??ш? ?댁븘?덈뒗 吏꾩쭨 ?ъ폆紐?諛고? 寃뚯엫?쇰줈 媛쒗렪?쒕떎.

**Architecture:** 濡쒕퉬 ??`world-tournament.css`)? YPL League Almanac 洹쒖튃???꾧꺽??以?섑븯怨? ?좊꼫癒쇳듃 ?멸쾶???뚮젅?????쒕옒?꾪듃쨌?쇱씠釉?釉뚮옒?력톅S ?섏씠?ㅼ삤?꽷룹뒪移댁슦??蹂댁긽쨌?곗듅 ?愿?씲룸같? 湲곕? 而룹씤)? `world-tournament-play.css`濡?遺꾨━?쒕떎. ?붿쭊? `supabase/functions/battle/fourGimmicks.mjs`??`gen9ypl4gimmicks` ?щ㎎??洹몃?濡??ъ슜?섎ŉ, 留덉씪?ㅽ넠 1(肄붿뼱 寃뚯엫 猷⑦봽)怨?留덉씪?ㅽ넠 2(諛고? ?꾪뙆誘?& ?쒕꽕留덊떛)濡??섎늻??援ы쁽?쒕떎.

**Tech Stack:** React 18, Vite, `@pkmn/sim` (`gen9ypl4gimmicks`), WebGL2 (`gl.js`, `stageFx.js`), Web Animations / CSS, `node:test`

**Spec:** `docs/superpowers/specs/2026-12-07-world-tournament-overhaul-design.md`

## Global Constraints

- 濡쒕퉬 ??`src/styles/world-tournament.css`)? YPL League Almanac 洹쒖튃(?좏겙, 1px/2px 猷? `Fig`, `StandTable`, `Dock`)??100% ?좎??쒕떎.
- ?멸쾶???뚮젅????`src/styles/world-tournament-play.css`)? `tests/designLaw.test.mjs`??`STAGE` 諛곗뿴怨?`docs/design/BATTLE.md`???깅줉??寃뚯엫 ???곗텧???덉슜?쒕떎.
- 4? 湲곕? ?붿쭊(`fourGimmicks.mjs`)??`gen9ypl4gimmicks` ?щ㎎, `dynamaxLevel: 0`(1.5諛?HP), 1?ъ폆紐?1湲곕? 洹쒖튃??洹몃?濡??ъ슜?쒕떎.
- ?쇰컲 諛고? 諛??꾩쟾????湲곗〈 ?붾㈃쨌怨좎젙 移대찓??`CAMERA_MOVES = false`)쨌?곗텧? 100% 蹂댁〈?쒕떎.
- 紐⑤뱺 ?ъ슜???硫?臾몄옄?댁? `t()`濡?媛먯떥怨?`src/i18n/en.json`, `src/i18n/ja.json` ?ㅻ? ?좎??쒕떎. ?쒓뎅?대뒗 ?⑸땲?ㅼ껜, ?먮굦??湲덉?, 以묒젏(`쨌`) 湲덉?.
- `prefers-reduced-motion` ???諛???湲곗? 50ms ?꾨젅???덉궛 以??

## Review Focus

- `DRAFT_POOL` 60醫??댁긽 ?꾩썝??`validateTeam(FOUR_GIMMICKS_FORMAT_ID, [mon]) === null`???듦낵?댁빞 ?쒕떎 (Restricted Legendary, Mythical, Gen 9 NatDex 誘몄뒿??湲곗닠 湲덉?).
- `buildTournamentDraft()`???щ’ 0 硫붽??ㅽ넠 ?명솚, ?щ’ 1 Z?щ━?ㅽ깉 ?명솚, ???щ’ 以묐났 醫낆” 0嫄댁쓣 蹂댁옣?댁빞 ?쒕떎.
- `applyScoutSwap()`? ?대? ???뚰떚???덈뒗 醫낆”??以묐났 ?ㅼ뭅?고듃?섏? 紐삵븯?꾨줉 諛⑹뼱?댁빞 ?쒕떎.
- `finishTournamentSet()`?먯꽌 臾댁듅遺(`tie`)???⑤같濡?泥섎━?섏? ?딄퀬 ?쇱슫???ㅼ퐫?대? ?좎???梨?釉뚮옒?룹쑝濡?蹂듦??댁빞 ?쒕떎.
- 18??`WORLD_TRAINERS` ?꾩썝??`signatureGimmick`怨?4醫????`intro`, `gimmick`, `clutch`, `defeat`)瑜?`ko`/`en`/`ja` 紐⑤몢 蹂댁쑀?댁빞 ?쒕떎.

---

### 留덉씪?ㅽ넠 1: 肄붿뼱 寃뚯엫 猷⑦봽

- [x] **Task 1: 66 National Dex 湲곕? 蹂댁옣 6?щ’ ?쒕옒?꾪듃 ? & ?쒕퉬??(`src/services/worldTournamentDraft.js`)**
  - Create: `src/services/worldTournamentDraft.js`
  - Exports: `DRAFT_POOL` (60+醫?, `DRAFT_SLOT_META`, `buildTournamentDraft(rng)`, `assembleDraftTeam(draft, picks)`, `applyScoutSwap(team, dropIndex, incomingMon)`, `applyQuickTune(team, memberIndex, patch)`
  - Verify: `DRAFT_POOL` ?꾩썝 `validateTeam(FOUR_GIMMICKS_FORMAT_ID, [set]) === null`

- [x] **Task 2: NPC ?쒓렇?덉쿂 湲곕? & ?ㅺ뎅??諛고? ???(`src/services/worldTournamentRoster.js`)**
  - Modify: `src/services/worldTournamentRoster.js`
  - Add: 18??媛곴컖??`signatureGimmick` 諛?`lines` (`intro`, `gimmick`, `clutch`, `defeat` 횞 `ko`/`en`/`ja`), `trainerLine(trainer, kind, lang)` export

- [x] **Task 3: 8??Bo1 3?곗쟾 & ?댁븘?덈뒗 釉뚮옒???곹깭 癒몄떊 (`src/services/worldTournament.js`)**
  - Modify: `src/services/worldTournament.js`
  - Update: `TOURNAMENT_ROUNDS`(Bo1 3?곗쟾), `buildBracket`(8??留ㅼ튂 ?몃━), `createTournamentRun`(?쒕옒?꾪듃/吏곸젒 ?뚰떚 吏??, `startTournamentSet`(???쇱슫??4? 湲곕? ?덉슜), `finishTournamentSet`(諛섎???釉뚮옒??吏꾪뻾 + `reward` ?꾩씠), `TOURNAMENT_RUN_KEY = "ypl-battle:world-tournament:run:v2"`
  - Add: `pickDraftSlot`, `confirmTournamentDraft`, `enterVsFaceoff`, `resolveTournamentReward`

- [x] **Task 4: ?⑥쐞 ?뚯뒪??蹂닿컯 (`tests/worldTournament.test.mjs`)**
  - Modify: `tests/worldTournament.test.mjs`
  - Add: `DRAFT_POOL` 洹쒖젙 ?듦낵, `buildTournamentDraft` 湲곕?/鍮꾩쨷蹂?蹂댁옣, Bo1 ?쒕옒?꾪듃?믪뒪移댁슦?멤넂?쒕떇?믪슦???꾩껜 猷⑦봽, 18??????쒓렇?덉쿂 湲곕? 寃利?  - Run: `node tests/worldTournament.test.mjs`

- [x] **Task 5: ?멸쾶???뚮젅???덉씠???ㅽ???遺꾨━ (`src/styles/world-tournament-play.css`)**
  - Create: `src/styles/world-tournament-play.css`
  - Modify: `src/main.jsx`, `tests/designLaw.test.mjs`, `docs/design/BATTLE.md`
  - Includes: ?쒕옒?꾪듃 蹂대뱶, ?쇱씠釉?8??釉뚮옒???몃━, VS ?섏씠?ㅼ삤??而룹씤, ?ㅼ뭅?고듃 鍮꾧탳, ?곗듅 ?愿??諛섏쓳???ㅽ???諛?`prefers-reduced-motion` ???
- [x] **Task 6: ?붾뱶 ?좊꼫癒쇳듃 UI ?꾨㈃ 媛쒗렪 (`WorldTournament.jsx`, `TournamentEmblems.jsx`, `world-tournament.css`)**
  - Modify: `src/pages/battle/WorldTournament.jsx`, `src/pages/battle/TournamentEmblems.jsx`, `src/styles/world-tournament.css`
  - Components: `WorldTournamentOpen`(濡쒕퉬), `TournamentDraft`, `LiveBracket`, `VsFaceoff`, `RewardScout`, `ChampionCoronation`
  - Cleanup: ??`SideboardIntermission` 誘몄궗??CSS ?뺣━

---

### 留덉씪?ㅽ넠 2: 諛고? ?꾪뙆誘?& ?쒕꽕留덊떛 ?곗텧

- [x] **Task 7: ?좊꼫癒쇳듃 ?꾩슜 ?ㅼ씠?섎? 移대찓??(`src/pages/battle/gl.js`, `src/pages/battle/Stage.jsx`, `src/pages/BattlePage.jsx`)**
  - `Stage`??`dynamicCamera` prop 異붽? (?붾뱶 ?좊꼫癒쇳듃 諛고??먯꽌留?`true`)
  - 怨듦꺽 ?ъ빱?? 湲됱냼/?쎌젏 ?꾪뙥??以? KO ?щ줈紐⑥뀡 ?대줈利덉뾽, 湲곕? 諛쒕룞 洹뱀쟻 以?諛?愿묎컖 蹂듦?

- [x] **Task 8: 4? 湲곕? ?쒕꽕留덊떛 而룹씤 & 湲곕? ??蹂??(`src/pages/battle/Stage.jsx`, `src/pages/battle/Choices.jsx`, `src/styles/world-tournament-play.css`)**
  - `megaStart`, `zMoveStart`, `dynamaxStart`, `teraStart`? ?숆린?붾릺???媛곸꽑 ?щ옒??而룹씤 諛곕꼫 (???ㅽ궢 吏??
  - 4? 湲곕? 寃뚯엫 ?ㅼ쐞移?UI & 湲곕? ON ??湲곗닠 移대뱶 ?뚮쭏 諛섏쓳쨌蹂???꾨젰 媛뺤“

- [x] **Task 9: NPC 諛고? ???諛곕꼫 & ?대윭移??덊듃 ?곗텧 (`src/pages/battle/Stage.jsx`, `src/pages/BattlePage.jsx`, `src/styles/world-tournament-play.css`)**
  - 媛쒖떆쨌湲곕?쨌留덉?留?1留덈━쨌?⑤같 ???몃젅?대꼫 ??以????諛곕꼫 ?쒖떆
  - 留덉?留?1留덈━ ?뚯엯 ???대윭移??덊듃 鍮꾨꽕??諛?BGM ?덊듃 ?덉씠???곕룞
  - 理쒖쥌 寃利? `npm test`, `npm run build`, 釉뚮씪?곗? 390px/1440px ?ㅽ겕/?쇱씠???ㅽ뵆?덉씠
