# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Documentation map

- **Active Source of Truth**: `CLAUDE.md` (engineering & workflow), `PRODUCT.md` (product scope), `DESIGN.md` (design direction), `docs/ARCHITECTURE.md` (normalized DB schema invariants), `docs/ADDING_A_FEATURE.md`, `docs/RUNBOOK.md`.
- **Historical Archive (do not treat as current law)**: `docs/superpowers/*`, `docs/visual-audit/*`, `.visual-audit/*`.

## Commands

```bash
npm run dev        # Vite dev server (http://localhost:5173)
npm run build      # production build -> dist/
npm run preview    # serve the built dist/
npm test           # full suite: node --test "tests/*.test.mjs" (including designLaw & i18nCatalog)
npm run verify:db  # validate docs/db SQL in disposable PostgreSQL (PGlite), no Supabase connection
npm run i18n:keys  # extract new t() strings into src/i18n/en.json and ja.json as null
npm run build:battle              # bundle engine into supabase/functions/battle before deploy
npm run bench:cpu -- --games 300  # measure the battle computer (docs/BATTLE_COMPUTER.md)
```

For asset, audio, font, and dataset rebuild pipelines (`backup`, `data:champions`, `font:slices`, `compose-music.py`, etc.), see [docs/RUNBOOK.md](docs/RUNBOOK.md#asset-audio-font-and-data-pipelines).

Run one test file directly — each is a standalone `node:test` module with no runner config:

```bash
node tests/championsCore.test.mjs
```

There is no linter and no TypeScript, except the Edge Functions' `index.ts` (Deno). Source is `.js`/`.jsx`/`.mjs`, plus a few `.cjs`/`.py` scripts.

## Deployment

GitHub Pages via `.github/workflows/deploy.yml` on every push to `main`. Work happens on `design/scoreboard` (local `main` lags behind); a deploy pushes that branch to both `origin/design/scoreboard` and `origin/main`.

- When a change spans the database, the battle function and the site, it goes out in that order: the owner runs the new `docs/db/*.sql` (the Supabase MCP here is read-only; check the result read-only afterwards), then the function, then the site. Until its SQL has run, the client hides a feature rather than failing.
- The `battle` and `notify-announcement` Edge Functions deploy automatically on push to `main` via `.github/workflows/functions.yml` when their inputs change (requiring `SUPABASE_ACCESS_TOKEN` in repo secrets). Manual fallback: `npm run build:battle`, then `npx supabase functions deploy battle --use-api --no-verify-jwt --project-ref rqffrogcverfjqzjasax` (and `notify-announcement` similarly). `notify-announcement` uses the `VAPID_KEYS` secret in Supabase; its public half is `VAPID_PUBLIC_KEY` in `src/services/announcementPush.js` (replacing the pair orphans every subscription).
- The site is served at the root of the custom domain `league.pokeyonsei.com` (Cloudflare CNAME `league` → `iambin2.github.io`, DNS only; GitHub Pages custom domain set in repo settings), so `vite.config.js` has `base: "/"`. Dropping the domain means going back to `"/yonsei-pokemon-league/"`.
- A build-only Vite plugin (`productionVersionPlugin`) emits `version.json` and injects a head script that checks it once at page load (reloading onto a newer build) and sets `window.__YPL_BUILD__`. After that `checkBuild` in `src/components/layout/history.js` asks again on returning to the tab and every five minutes; once a newer build is out, the next in-site move (`pushHistory`) loads its address afresh, and the battle room reloads itself when that is safe. A screen file a deploy deleted makes `LazyContent` reload once. Anything touching `index.html` head order or `base` interacts with this.
- The same plugin copies `index.html` to `404.html`, so an unknown path boots the app and `src/main.jsx` shows `StatusPage`.
- Env vars (`.env` locally, repo secrets in CI): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_YPL_DATA_SCHEMA` (production uses `ypl_schema_validation`).

## Architecture

React 18 + Vite SPA, no router library and no state library.

- **Routing** is `?view=` query-string only, resolved and serialized through one source of truth (`buildViewSearch`, `viewHref`) in `src/services/appRouting.js`. `src/App.jsx` is the single shell that owns view state, site data, and admin mode.
- **`src/services/`** holds all domain logic as pure ES modules — bracket lifecycle, projections, records, champions, team builder, submission, site config (`siteConfig.js`). This is where the real complexity lives and what the test suite covers. Canonical shared utilities/services live here once: `textId.js` (`toID`, `speciesNameKey`, `compactKo`, `cleanName`, `asArray`, `shuffle`, `uid`), `localJson.js`, `dateFormat.js`, `recordsExport.js`, `normalizedDb.js`, `bracketGraph.js`, `submissionEligibility.js`, `communityItems.js`, `battleIdentity.js`. Pure engine-bundled modules (`textId.js`, `bracketGraph.js`, `bracketProjection.js`, `bracketWinnerPlan.js`, `worldTournamentDraft.js`) must stay free of `storage.js`, `import.meta.env`, `window`, and `src/i18n/t.js`, and standalone `data:`-URL-tested modules (`battleService.js`, `bracketSchedule.js`, `normalizedDb.js`) must not add extra relative imports their test loaders do not rewrite.
- **`src/pages/`** are view components, **`src/components/`** shared UI (Almanac parts in `Board.jsx` and `Field.jsx` — including `TypeMark`, `TypeMarks`, `SwitchRow`, `SpecRow`, `ToastContent`, and `Bang` in `Field.jsx` to avoid circular imports — are re-exported from `src/components/index.js`, alongside `TeamSheet.jsx`, `sheetGeometry.jsx`, and shared hooks `useMediaQuery.js`, `useQueryState.js`, `useSearchPagination.js`, `useDetailRoute.js`, `useCommunityList.js`, `useChampionsData.js`, `useFloatingLayer.js`, `useMe.js`, `useBattleName.js`, `useStood.js`, `useChampions.js`, `useEventWinners.js`), **`src/pages/battle/workerClient.js`** the CPU worker bridge, **`src/admin/`** the client-side admin mode (`adminRpc.jsx`, editors, modal host, mode bar), and **`supabase/functions/_shared/http.ts`** the shared Edge Function CORS/responder helper. See `docs/ADDING_A_FEATURE.md` when adding a new screen or UI feature.
- **Visitor space** (board 자유/샘플/파티 tabs, 사설 대진표 tab) lives in `public.community_items` through `src/services/communityStore.js`, written only by the `community_write` RPC with server-checked pins (`docs/db/visitor_gates.sql`); it never touches official data or records. Team sheets (`buildTeamSheet`) feed both the board and the PNG export (`src/components/teamSheetImage.js`).
- **Alerts** are Web Push (`docs/PUSH.md`): `public/sw.js` only shows notifications (no fetch handler, no cache), `src/services/announcementPush.js` subscribes and sets each device's kinds through the RPCs in `docs/db/announcement_push.sql` and `docs/db/push_kinds.sql`. What is due waits in `push_outbox` (a new notice, triggers on official battle rooms and tower runs, a 15-minute sweep from `.github/workflows/push-sweep.yml`), and the one sender, the `notify-announcement` Edge Function (`supabase/functions/`, holding `VAPID_KEYS`), takes it out once through `push_take`. iOS only offers push inside the home-screen app, hence `public/manifest.webmanifest`.
- **`src/storage.js`** is a three-tier data adapter — `window.storage` (Claude artifact) → Supabase → `localStorage` — exposed as `STORAGE_MODE`. It serves the key/value `site_data` table only, not the normalized schema.
- **`src/styles/`** is plain CSS, 23 files imported in order by `src/main.jsx`: `tokens.css` is the foundation (tokens, both themes via `<html data-theme>`, base elements, motion), then `components.css`, `shell.css` and `board.css` (the shared parts), then one file per screen, `admin.css` last. Theme is a required product feature; never hardcode a color that exists as a token.
- **Shell** (`src/components/layout/`): top bar, phone tab bar, `history.js` (history index for back direction and scroll restore). `src/components/common/Modal.jsx` is the one sheet/dialog; pages portal into `.ypl`.
- **Battle** (`src/pages/BattlePage.jsx`, `src/pages/battle/`): Showdown's engine (`@pkmn/sim`) in the browser and in `supabase/functions/battle`; the stage is one WebGL2 canvas (`gl.js`, `arena.js`), 도전의 탑 is its own scene (`Streak.jsx`, `tower.js`, `towerGL.js`), the court is carried between screens by `court.js`, and 월드 토너먼트 is its 64-player 4-gimmick tournament (`WorldTournament.jsx`, `src/services/worldTournament*.js`, `supabase/functions/battle/fourGimmicks.mjs`, `natDexDraft.mjs`, `docs/db/world_tournament.sql`). 도전의 탑's rules are `docs/BATTLE_STREAK.md`; its code and data keep the old name, streak (`kind` streak, `streak_runs`).
- **Battle computer** (`src/services/battleCpu.js`, run in `src/pages/battle/cpu.worker.js`): read `docs/BATTLE_COMPUTER.md` before changing it. It is binding: every change to how the computer chooses is measured with `npm run bench:cpu -- --games 300` against the last commit, kept only by that chapter's rules, and logged in its experiment table, failures included. The weekly `learn-cpu-sets.yml` blends players' parties into `src/data/random-sets.json` through a pull request.

- **Title seals**: every title is a postmark, one ink on the page's ground, engraved in `src/components/titleArt.js`, printed by `titleMedal.js`, specified in `src/services/titleLooks.js` and set out by `TitleFaces.jsx`, with a large and a small cut. A title's own scene goes in `SCENE`, `TITLE_DEVICES` and `PRESETS`. No two titles share a seal (`tests/titleLooks.test.mjs`), type symbols are the games' own, and Pokémon are engraved with `scripts/build-title-engravings.py`. Printing must never hold the page: no task over 50ms.
- **Battle records:** `docs/BATTLE_FRAMES.md` (frames dropped at phone speed) and `docs/BATTLE_TRANSITIONS.md` (how each scene changes, from recorded frames) are what a battle or 도전의 탑 change is measured against; the plans they serve are in `docs/superpowers/plans/`.

### Data source boundary (read `docs/ARCHITECTURE.md` before touching data code)

Read with it: `docs/COMPETITION_EDITIONS.md` (an edition's number belongs to the competition, `(family, round_number)`), `docs/LEAGUE_INTAKE.md` (one intake for 루키 and 마스터) and `docs/db-access-lockdown.md` (who may write what).

Two sources coexist and must not be mixed:

- **Normalized schema** (`ypl_schema_validation`) is canonical for every active Event-linked runtime: Season → Event → Registration → Submission → TeamSnapshot, Entry/EntryParticipant, BracketRuntime → Match → Result/RankingAward. Active runtime must have **zero** legacy dependency.
- **Legacy `public.site_data` / `ypl_data_v4.brackets`** is read-only historical compatibility for pre-normalized, Event-unlinked completed brackets. Never write a new bracket there and never use it as a fallback for an active runtime.

Invariants that are easy to violate and expensive to fix — `docs/ARCHITECTURE.md` is the authority on all of them:

- Bracket graph, BYE, advancement edges, and future matches are **pure projection**, not persisted. Only formed matches and winner facts are stored.
- Official parties are an **immutable revision chain**; resubmission creates a new Submission/Snapshot, never an update.
- `Result` (placement) and `RankingAward` (points ledger) are different facts. A Champions Final's RankingAward counts toward the series ranking only (`counts_season` false); a Qualifier produces none.
- Champions Qualifier X and Final Y share Player identity only — never copy submissions or `final_submission_id` between them.
- Malformed ownership, slot sets, or match topology must **fail closed**, not fall back to legacy.
- Announcement deletion is a read-only preflight that blocks on any downstream fact; it never deletes-then-restores.

Client-side checks are UX guards only. The RPC/DB layer is the integrity boundary.

## Product and design

`DESIGN.md` is the direction and `PRODUCT.md` is the scope: read both before changing what people see. They hold principles on purpose. Use your own judgement and imagination for the form; the numbers in the code are today's answer, not a limit. What does not bend:

- A frontend change never alters data behavior or removes a working function.
- Values live in `src/styles/tokens.css` and shared parts in `src/components/index.js` and `src/styles/board.css` (`/?view=dev-kit` shows them on the dev server). To change a look, change it there so every screen follows; look for an existing asset, hook or part before making one.
- Both themes and high contrast work, the phone comes first, and DESIGN.md "What must not break" holds.
- **Three languages** (한국어, English, 日本語; `src/i18n/`): every word the site writes is `t("한국어 원문 {0}", [값])` (particles as `{0:subject}`, a second meaning as `"키||context"`). `npm run i18n:keys` adds a new key to `en.json` and `ja.json` as `null` for its translation, and `tests/i18nCatalog.test.mjs` fails on a missing one or on Korean shown outside `t()` (`// i18n-keep: reason` for data, admin-only and language machinery). Dates, numbers and game names follow `lang()` / `useLang()`.
- Fonts are Freesentation (Korean), Albert Sans (Latin, digits) and Noto Sans JP, all OFL, served as slices by `scripts/build-font-slices.py`; the deploy reruns it.
- Only the master league and the 챔피언스 final award points (the final's go to the 누적 ranking, never its season's); 루키 and 파이컵 라이트 have none.

## Working with the owner

Read from the commits' `프롬프트 (사용자 지시):` sections. This is how the work is done and reported.

- **Korean, always.** Every reply, progress line, wrap-up recap and button label is Korean, after long technical work and after an English button too; code and identifiers stay as they are. The game is 포켓몬 챔피언스, never 포챔스.
- **Their words for the steps.** 커밋 is a commit only. 배포, 커밋하고 배포 commit and deploy (Deployment), and 전부 배포 includes what was committed earlier but not deployed. 진행해줘, 이대로 진행 mean do all of it without asking again; 남은 것도, 작게 남은 것도 mean the small leftovers too. A reported bug with 즉시 is fixed, tested and deployed in the same turn.
- **Drafts before a new look.** A new screen or a redesign starts with 시안 the owner can see (screenshots, a contact sheet), options lettered with a recommendation; they answer with a letter ("b로 진행"). Small fixes go straight in.
- **Scoring.** Asked to score out of 100 ("객관적인 관점에서"), judge as an expert seeing it for the first time, with no memory of earlier rounds, across the whole system (the transitions, the way in, a whole run), and list the deductions with their points. "100점이 되도록" then means rebuilding what the deductions name, not polishing around them.
- **Use it before calling it done.** Play the battle, run 도전의 탑 through a trade and a loss, submit the form. When real play is slow, build a test environment instead (PGlite with the real SQL, a harness that always wins, fake-admin routes with writes blocked) rather than waiting ("테스트 환경을 따로 만들어서 하면 더 빠르지 않을까?"). For multi-round modes like 월드 토너먼트, pair fast headless `@pkmn/sim` batch simulations (for full-roster balance, gimmick rates, and AI errors) with focused browser playthroughs plus state-injected/Lab views (for UX, responsiveness, and visual polish). Judge motion and stutter by recorded frames and layout by measured ink, never by a still or by reading CSS. The owner asks "완벽하게 개선했다고 확신할 수 있어?"; answer with what was measured and what was not.
- **Fix the family.** A reported fault is fixed everywhere its kind appears, in both themes, and in both 일반 배틀 and 도전의 탑 when they share the part.
- **Originals are looked at, not remembered.** Anything meant to match 포켓몬 챔피언스 (a move, a field, a sound, a battle message) is compared with real footage or recordings found by search; sound is measured as spectrograms and numbers. A download asks first with its name, source and size and stays in the scratchpad. Words only Showdown prints never reach a player.
- **Speed and cleanup change nothing visible.** Optimisation and refactoring keep every function and every scene exactly as it was ("지금의 기능과 연출은 100% 똑같이 작동해야"). A build warning is read as a failure, and code, styles and screenshots a change leaves unused go with it.

## Commit messages

Every commit message carries four sections, each a line-start heading with at least one line under it, written in Korean like the rest of the record:

- `문제 인식:` what was wrong or missing, as seen before the change.
- `사고 과정:` how it was diagnosed and why this way over the others (measurements, what was tried and dropped).
- `기획 방향성:` where the change points the product, the rule it sets for later work.
- `프롬프트 (사용자 지시):` the user's own words that asked for it, quoted, across the turns that led to the commit.

Results, what is left, and notes may follow as more sections. `.githooks/commit-msg` runs `scripts/check-commit-msg.mjs` and refuses a message without them (`npm install` sets `core.hooksPath`; run `git config core.hooksPath .githooks` in a checkout made before that). `tests/commitMessage.test.mjs` holds every non-merge commit since `9f28607` to the same law, workflow bot commits excepted. Never pass `--no-verify` to get around it; amend the message instead.
