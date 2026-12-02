# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Vite dev server (http://localhost:5173)
npm run build    # production build → dist/
npm run preview  # serve the built dist/
npm test         # full suite: node --test "tests/*.test.mjs"  (including the design law)
npm run verify:db  # validate docs/db SQL in disposable PostgreSQL (PGlite), no Supabase connection
npm run backup -- [output-dir]  # read-only Supabase snapshot (one JSON per table)
npm run data:champions  # rebuild the committed src/data/champions-data.json from Showdown + PokeAPI
STATS_CACHE=<dir> node scripts/tune-sets.mjs  # M-C sample sets: the ladder's (src/data/random-sets.ladder.json, scripts/build-random-sets.mjs)
                        # with stat points spent by targets into src/data/random-sets.json; then node scripts/curate-sets.mjs (one build, one item;
                        # most species one set) and node scripts/render-sample-sets.mjs (docs/SAMPLE_SETS.md)
node scripts/rate-species.mjs --play --draw sets --games 6000 --out g.jsonl  # measure every sample set's share of a win (docs/BATTLE_STREAK.md 19장);
                        # then --fit g.jsonl writes src/data/species-power.json, and --tiers (its own run) src/data/tower-tiers.json, tiers by sample set
node scripts/build-ranker-teams.mjs  # rebuild src/data/ranker-teams.json, then tower-tiers.json (what 도전의 탑's foe builders learn from, and its draft pool)
                        # from champs.pokedb.tokyo's open top-team files; rerun by hand when a season's file comes out (docs/BATTLE_STREAK.md 14장)
                        # (refresh-champions-data.yml reruns data:champions weekly and opens a PR when it changed; no workflow runs this one)
node scripts/check-sets.mjs  # list the sample sets that make no sense (Light Clay without a screen); tests/sampleSets.test.mjs holds m-c to it
npm run data:cpu-learn  # blend players' parties into src/data/random-sets.json (what learn-cpu-sets.yml runs weekly)
npm run data:battle-info  # rebuild src/data/battle-info-ko.json, the games' own Korean text for each move, ability and item
python scripts/compose-music.py  # compose public/music/*.m4a (the three loops and the battle's hot layer) and public/sfx/{win,lose,draw}.m4a in code
                        # (--draft <dir> to listen), then music.js LENGTH and INTRO; its docstring holds what was measured from the praised Pokémon themes
python scripts/build-sfx.py <dir>  # rebuild public/sfx/sprite.m4a and src/pages/battle/sfxSprite.js from the unpacked CC0 packs (its docstring lists them)
<earshot's python> scripts/check-sfx-voice.py  # after build-sfx.py: listen to every take of the sprite, none may read as a creature's voice (writes scripts/data/sfx-voice.json)
python scripts/build-cry-levels.py  # rebuild src/pages/battle/cryLevels.js, each cry's gain to -22 LUFS (rerun after build-cries.py)
node scripts/build-sprite-ink.cjs  # rebuild src/data/sprite-ink.json, every Pokémon picture's ink read ahead (rerun after build-sprites.py)
python scripts/build-albert-sans.py <AlbertSans[wght].ttf>  # rebuild the Latin font with tabular digits (Albert Sans has no tnum; DESIGN.md "Typesetting")
npm run font:slices     # re-cut Freesentation into unicode-range slices (needs pip install -r scripts/requirements-fonts.txt)
                        # (deploy.yml runs it before every build; the result ships but is not committed back)
npm run build:battle    # bundle the engine into supabase/functions/battle before deploying that function
npm run bench:cpu -- --games 300  # measure the battle computer (docs/BATTLE_COMPUTER.md)
```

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
- **`src/services/`** holds all domain logic as pure ES modules — bracket lifecycle, projections, records, champions, team builder, submission, site config (`siteConfig.js`). This is where the real complexity lives and what the test suite covers.
- **`src/pages/`** are view components, **`src/components/`** shared UI (Almanac parts in `Board.jsx` are re-exported from `src/components/index.js`), **`src/admin/`** the client-side admin mode (editors, modal host, mode bar). See `docs/ADDING_A_FEATURE.md` when adding a new screen or UI feature.
- **Visitor space** (board 자유/샘플/파티 tabs, 사설 대진표 tab) lives in `public.community_items` through `src/services/communityStore.js`, written only by the `community_write` RPC with server-checked pins (`docs/db/visitor_gates.sql`); it never touches official data or records. Team sheets (`buildTeamSheet`) feed both the board and the PNG export (`src/components/teamSheetImage.js`).
- **Alerts** are Web Push (`docs/PUSH.md`): `public/sw.js` only shows notifications (no fetch handler, no cache), `src/services/announcementPush.js` subscribes and sets each device's kinds through the RPCs in `docs/db/announcement_push.sql` and `docs/db/push_kinds.sql`. What is due waits in `push_outbox` (a new notice, triggers on official battle rooms and tower runs, a 15-minute sweep from `.github/workflows/push-sweep.yml`), and the one sender, the `notify-announcement` Edge Function (`supabase/functions/`, holding `VAPID_KEYS`), takes it out once through `push_take`. iOS only offers push inside the home-screen app, hence `public/manifest.webmanifest`.
- **`src/storage.js`** is a three-tier data adapter — `window.storage` (Claude artifact) → Supabase → `localStorage` — exposed as `STORAGE_MODE`. It serves the key/value `site_data` table only, not the normalized schema.
- **`src/styles/`** is plain CSS, 23 files imported in order by `src/main.jsx`: `tokens.css` is the foundation (the almanac's tokens, both themes via `<html data-theme>`, base elements, entries and rules, the amber mark, figures, motion), then `components.css`, `shell.css` and `board.css` (the shared parts), then one file per screen, `admin.css` last. Theme is a required product feature; never hardcode a color that exists as a token.
- **Shell** (`src/components/layout/`): top bar, phone tab bar, `history.js` (history index for back direction and scroll restore). The bars stand still; nothing is tied to the scroll. `src/components/common/Modal.jsx` is the one sheet/dialog; pages portal into `.ypl`.
- **Battle** (`src/pages/BattlePage.jsx`, `src/pages/battle/`): Showdown's engine (`@pkmn/sim`) in the browser and in `supabase/functions/battle`; the stage is one WebGL2 canvas (`gl.js`, `arena.js`), and 도전의 탑 is its own scene (`Streak.jsx`, `tower.js`, `towerGL.js`). 도전의 탑's rules are `docs/BATTLE_STREAK.md`; its code and data keep the old name, streak (`kind` streak, `streak_runs`).
- **Battle computer** (`src/services/battleCpu.js`, run in `src/pages/battle/cpu.worker.js`): read `docs/BATTLE_COMPUTER.md` before changing it. It is binding: every change to how the computer chooses is measured with `npm run bench:cpu -- --games 300` against the last commit, kept only by that chapter's rules, and logged in its experiment table, failures included. The weekly `learn-cpu-sets.yml` blends players' parties into `src/data/random-sets.json` through a pull request.

- **Title medals** (`src/components/titleMedal.js`, specs in `src/services/titleLooks.js`, boards in `src/components/TitleFaces.jsx`): every title is a flat **Almanac Seal** (a crisp outer hairline ring, ground breathing room, a solid inner disc in the title's colour, and a sharp flat device with no shading, blur or shadow), drawn on a 2D canvas and cached per build. DESIGN.md "Titles and hall of fame" holds the whole law (every radius, stroke, contrast ink and how a device is drawn); change a number there and in the code together. A type's symbol is the games' own (`public/brand/type-symbols.webp`), a partner and 몽키매직's 야나프, 바오프 and 앗차프 are silhouettes of their own pictures, the Mega emblem is the owner's image in its own colours, all at the owner's word (2026-11-19); every other device is an original mark drawn in `DEVICES`, `SCENES`, `ENGINEERING`, and a seal never carries another character, an official icon or the league's logo. A title that needs its own device gets one drawn there, named in `TITLE_DEVICES`, and preset in `PRESETS`; no two titles may share a seal. Check a seal change on all six title tabs (기타 칭호 is the fifth, once skipped by mistake), the title sheet and a trainer's sheet, at 390 and 1440 in both themes and high contrast, one seal at twice its size before and after, and the time a full board takes with no task over 50ms.
- **Battle records:** `docs/BATTLE_FRAMES.md` (frames dropped at phone speed) and `docs/BATTLE_TRANSITIONS.md` (how each scene changes, from recorded frames) are what a battle or 도전의 탑 change is measured against; the plans they serve are in `docs/superpowers/plans/`.

### Data source boundary (read `docs/ARCHITECTURE.md` before touching data code)

Read with it: `docs/COMPETITION_EDITIONS.md` (an edition's number belongs to the competition, `(family, round_number)`), `docs/LEAGUE_INTAKE.md` (one intake for 루키 and 마스터) and `docs/db-access-lockdown.md` (who may write what).

Two sources coexist and must not be mixed:

- **Normalized schema** (`ypl_schema_validation`) is canonical for every active Event-linked runtime: Season → Event → Registration → Submission → TeamSnapshot, Entry/EntryParticipant, BracketRuntime → Match → Result/RankingAward. Active runtime must have **zero** legacy dependency.
- **Legacy `public.site_data` / `ypl_data_v4.brackets`** is read-only historical compatibility for pre-normalized, Event-unlinked completed brackets. Never write a new bracket there and never use it as a fallback for an active runtime.

Invariants that are easy to violate and expensive to fix — `docs/ARCHITECTURE.md` is the authority on all of them:

- Bracket graph, BYE, advancement edges, and future matches are **pure projection**, not persisted. Only formed matches and winner facts are stored.
- Official parties are an **immutable revision chain**; resubmission creates a new Submission/Snapshot, never an update.
- `Result` (placement) and `RankingAward` (points ledger) are different facts. Champions Qualifier and Final produce no RankingAward.
- Champions Qualifier X and Final Y share Player identity only — never copy submissions or `final_submission_id` between them.
- Malformed ownership, slot sets, or match topology must **fail closed**, not fall back to legacy.
- Announcement deletion is a read-only preflight that blocks on any downstream fact; it never deletes-then-restores.

Client-side checks are UX guards only. The RPC/DB layer is the integrity boundary.

## Product and design constraints

When changing or adding UI, read `DESIGN.md` first and use only its tokens and the existing components. Its "The cover is the standard" chapter keeps the founding owner's philosophy for whoever runs the site after the handover. The owner called the home (`src/pages/HomePage.jsx`, the league's cover) the site at its best on 2026-11-24, and every new feature is placed and judged beside it. The chapter asks for how a screen is set over how much it holds, reduction rebuilt from zero, YPL's own name and marks as the hero, functions as small keys on the home, the same cover on phone and desktop, a finished screen, and forms that hold more seasons without a new layout. Its "Composing a screen" chapter (and "Judging the stage", "Judging the play screen" and "Judging a game" in Battle) is the owner's eye written down: every screen is checked against it at 390 and 1440 in both themes before it is shown. If a new value or pattern seems needed, propose updating `DESIGN.md` first; never invent one in place.

`PRODUCT.md` and `DESIGN.md` are binding, not background reading, and a frontend change must not alter data behavior.

The visual system is **YPL League Almanac**, which replaced the YPL Scoreboard on 2026-11-24: the league's almanac in navy. Nothing stands on a surface: entries are set on the page in type, each closed by a 1px `--rule` hairline, and a section opens with a 2px `--lit` rule. The one decided, current or chosen thing is lit, bolder, larger where possible, over the 2px rule; only the main action key and toasts stay filled. Big numbers are thin Albert Sans figures (`Fig`, `src/components/common/Fig.jsx`); one amber 8px mark means live now. `DESIGN.md` is its only authority; its Philosophy chapter says why the site is an almanac (it records and never decorates, what is happening now comes first, emphasis is size, weight and the rule, type and rules not boxes, the big number is the voice, it arrives and does not fly, one ratio decides). The built site is the reference; the approved drafts are `.design-board/2026-11-24-almanac/` (the records page) and `.design-board/2026-11-24-home2/cover.html` (the home, the league's cover). `tests/designLaw.test.mjs` holds every file to the strict rules (only the tokens, lengths on the series, figures and the page name on their own sizes). Screens are built from the shared parts in `src/components/common/Board.jsx` and `src/styles/board.css` (rows, counters, a Pokémon on its line, fields, choices, tabs, chips, the dock, toasts); a new screen uses those, not new values. Every screen, the admin and the battle screen included, is in the almanac's look; the battle screen is no longer exempt from it (no segment, lamp housing or scoreboard plate there either), and only its WebGL stage keeps a game's own scene. `battle.css`, `battle-stage.css`, `tower-play.css` and `src/pages/battle/` are still left out of `tests/designLaw.test.mjs`'s strict numbers, since the stage and its HUD keep measures of their own, and are judged by DESIGN.md "Battle" ("Judging the stage", "Judging the play screen" and "Judging a game"). A run of 도전의 탑 is part of that game since 2026-11-18 (`tower-play.css`: the draft, the doors, the break, the trades); its lives are hearts. The sheets, dialogs and toasts over a battle, and `streak.css` (도전의 탑's tab parts), stay under every rule. Result entry's game scores and 불참 switch on once `docs/db/match_outcome.sql` is run (score columns, a trigger that clears them when a winner changes, `set_normalized_match_outcome`, and the single winner RPC accepting `forfeit`); until then the client hides them.

- One ratio, phi, sets every measure ("The golden law" in `DESIGN.md`): space is 4 times a Fibonacci number, lines of 1 and 2, four type sizes plus the page name (52 on a phone, 84 on desktop), figures on their own heights, golden splits, time on the same ratio.
- Emphasis is size, weight and the rule: lit, dim, muted, and for the one decided, current or chosen thing lit and bold over the 2px rule (`.inv` keeps its old name). One hue, navy; words are navy in light. Amber is the mark for live things and never text. No surface, gradient, glow, blur, shadow or radius; `--panel` and `--panel-2` equal the ground, `--tint` is the hover step, `--on-lit` the words on a lit fill.
- The page announces in thin figures (`Fig`: 200 from 84, 300 from 40, 400 under; a leading zero dropped except in clocks; never under 32, whole numbers only); everything read in a line is type.
- A Pokémon always stands with its feet on its entry's line, placed by its ink through `inkCentre.js`; nothing is painted under it, it never floats and never gets a box of its own.
- Dark first, light equal: in light the words are navy, never black. Nothing blurs anything: no `backdrop-filter`, no `filter: blur`.
- Things arrive, they do not fly: only the home's single `coverOpen` stages an entrance; ordinary page switches and async arrivals fade cleanly in place over 160ms (`light` in `motion.js`, no 12px wave lift across sections), a short lit line runs along a 2px hairline while anything loads (`Loader.jsx`, `.y-busy`); transform and opacity on a picture already drawn; never animate a shadow, filter, clip, mask or background, never copy the page, never View Transitions snapshots. Motion stays CSS plus Web Animations with zero dependencies (`src/components/common/motion.js`).
- One font stack: Freesentation for Korean, served as unicode-range slices (`scripts/build-font-slices.py` writes `public/fonts/freesentation/slices/`, the tokens.css block and the index.html preloads; the deploy reruns it, so production always has new copy in the core slice, and committing a local rerun only keeps dev in step), Albert Sans for Latin and digits (`public/fonts/albert-sans-latin-wght.woff2`), Noto Sans JP for Japanese kana and kanji, third in `--font` as `YPL Noto JP` (the same script instances `public/fonts/noto-sans-jp/NotoSansJP-wght.woff2` at 400, 600 and 700 and slices it into a core of kana, punctuation and the Japanese copy's kanji, preloaded only when `ypl:lang:v1` is `ja`, and rest chunks). All three are OFL. The Wing Y logo (`public/brand/ypl-wing-y.svg`) and the drawn solid wordmark (`public/brand/ypl-wordmark.svg`) are used as they are, never redrawn.
- Korean copy follows the Voice and tone and Made by people chapters of `DESIGN.md`: active 합니다체 (no `"~할 수 있습니다."` padding), noun labels, straight quotes, consistent `"포켓몬센터 연세점"`, no exclamation marks, no em dashes, **no middle-dot (·) separators**, no default `→` arrows on buttons or home keys, and at most 1–2 primary hero `<Counter>` figures per sheet/section.
- **Three languages** (한국어, English, 日本語; `src/i18n/`): every word the site writes is `t("한국어 원문 {0}", [값])` (particles as `{0:subject}`, a second meaning as `"키||context"`), and `en.json` and `ja.json` carry it; `npm run i18n:keys` adds a new key to both as `null` for its translation, and `tests/i18nCatalog.test.mjs` fails on a missing translation or on Korean shown outside `t()` (`// i18n-keep: reason` for data, admin-only and language machinery). The language is `lang()` / `useLang()`; dates and numbers (`formatDate`, `koNumber`) and the game's names follow it. The admin and what people wrote stay as written. DESIGN.md "Voice and tone" holds each language's rules.
- `tests/designLaw.test.mjs` enforces the measurable rules on all CSS and inline styles. When it fails, fix the value; add to its `EXCEPT` only with a real reason from DESIGN.md, never to silence it.
- Phone-first: the venue phone is the primary screen.
- The home holds nothing but the cover: the three words with their facts, and the keys on the League line. A new function reaches the home only as one more key there; rankings, notices and champions stay on their own pages. `coverOpen` in `motion.js` is the site's one staged entrance.

## Working with the owner

Read from the commits' `프롬프트 (사용자 지시):` sections. Design judgement lives in `DESIGN.md`; this is how the work is done and reported.

- **Korean, always.** Every reply, progress line, wrap-up recap and button label is Korean, after long technical work and after an English button too; code and identifiers stay as they are. The game is 포켓몬 챔피언스, never 포챔스.
- **Their words for the steps.** 커밋 is a commit only. 배포, 커밋하고 배포 commit and deploy (Deployment), and 전부 배포 includes what was committed earlier but not deployed. 진행해줘, 이대로 진행 mean do all of it without asking again; 남은 것도, 작게 남은 것도 mean the small leftovers too. A reported bug with 즉시 is fixed, tested and deployed in the same turn.
- **Drafts before a new look.** A new screen or a redesign starts with 시안 the owner can see (screenshots, a contact sheet), options lettered with a recommendation; they answer with a letter ("b로 진행"). Small fixes go straight in.
- **Scoring.** Asked to score out of 100 ("객관적인 관점에서"), judge as an expert seeing it for the first time, with no memory of earlier rounds, across the whole system (the transitions, the way in, a whole run), and list the deductions with their points. "100점이 되도록" then means rebuilding what the deductions name, not polishing around them.
- **Use it before calling it done.** Play the battle, run 도전의 탑 through a trade and a loss, submit the form. When real play is slow, build a test environment instead (PGlite with the real SQL, a harness that always wins, fake-admin routes with writes blocked) rather than waiting ("테스트 환경을 따로 만들어서 하면 더 빠르지 않을까?"). Judge motion and stutter by recorded frames and layout by measured ink, never by a still or by reading CSS. The owner asks "완벽하게 개선했다고 확신할 수 있어?"; answer with what was measured and what was not.
- **Fix the family.** A reported fault is fixed everywhere its kind appears, in both themes, and in both 일반 배틀 and 도전의 탑 when they share the part (DESIGN.md "Composing a screen" 11).
- **Originals are looked at, not remembered.** Anything meant to match 포켓몬 챔피언스 (a move, a field, a sound, a battle message) is compared with real footage or recordings found by search; sound is measured as spectrograms and numbers. A download asks first with its name, source and size and stays in the scratchpad. Words only Showdown prints never reach a player.
- **Speed and cleanup change nothing visible.** Optimisation and refactoring keep every function and every scene exactly as it was ("지금의 기능과 연출은 100% 똑같이 작동해야"). A build warning is read as a failure, and code, styles and screenshots a change leaves unused go with it.

## Commit messages

Every commit message carries four sections, each a line-start heading with at least one line under it, written in Korean like the rest of the record:

- `문제 인식:` what was wrong or missing, as seen before the change.
- `사고 과정:` how it was diagnosed and why this way over the others (measurements, what was tried and dropped).
- `기획 방향성:` where the change points the product, the rule it sets for later work.
- `프롬프트 (사용자 지시):` the user's own words that asked for it, quoted, across the turns that led to the commit.

Results, what is left, and notes may follow as more sections. `.githooks/commit-msg` runs `scripts/check-commit-msg.mjs` and refuses a message without them (`npm install` sets `core.hooksPath`; run `git config core.hooksPath .githooks` in a checkout made before that). `tests/commitMessage.test.mjs` holds every non-merge commit since `9f28607` to the same law, workflow bot commits excepted. Never pass `--no-verify` to get around it; amend the message instead.
