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

The direction is DESIGN.md "Motion" and "Battle": one court seen in turn, only what is ready is shown, what stays between two scenes stays in sight. Since 2026-12-27 `src/pages/battle/court.js` carries the court from screen to screen (lobby, team preview, battle, result, rematch), and the sections below are the record of how each scene got there.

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

The tower's model and every one of its scenes were rebuilt (`tower.js`, `towerGL.js`; the reasons are in the comments of both files). Sections 4 to 7 describe the tower with doors, which is gone. Recorded on a production build against the PGlite harness: whole runs at 390 dark (signed in and guest), 390 light and 1440 light, with `scripts/visual-audit-env/streak/t9.cjs`.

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

## 11. What cut on the battle screens (2026-12-27)

User request: "배틀 화면에서 창의 전환이 이루어질 때도 급작스러운 것이 많음", then the nine findings that followed. Recorded on the dev server against the stand-in backend: 390 dark throughout, 390 light and 1440 in both themes for the stills, 1440 light for the tower's trade.

| Found | Fix |
|---|---|
| Doubles: the moves were swapped for the target picker while both were seen | `passOn` (`motion.js`): the old goes dark in 100, the new is drawn in the dark and lights in 160 |
| The info sheet changed height with its tabs, and its bars came before its words | One height for every tab, and `passOn` |
| The battle page's tabs emptied in one frame, and the lobby's Pokémon came out again each time | `passOn`; a lobby already seen on this visit to the page stands as it was. Opening the page still brings the Pokémon out of the light (section 4, T1) |
| 도전의 탑, between games: the last game's replay, result and turn stayed under the trade and the next opponent | They leave with the result. A phone gives the break their room; a wide window keeps their places empty, so the keys do not move |
| The next beat replaced the old one 38 ms before it was dark, at three quarters of its light | It waits for the old one to go (`leave`) |
| A trade that cannot be made came up whole, then dropped to its dim light in a frame | A picture lights up to its own opacity |

What is left: about 200 ms of plain ground stands between the trade and the tower, and 월드 토너먼트 shows the site's bars and a loader for about 0.4 s between its VS screen and team preview. Not recorded: a real phone, and frame rates at phone speed.

## 12. The stadium and the moves drawn as matter (2026-12-28)

User request: "다른 모든 기술들도 이 정도의 퀄리티로 만들어줘", "경기장과 배경이 좀 ai slop 티가 나는 것 같은데". The court became a stadium (`hall.js`) and what the moves draw became shaded matter (`matter.js`, `matterFx.js`); the recipes and their order are unchanged. Measured on the dev server in headless Chrome, CPU 4 times slower, against the last commit on the same machine.

| | Before | After |
|---|---|---|
| Earthquake, Surf, Blizzard, Thunder at 390, longest frame | 33 to 42 ms | 25 to 42 ms |
| Close Combat at 390, longest frame | 42 ms | 42 ms (117 until the shaders were warmed one a frame) |
| First move of a page, longest frame | 484 ms | 475 ms (both are the audio device waking, `BATTLE_FRAMES.md` section 3) |
| Resizing the window or turning the phone at 390, longest frame | 75 ms | 50 to 75 ms (up to 175 until a worker painted the new picture and the old one stood stretched till then) |
| The way in from 도전의 탑 at 390 (the real rules, a first battle), longest frames | 242, 158 ms | 241, 158 ms (1075 until the shaders and the picture were made beside the page) |
| A whole run (win, loss, loss) after its first battle, longest frame | 117 ms | 125 ms |
| A finished battle opened by its address at 390, longest frame, by turns | 283 to 342 ms | 317 to 334 ms |
| Eleven moves with solid forms (Swords Dance, Frenzy Plant, Fissure, Surf ...) at 390, longest frame, twice each | | 25 to 26 ms, Octolock once 42 ms |
| Length of a move, all 520 | | 349 the same. Moves made by dashing in are up to 200 ms longer after the wind-up was cut (checked on 33) |
| Sounds heard in a move (after `sfx.js`'s 45 ms limit) | | The same in 506 of 520. The other 14 differ by an overlap at the landing or one more falling rock, and Aqua Jet has its own |

The stadium was then cut down (the user: "경기장 배경이 너무 지나치게 화려해. 핵심만 남기고 덜어내는 작업을 진행해줘"). What is left is the round stands in tones a step apart, a wall with one line of light, and the glass floor, which lights only while a move is out. Boards, screen, gate, aisle lamps, the floor's turning colours and, last, the league's mark over the far end ("Y 로고 없애줘") went. At rest nothing in it moves. A quiet ground shows what a busy one hid: the glow of a beam was cut straight at its tail, the wall's light fell into stripes when out of focus, and the light a landing or a move lays on the floor was cut straight at its near side; all three are fixed.

Cut down, the wall and the crowd looked unfinished (the user: "뒤의 펜스가 굉장히 날것인데?", "관중들도 너무 날것 그자체야"). The wall is now panels set in a frame, each with its own edge, shine and shadow, under a cap with one strip of light; the crowd is people (hair, face, shoulders, some with raised arms), large and clear in the front row, softer and darker toward the back. Both are still painted once and stand still.

The moves still drawn with flat pieces were then rebuilt ("새로 만들지 못한 기술 이펙트도 전부 만들어줘"). What has faces or thickness is a form of its own in `solids.js`, shaded pixel by pixel from the upper left: a stone, gem, coin, seed, spear, salt crystal or apple turning in space, a cord wound round a body (its far half behind the body), a vine or thorned root, a chain that hangs and snaps taut, a web, feathers, petals and leaves, the vein of a temper, a gear, and the enamel star, heart, note, Z and steel sword (`toy`). A new thing that is thrown, grown or wound goes there, not in the atlas.

Between screens the picture that is carried is the stadium itself, not the plain court (`court.js`). 도전의 탑 still lays its slab as the plain court, its lines on the stadium's; the hall then lights up over 420 ms. After a lost GPU context the stage used to stay broken; it now comes back.

Nothing that a stage needs may be waited for as it comes up. The moves' programs are asked of the driver one a frame, 0.9 s after the stage, and each is drawn once with nothing to show while the page stands still (`matter.js`); the lamps are drawn plain until their own is built (`hallLight.js`). A form that was several things in one program (stones and gems, fist and horn, star and sword) is a program to each (`KINDS`): at that empty draw the two largest held a phone for 250 ms each, and now none for more than 67. Each was compared with the one it was cut from, every pixel within 1 of 255. The hall is painted by a worker (`arena.worker.js`), asked for as the battle's file loads, on the CPU: 64 ms, where the GPU took 250 and held up whoever used it next. The page paints it itself only as the theme changes or where a worker cannot, and then leaves it to the GPU. The widest picture is kept, since it serves every narrower stage.

What is left: opening a finished battle by its address is one frame as long as before, but the frames over 34 ms add up to 1.3 to 1.5 s against 0.9 to 1.1. Not recorded: a real phone.

## 13. The stage and the battle screen with only the core left (2026-12-29)

User request: "덜어낼 것은 과감하게 덜어내고 핵심만 남은 저 디자인을 난 매우 높게 평가해", then "핵심은 판을 디자인으로 가져오라는 것이 아니라 그 속의 철학을 녹여달라는 것이었어. 배틀 ui에 이 철학을 녹여줘". The stadium of section 12 (stands, crowd, wall, lamps) is gone: the stage is the court on the page's ground.

| | Before | After |
|---|---|---|
| Mega Evolution, Z-Move, Dynamax, Terastallization | Four scenes of their own, rays, shells and cuts | One scene of about 1.5 s: the court steps back to the ground, the one Pokémon stands alone in its light, the court returns |
| Weather, terrain, room | The whole stage tinted, clouds, glares, walls and a ceiling | The court's ground and its air become the field's, behind the Pokémon, and fade into the page with no box round them (`fieldGL.js`); a terrain spreads from the centre circle behind a bright front, a room's panes light one after another |
| A hazard being laid | Pieces land and stay | The pieces are larger and never cut by the stage's edge; as the last one lands the ground under that side lights in their type's colour |
| The camera | Kicked at a landing | Leans only |
| Each side | Plate, balls, bars and marks in boxes | No box: the name with its types and status, then the HP as one bar and in figures; who the foe brought stands at the end of the name's line, as small pictures |
| A move key | Filled in its type's colour with type, category, power, PP and the damage in figures | The same facts on a quiet ground of its type's colour, in two lines and a bar: name and matchup, category, power and PP, the damage it is sure to take. Accuracy and the text on a hold |
| Our party under the moves | Boxes with every mark | One that can come in stands on a ground, with its HP in figures and how the foe's hardest shown attack lands when it is not ×1; the one out and the fallen have none |
| Beside the stage on a desktop | A column with both parties, the log and the settings | Nothing: the same things in one sheet behind the menu key |
| A new turn | A line swept the stage | The number in the bar changes |

The first cut of the same day left a key its name and a hairline, and a side one thin number. The owner: "정보가 너무 많이 생략됐고 가시성과 시인성도 안 좋은 것 같아". What a turn is decided on came back, larger than before, and the empty court stayed (DESIGN.md "Battle").

The same cut first left a field as one flat colour on the court. The owner: "날씨나 필드 효과나 장판 기술 연출이 퇴화했는데? 이거 다시 만들어줘". Each weather, terrain and room is now a ground and an air of its own, drawn by one shader in the court's perspective. Subtraction takes what is not the field (the stands, the lamps), never the field.

The lamps and the worker that painted the hall (section 12) went with the hall.

Checked by playing: singles and doubles against the computer, 도전의 탑 (a win, losses, a run's end, a reload in the middle of a game) on the stand-in's real rules, and a first match of 월드 토너먼트 with all four gimmicks. Not recorded: a real phone.
