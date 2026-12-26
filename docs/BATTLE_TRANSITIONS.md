# Battle transitions

This document logs how scenes change in battle and 도전의 탑 based on recorded frames. User feedback (2026-11-18): "내가 말한 버벅임은 지금 측정 중인 프레임만이 아니라, 화면 전환이 급작스럽거나 일관성 없이 물 흐르듯 자연스럽지 않은 것도 뜻해." Frame drops are tracked in `docs/BATTLE_FRAMES.md`; this file covers visual flow.

## 1. Inspection method

- Record with `node scripts/record-transition.cjs`, or a script that clicks through one full flow (start battle, pick three Pokémon, confirm team preview, pick one move) on production builds at mobile (390 px, 4x CPU throttle) and desktop (1440 px).
- Review contact sheets laid out every 250 to 500 ms.
- Gaps between recorded frames do not prove a freeze: the compositor emits no new frame when nothing changes (a 350 ms gap after clicking a team-preview card had only 10 ms of JS in the CPU profile). Measure freezes with `measure-frames`.

## 2. Findings (2026-11-18)

Recorded from one computer battle and one finished replay.

| # | Transition | Current behavior | Problem | Plan phase |
|---|---|---|---|---|
| T1 | Switching between 배틀 열기 and 도전의 탑 tabs | The lobby stage cuts out and the tower fades in from black (0.7 s). Returning to the lobby makes 폴리곤Z emerge from light every time. Buttons (컴퓨터, 배틀 시작) flash disabled gray before turning on. On desktop, the right column mounts empty segment boxes before filling in | Switching tabs replays full intro animations from scratch and flashes unready states (gray controls, empty boxes) | 3 |
| T2 | Battle start to team preview | 폴리곤Z returns and stage lights cut out (1.5 s). On mobile, the screen turns blank navy with a loader while the header and tab bar vanish, then preview cards build one by one. On desktop, the stage vanishes and becomes a separate card-grid page | The darkened stage is not the home of the next scene; three unrelated screens (stage, blank loader, card page) are stitched together | 3, 7 |
| T3 | Confirming team preview into battle | Scoreboard tiles flip over (0.9 s). On desktop, only the left side flips while the right column snaps to new content | Uses a motion language unrelated to the rest of the site (tab fades, stage lights, rising sheets) | 3, 6 |
| T4 | Battle opening | While the stage sits black for 0.6 s, all four move buttons already stand lit up. The header number (`00`) turns on separately | Controls look clickable before input is allowed, and elements appear backwards (should be stage, Pokémon, HUD plates, then controls) | 3, 6 |
| T5 | Ability and item reveals | `특성 통찰` and `도구 하양허브` float separately below the opponent's HP plate and blink in and out | Reads like a tacked-on badge rather than part of the HUD plate (same issue as the user's "난수 1타" critique) | 4 |
| T6 | Every turn | `"기술을 길게 누르면 설명을 볼 수 있습니다."` reappears every turn and covers the player's party strip for over 3 seconds | A one-time hint blocks the same region every turn | 4 |
| T7 | While a turn plays out | Move buttons stay bright | Cannot tell whether buttons are currently active | 4 |
| T8 | Opening a replay by link | Blank screen with loader for 3 seconds, then the whole battle view snaps in at once. The stage stays black for 2.5 s, the header title (성기성 대 컴퓨터) swaps into numbers that light up separately, and end-of-match UI (`다음 판을 기다리는 중…`, `나가기`) shows during the opening | The frame does not mount empty first, and end-state copy leaks into the opening | 3, 6 |
| T9 | End of live spectating | Spectator layout switched into player layout | Fixed 2026-11-18 (`358f22b`, before `0112a86`) | Done |

In-run 도전의 탑 flows (draft start, between-match to next match, floor transitions) needed server and DB state and were omitted from this first pass. They are recorded using the PGlite harness during phases 8 and 9.

## 3. Transition rules

Rules applied from phase 3 onward:

1. The stage is the screen. Scene changes on the battle page (lobby, team preview, opening, active match, finish, between-match, tower entry) happen on the stage without blank pages, page swaps, or off-stage tile flips. Once mounted, the stage keeps its position and dimensions.
2. Show only ready content. Never flash disabled gray controls, empty segment boxes, or incrementally built lists. Hold the current scene until the next one is ready, then swap cleanly.
3. Follow reading order: stage, Pokémon, plates, copy, then controls. Unavailable buttons stay dimmed and brighten when input opens.
4. Use one motion timing set (`DESIGN.md` "Battle" Time tokens) for entries, exits, and moves. Do not replay full intro choreography on a tab switch when returning to a scene already viewed.
5. Show one-time hints once, persist them on the device, and place them where they cover nothing.

## 4. Fixes (2026-11-18)

First batch for phases 3 and 4:

| # | Fix | Verification |
|---|---|---|
| T1 | Lobby Pokémon now emerges from light whenever the stage mounts (removed `courtShown`, which only played once per visit, after owner feedback "포켓몬이 등장하는 애니메이션이 없어"). The tower hall no longer redraws on state changes; the camera walks to the door instead (`tower.js standTower`). The gray button flash on tab switch turned out to be mid-fade opacity rather than disabled state, so it was left alone | Flow recording |
| T2 | Added an unlit stage battle frame (`BattlePage.jsx MatchWait`) while loading a match instead of the global site loader, keeping continuity from the darkened lobby stage | Mobile flow recording |
| T3 | Kept as-is because the user explicitly chose this transition on 2026-11-10. Will ask via mockups in the next phase whether to unify the full entry path | |
| T4, T7 | Locked buttons (opening and mid-turn) now dim to `.382` opacity. This rule had been dropped on Nov 16 when disabled styling switched to dimming text only | Flow recording: dim during opening and turn playback, bright on input turn |
| T5 | Kept as-is for now (ability and item plates attach to their owner's HP plate). Will review together with phase 4 plate layout mockups | |
| T6 | Long-press hint now shows only on the first move-selection turn. Also fixed team preview being counted as a selection turn, which had hidden the hint before turn 1 | Control screenshot on turn 1 |
| T8 | During replay playback from the start, end-state copy (`다음 판을 기다리는 중…`) and buttons stay hidden until the result appears, while reserving space invisibly so the mobile deck does not grow by one line and shift the stage up 52 px at the end. Direct replay links also wait inside the match frame instead of the site loader | Stage rect matches at mid-match, end, and rewind on both 390 and 1440 |

Shipped alongside these fixes: the damage helper became a textless bar along the bottom of move buttons (mockup A), and HUD stat changes now show stages (`방어 ▲1`) instead of multipliers.

## 5. Almanac motion (2026-11-24)

When the site switched to YPL League Almanac, battle transitions were rewritten using Almanac motion verbs (enter 420 ms, exit 260 ms, tone 160 ms, rule draw) based on recorded frames. Contact sheets are in scratchpad folders `motion-battle` (before) and `motion-battle-after` (after).

| Scene | New behavior |
|---|---|
| Start battle, rematch | Stage Pokémon return to their balls while the arena dims toward the page background via canvas opacity (no black or navy overlay). Everything else exits in 260 ms while the pressed button shows a busy line. Mobile top and bottom bars exit over the same 260 ms. The dimmed arena and match header remain until the next view mounts, leaving no blank frames. On rematch, the turn counter exits and header copy (`종료` to `선출 중`) transitions by tone. Computer battles open team preview on frame 1 using pre-fetched state |
| Team preview to battle (`changeover.js`, shared across 도전의 탑 matches) | Preview rows exit top to bottom in 38 ms steps over 260 ms (text and sprites first, rules after), along with the confirm button. The stage holds its box; once the battle frame mounts, a 2 px bright rule draws from the start edge across the top of the stage (420 ms) and both strips rise 12 px. The arena brightens from the background in one 420 ms pass (audio and ball throws unchanged) and the rule exits. Newly mounted pieces (side party, bottom controls) arrive in reading order, with locked buttons already dimmed to `.382`. Removed the tile grid |
| Opening | The header turn shows a dim dash before turn 1, then swaps to the turn number in place with a single brighten |
| Ability and item plates | Even when the owner's plate is absent, they rise 12 px on their own side instead of sliding in from off-stage, and exit by opacity only |
| Match end | One beat: a 2 px rule draws from the start edge beneath the winner's strip (420 ms), copy rises 12 px, the loser's side dims by tone, and the result band rises 12 px on the same beat (removed the end-line message delay that previously separated them by ~1.1 s) |
| Selections | The 2 px rule on saved teams, team-preview cards, the Mega button, and 도전의 탑 gatekeeper slots now draws from the start edge over 160 ms instead of snapping in one frame. Selected teams no longer invert colors |
| Lobby | Removed the pulsing floor ring. Waiting for an opponent is indicated by the strip's amber mark and text |
| HP bar | Depletes over a `--rule` track instead of raw background |
| 도전의 탑 tab | In dark theme, the tower container mounts with the page's navy background before frame 1 (no black flash) |

Remaining notes: the lilac tint seen on `다시하기` in dark theme was simply pointer hover (`--btn-bg-hover: var(--dim)`); moving the pointer off leaves it white (verified in recording). Real-device mobile runs and between-match 도전의 탑 flows (PGlite harness) were not recorded in this pass.

## 6. Between-match and run-end transitions in 도전의 탑 (2026-11-24)

User feedback: "다음 배틀을 할 때 굳이굳이 끝난 배틀 창으로 돌아와서 몬스터볼로 돌아오게 하는 연출이 부자연스럽던데" and "연승이 끝나서 로비로 나갈 때도 중간중간 화면이 부자연스럽더라고". Recorded between-match transitions for the first time at 390 px using the PGlite harness (real SQL and battle function, opponent HP 1).

| Scene | Before | After |
|---|---|---|
| Next match, continue | The tower on the door screen disappeared at 250 ms, the finished arena reappeared so Pokémon returned to their balls, the walk into the tower door played invisibly inside the exiting panel, and a headerless blank frame appeared at 2235 ms | When `.streak-break` already shows the tower, `goingIn` keeps that view mounted and skips mounting the arena. The door lights up orange on the live tower, the camera walks through it, and team preview fades in out of that darkness |
| Exit, retry (run end) | The battle view vanished in one frame, the tower rendered at battle width (390 px) before page margins returned (350 px), and the entrance camera computed from the initial width jumped to the new width at 1385 ms | The view exits over 260 ms before the tab appears (`leaveNow`, matching the header back button). Tower entrance and approach recalculate camera bounds against the current box every frame |

Remaining note: after walking into the tower door, about 500 ms of darkness (background with header only) sits before team preview fades in. Desktop 1440 px and real phones were not recorded in this pass.

## 7. Going in through the tower's door (2026-12-01)

User feedback: "애니메이션 자체는 좋은데, 뭔가 묘하게 번쩍이거나 끊기는 것 같은 느낌이 들어". Recorded the tab's going in (door lights, align, dive) at 390 px with 4x CPU throttle, every compositor frame plus a per-frame trace of the tower's state, Chrome traces and CPU profiles, in dark and light, on a regular door and the gatekeeper's.

| Cause | Measured | Fix |
|---|---|---|
| The next door lighting to live tweened its value 0.382 to 2 through the won band (0.75 to 1.05) | One frame of the door in the won white between amber and amber | Next and live meet in their own lane (3 next, 2 live; `tower.js lane`, `towerGL.js`), the inset and the full light added, not maxed (max dimmed it to brown halfway) |
| An animation's clock started when it was asked, not on its first frame | The dive's first frame came 67 ms late and skipped the start of its curve | `animate` starts `t0` on the first frame drawn |
| The align eased out3 from a camera at rest | Eye 9.24 to 4.28 in 70 ms: the tower leapt at the eye | The align eases in and out |
| The dive's swoosh was the session's first sound on the silent tab, so the effect buses (a convolver each) were built in the scene, or by an idle warm-up that landed mid-dive | 50 to 78 ms long tasks during the dive, two or three a run (`sfx.js strip`) | The tab warms the sound (`warmSound` in `useWarm`); `warmWire` waits for the context instead of giving up before it is made, and builds a bus only in an idle stretch of 40 ms or more (or after 3 s) |

| The live door lit its own jambs and sill amber (bounce light) and kept an 85% rim inside the opening; the owner: "호박색 외곽선? 같은 것이 반짝이는", the shimmer meant from the start | As the door filled the screen these read as an amber frame, thin slivers glinting at the jambs' edges as the angle turned, and the frame stayed lit after the opening went dark | The amber door casts no bounce and fills its opening in one colour; a won door's white bounce stays |

After: six runs with sound on, no long task and no frame over 25 ms from the door lighting to the dark. Not recorded: the real tab through the PGlite harness, desktop 1440, a real phone, and the handoff of the dark to team preview (`liftArrive`).

## 8. The tower as a stack of sheets (2026-12-25)

The tower's model and every one of its scenes were rebuilt (`tower.js`, `towerGL.js`; the law is in `docs/design/PAGES.md`, the tower's chapter). Sections 4 to 7 describe the tower with doors, which is gone. Recorded on a production build against the PGlite harness: whole runs at 390 dark (signed in and guest), 390 light and 1440 light, with `scripts/visual-audit-env/streak/t9.cjs`.

| Found in the recording | Measured | Fix |
|---|---|---|
| With no climbers read (the break) or a new month, the stack was only as high as one's own run | One or two sheets in an empty stage | Three floors are stone at the least, and the break keeps the last best the tab read (`bestOf`) |
| Setting out from the draft, the hall went out with the page, so the going in played unseen | Empty page from about 420 to 1500 ms | `.tw-hall` is in `KEEP` (`BattlePage.jsx`) |
| The ground left behind moved to the next stage over 420, ground on ground, which nobody could see | About 420 ms of nothing added to every game | It stands over the next stage for 160 and clears (`liftArrive`) |
| On a phone the others' labels ran into the tower, English and 320 wide the worst | Labels over the sheets | The tower stands as far left as keeps 14 between its foot and their column; the floor's label is short on a phone (`stand`, `tag`) |

Measured on the same build: `next` and `fell` at 390 with 4x CPU throttle, no frame over 34 ms; changing the month's climbers, two (50 and 83 ms); standing still, 0 draws in a second; after a drag is let go the last draw comes at about 2.0 s. Reduced motion, no WebGL2 (the flat drawing), a lost and restored context, a theme switch, a 1100 by 620 window, 320 wide in English and Japanese, and a watcher following a run into its next game were each looked at.

What is left: on going in and on the tab's first load a few frames of 50 to 270 ms fall while the next screen mounts, not in the tower's own scenes. About 250 ms of plain ground stands between the dive and team preview. A real phone was not recorded.

## 9. The slab becomes the court (2026-12-26)

User feedback: "각 층 진입 애니메이션이 너무 어색해. 진입 애니메이션 다시 설계해봐". Recorded the old going in and the new one against the stand-in backend with a software renderer (6 to 12 frames a second), so what is drawn was judged here and smoothness was not.

| Found in the old scene | Fix |
|---|---|
| The camera passed between two slabs, so the scene ended as two amber bars cut by the square canvas | The camera no longer goes through: the lit slab comes out of the tower whole (`takeOut`, `uOnly`, `slabOf`) |
| Plain ground stood between the dive and team preview, so the two screens had nothing in common | The slab stays over the window while the next screen is made and is laid down as its court (`towerLand.js`) |
| The old tab's unmount cleared the scene, the slab with it | `towerLeave` leaves a slab that is out alone; it goes out by itself after 8 s if no screen takes it |
| The fading tower's top was cut by the canvas's edge | The rest of the tower is gone (300) before it grows that far |

Looked at: 출발 and 다음 판 at 390 in dark, 390 in light, 1440 in dark. Not recorded: a real phone, a real GPU, and frame times (measured the same day, section 10).

## 10. The slab's frames (2026-12-26)

User feedback: "층이 경기장이 되는 그 전환이 좀 버벅여". Recorded with a real GPU (Radeon 780M) against the stand-in backend, by the screencast's frames; a phone is 390 at 3x with the CPU slowed 4 times.

| Found | Fix |
|---|---|
| The slab stood still for 517 to 651 ms on the phone while the next screen was made: React's mount took about 390 of it and the WebGL stage, built inside the mount, about 220 | The slab comes nearer by 6.2% on the compositor while the main thread is busy; the stage is built only once the slab lies down (`slabOut`, `slabGoes` in `changeover.js`) |
| Then it moved in frames of 67 to 167 ms: a canvas the size of the window was painted again for every frame | The slab is planes moved by transform and opacity alone, their steps worked out once before the landing. The court's lines are painted once |
| A `matrix3d` between two steps leapt out of shape | Each step is a translate, a matrix and a perspective of its own, so the steps between hold the shape |
| The first landing frame put the slab back at its smaller size | The landing starts on the next frame, and the approach is never cancelled, only counted out |
| On a desktop 3마리 더 고르기 stood lit alone on the bare page before anything else had come | It joins the line-up (`useMatchLit`) |

| Longest gap between frames while the slab goes in | Before | After |
|---|---|---|
| 390 dark, CPU 4 times slower | 517 to 651 | 34 (67 once, after it lies) |
| 375 by 600 light, CPU 4 times slower | not recorded | 34 (67 once, after it lies) |
| 390 light, between two games, CPU 4 times slower | not recorded | 33 |
| 1440 light | 133 | 33 (50 once, after it lies) |
| 1440 dark | not recorded | 34 |

The main thread is still held for 384 to 484 ms on the slowed phone; nothing on the screen waits for it now. Under reduced motion there is no slab, and team preview takes the tab's place at once. Not recorded: a real phone.
