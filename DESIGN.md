---
name: YPL — Yonsei Pokémon League (League Almanac)
description: "The league's almanac in navy. Nothing stands on a surface: entries are set on the page in type, closed by hairlines, and a section opens with a thick rule. The decided thing is set larger, heavier and over a thick rule. Numbers the page announces are large thin figures. One amber mark means live. Every measure comes from one ratio, phi. Dark first, light equal."
source: "this file; the values in src/styles/tokens.css, the shared parts in src/components/common/Board.jsx and src/styles/board.css, the measurable rules in tests/designLaw.test.mjs"
status: "The almanac replaced the scoreboard on 2026-11-24 (the owner: 전광판 스타일 대체는 단 하나도 빠짐 없이 전부; the approved draft is .design-board/2026-11-24-almanac/, the records page). The home was rebuilt as the league's cover the same day (the owner's draft A, .design-board/2026-11-24-home2/cover.html) The owner called it the site at its best, and every new screen is judged beside it (The cover is the standard)."
scale:
  base: 4
  space: [4, 8, 12, 20, 32, 52, 84]
  type: [12, 15, 20, 32]
  reading: { phone: [17/30, 26/36], desktop: [18/32, 32/40], column: 709 }
  figure: [32, 40, 84, 120, 240]
  weights: [400, 600, 700]
  figure-weights: { "84 and up": 200, "40 and up": 300, under: 400 }
  radius: 0
  line: { hair: 1, rule: 2 }
  height: { strip: 32, control: 44, row: 52, row2: 64, counter: 84 }
  breakpoints: [640, 860, 1100]
  content: { full: 1200, columns: [709, 439], sheet: 576, sheet_match: 709 }
  motion: { press: 100, tone: 160, leave: 260, light: 420 }
  stagger: { row: 38, display: 62 }
---

# YPL League Almanac

**리그 연감: 리그가 매 시즌 펴내는 공식 기록집. 면 없이 종이 위에 글자와 줄로 짓고, 큰 숫자는 가늘게 세운다.**

The site is the league's almanac. The navy ground is the page. Nothing stands on a box: an entry is set on the page in type and closed by a hairline, and a section opens with a thick rule. Emphasis is size, weight and the thick rule: the one decided, current or chosen thing in a group is set lit over a 2px rule, the rest dim or muted. Numbers the page announces are large figures set thin in Albert Sans, the larger the thinner. The only colour beside navy is an amber mark for what is live, and the types' own colours. Nothing flies; things arrive.

Two things never change: the golden ratio behind every measure, and the navy `#081C3D`: the words in light, a sheet in dark, and the hue of the deep navy (`#050D1F`) the dark page stands on.

## Module map

Load `DESIGN.md` for core laws, scale, hierarchy, and colour tokens, then read only the module needed for your task:

| Module | Covers |
|---|---|
| [docs/design/COMPOSING.md](docs/design/COMPOSING.md) | 30 screen composition rules + Made by people (anti-AI rules) |
| [docs/design/COMPONENTS_AND_VOICE.md](docs/design/COMPONENTS_AND_VOICE.md) | Typesetting, Controls, Icons, Bars, Sheets/Dialogs/Toasts, Motion, Voice & tone |
| [docs/design/PAGES.md](docs/design/PAGES.md) | Per-screen specs (Home through Admin) |
| [docs/design/BATTLE.md](docs/design/BATTLE.md) | Battle stage, HUD, Challenge Tower (도전의 탑), World Tournament, Rooms, Spectating |

## Philosophy

YPL is the league's official record, read on a phone at the venue between matches. So the site reads like a well-set almanac, not like a club homepage and not like a machine.

- **It records, it does not decorate.** Every figure on a screen is read from data. Where there is no fact the page stays empty; it never fills the space with an illustration or a claim.
- **What is happening now comes first,** then the record, then the archive.
- **Emphasis is size, weight and the rule, not colour.** One hue, navy. The decided thing is lit, larger and over a thick rule; the rest is dim or muted. Amber marks what is live and nothing else.
- **Type and rules, not boxes.** No surface, no radius, no shadow, no blur, no glow. What separates is space and a hairline; what opens a section is a 2px rule.
- **The big number is the voice.** A figure the page announces (a rank, a generation, the days to an event, a score) is set large and thin, as an almanac sets its standing figures. Everything read in a line is type.
- **It arrives; it does not fly.** Only the home's single `coverOpen` and the three moments (a winner decided, a title won, a party submitted; Motion) stage a rise; ordinary arrivals and page switches fade cleanly in place over 160ms, and nothing that stands moves again.
- **One ratio decides.** Space, type, heights, splits and time all come from phi.
- **Clean, simple, refined.** When a screen feels busy the fix is to take away, never to add a layer (the owner, 2026-11-24: "깔끔하고 심플하고 세련되고 숫자를 크게 쓰는").
- **Made by people.** Nothing on the site may read as made by a machine (Made by people).

## The cover is the standard

On 2026-11-24 the owner said the home, the league's cover, is the site at its best. Whoever runs the site next holds every new screen beside it. These are the points the owner pressed while it was made, each with their words:

1. People admire how a screen is set, and data alone never earns that ("사람들이 감탄하는 건 데이터가 아니라 미감이거든"). The home holds no ranking, notice list or champions' wall; each has its own page.
2. Reduction starts from zero ("덜어냄의 미학"). Deleting sections from the old home was called careless ("이건 그냥 성의가 없는 거잖아"), so the cover was rebuilt around what was left.
3. The league is the hero ("핵심은 포켓몬이 아니라 우리 ypl이야"). A showcase leads with YPL's own name, Wing Y, wordmark, navy and facts. One Pokémon set large on the home looked out of place.
4. A function on the home is a small key on the League line: a bold word and a dim second word, ordered by what a visitor does now ("기능적인 부분은 버튼 정도로"). The home never gains a block, a card or a second screen.
5. The cover fills the room between the bars at every width from 320 to 1920, and a phone gets the same cover as a desktop ("폰에서도 데스크탑과 같은 경험을 주었으면 좋겠어").
6. A screen that still looks like a mock-up is not shown as done ("여전히 프로토타입 느낌이 강해. 최고의 역량으로 심미성을 극대화해봐"). Every joint gets the finish of the whole (Composing a screen 23).
7. When the look changes, it changes on every screen, the admin, the battle and 도전의 탑 included ("단 하나도 빠짐 없이 전부 … 모든 것을 샅샅이 뒤져").
8. Numbers are set large and everything else stays quiet ("깔끔하고 심플하고 세련되고 숫자를 크게 쓰는").
9. The cover's first open (`coverOpen`) is the only staged entrance; the three moments (Motion) are played once, when they happen. Every other screen lights in the ordinary way (Motion).
10. A form should hold the tenth season without a new layout. The hall of fame became a lineage for this reason ("계속 챔피언이 쌓일테니까"): a new champion adds a line.

### Adding a feature

- Read Philosophy, this chapter, Composing a screen and the chapter for the screen you change, in that order, before writing code.
- Put the feature on the page that already holds its kind: records on 기록, an event's facts on its notice, battle things in 배틀, tools under 더보기. The home gets one key at most, and only for something a visitor does now.
- Build it from the shared parts (`src/components/index.js`: `Board.jsx`, `Field.jsx`, `TeamSheet.jsx`, `sheetGeometry.jsx`, `Button.jsx`, `Fig`, `Empty`, `Loader`, and shared hooks `src/components/common/use*.js`) and the tokens (`board.css`, `tokens.css`). If nothing fits, write the new value or form into this file with its reason first, then into the code (When the law is silent).
- A new screen or a redesign starts with lettered drafts on the real site and a recommendation. The person who holds the league's design picks one before it is built.
- It is done when `npm test` passes (the design law included) and the screen has been used at 390 and 1440, in dark and light, and looked at next to the cover. If it looks busier, boxier or more explained than the cover, take things away.

## Where the law lives

This file is the law. `src/styles/tokens.css` holds its numbers (including composite width tokens `--w-col-sm` and `--w-dd`, inherited `tabular-nums`, and the single `:focus-visible` ring), `src/components/common/Board.jsx`, `Field.jsx`, `TeamSheet.jsx`, `sheetGeometry.jsx`, and `src/styles/board.css` hold its shared parts (rows, counters, a Pokémon on its floor, fields, choices, tabs, chips, the dock, toasts, type marks, spec/switch rows), and `tests/designLaw.test.mjs` checks every measurable rule on every stylesheet and inline style. A new screen is built from those parts. A change to the law goes here first, then into the code; history is in git, not here.

## Principles

| Principle | Why | So we do not |
|---|---|---|
| Size, weight and the rule are the emphasis | An almanac ranks by setting, not by colour | Colour text to stress it, fill a box behind it, or add a second hue for status |
| Facts replace decoration | Records are why the site exists | Add illustrations, empty badges or typed numbers; every figure is read from data |
| Entries, not boxes | A page of record is set, not framed | Give a thing a panel, a card, a frame, a radius or a shadow |
| Big numbers are thin figures | A standing figure is the almanac's voice | Draw a number as a segment display, a dial or a pip row, or set a reading number (a table cell, a date in a line) as a figure |
| Things arrive, they do not fly | A page is set, it does not perform | Slide pages, bounce cards or move what already stands |
| The venue phone is the measure | It is the main scene | Hide function behind hover, or go under 44 to touch |
| One kind of entry, many forms | A good almanac mixes a table, a standing list, a figure and a portrait | Repeat one row shape down a screen when the content asks for a table or a figure |
| Only this league could say it | Specific facts make a page look made by people | Ship a section, sentence or effect any other site could carry unchanged |

## How the law is written

A law is one of three kinds, and each kind lives in one place.

| Kind | When | Where it lives | Checked by |
|---|---|---|---|
| **A number** | a value the eye compares across the site | a token in `tokens.css`, written once in The golden law | `tests/designLaw.test.mjs` |
| **A measure on the screen** | ink to ink, ink to edge, a Pokémon's feet on its floor | The eye, as a distance and a tolerance | the browser at 390 and 1440, never the CSS alone |
| **A principle** | a choice of meaning: what lights, what inverts, which lamp, the voice | words with examples, no figure of its own | review against this file |

A number is written once; other chapters name the token and its job. History goes in git, not here.

## The golden law

**One ratio, phi (1.618).** No measure is picked by eye.

| Measure | Law | Values |
|---|---|---|
| Rules | a hairline closes an entry, a 2px rule opens a section or marks the decided one | 1, 2 |
| Space | 4 times a Fibonacci number | 4, 8, 12, 20, 32, 52, 84 |
| Type | four sizes, each line on the 4 grid | 12/16 (13/20 on a desktop), 15/20, 20/28, 32/40; an explanation 15/24; long reading on its own pair, 17/30 and 26/36 (18/32 and 32/40 on a desktop) |
| Figure | the height of a figure's digits, set in Albert Sans at font-size height / .72; 200 from 84, 300 from 40, 400 under | 32 and up, each height set from the space tokens: 32, 40 and 52 in a line or a counter, 84 and 120 for a block's figure, 136 to 356 for the one figure a page stands on (the podium, the hall's generation, 404) |
| Height | a strip, the touch floor, a row, a two-line row, a counter | 32, 44, 52, 64, 84 |
| Split | 1.618 to 1 | the champion's text and picture (132 to 216), the desktop columns (709 and 439 in 1200), a counter to a row (84 to 52) |
| Time | each verb about 1.618 times the last | 100, 160, 260, 420 |
| Stagger | 100 by 1/phi and 1/phi squared | 62 between displays, 38 between rows |
| Press | 1 minus 1/phi to the 8th | .976 |
| Floor | a quarter of a picture cell, or the line of words under it | 24% |

Outside the law on purpose: the 44 a finger needs; the 1 and 2px lines (the hairline halves to .5 on a 2x screen); the icon grid of 16, 20 and 24; the Wing Y's own proportion; navy `#081C3D`; the content width and breakpoints, which sit where content breaks.

## Hierarchy

**Everything on a screen stands on one of six tiers, and a tier is one look.** The tiers are the page's order of importance; the golden law gives their numbers. A thing takes the look of its tier and nothing else, so the eye ranks a screen without reading it.

| Tier | What stands there | Look | Tag |
|---|---|---|---|
| 0 Figure | what the page announces: the countdown, a clock, a score, a counter, a rank on a podium, a generation, 404 | a thin figure (Fig: 120 or 240 hero, 84, 40, 32) | none: an image role with its value as text |
| 1 Page | the page's name (기록, 공지, 대진표, 배틀); a thing's own title when it opens in the page's place (a notice, a post, a bracket) | the name `.page-title`, 52 on a phone and 84 on desktop, 700, lit; a thing's own title 32/40, 700 | `h1`, one a page |
| 2 Section | a section's title, or a sheet's that is filled in (one that is read says its name at 32: Sheets); the one name an entry exists for (a lead notice, the current champion, a placing's winner) | 20/28, 700, lit | `h2` for a section, `h3` for a sheet, none for a name in an entry |
| 3 Row | a row's title, a name in a list, a button's word, a field's value, a tab | 15/20, 700 (titles, buttons) or 600 (fields, tabs) | `h4` only for an entry's own title |
| 4 Reading | a notice's, a post's or a policy's body; an explanation in the interface | 17/30 (18/32 on desktop); an explanation 15/24, 400 | `p`, drawn by `Prose.jsx` |
| 5 Label | a label, a grey line, a unit, a hint | 12/16 (13/20 on desktop), 600 a label, 400 a grey line, dim | never a heading: a label over a control is its label |

- **One tier, one look.** No fifth size, no colour, no weight outside the tier's. A tier's size is never borrowed to lift something: emphasis inside a tier is light (lit, then dim, then muted) and, for the one decided, current or chosen thing of a group, the decided look (Emphasis).
- **Two exceptions, both named.** A page led by a figure has its figure as tier 0: on 404 the `h1` is the figure's caption, 20 on a phone and 32 on desktop; the home is led by the league's name set as three figures, and its `h1` is that name for the screen reader alone (The cover is the standard). The decided record's one name, the reigning champion on the hall's crown and a bracket's winner on its 우승 line, stands at 32: the record exists for it.
- **When two things of one tier meet,** the page's order ranks them (what is happening now first, then the record, then the archive), and then their light; never a size between the tiers.
- **Actions have three tiers** and only three: the main action (a filled lit key, 52, its words in `--on-lit`, an icon before the word only when explicitly meaningful: ✓ when it commits, + when it creates, ↗ when it leaves the site — never a default → arrow; one a screen and one a sheet), the second action (a hairline word key with no box, 52, or 44 in a row of small actions), the link (an underlined word). A sheet's or dialog's confirm is its main action; a destructive confirm is the main action too, without the ✓ (a ✓ says done; a delete is not a thing done well), its sentence says what it destroys, and the keyboard's focus starts on the way back. Beside a back action the main action stands last and larger, 1.618 to 1.
- **There is one surface, the ground.** An entry stands on it closed by a hairline, a section opens on the 2px rule, `--tint` is the one step a door takes under a pointer, and only the main action key and a toast are filled (Entries and rules).
- `tests/designLaw.test.mjs` holds the tags and the actions to their tiers: an `h1` is 32 or the page's name, an `h2` and an `h3` are 20 (the named exceptions excepted), and a button is main, second or link.

## Composing a screen

See [docs/design/COMPOSING.md](docs/design/COMPOSING.md) (`Composing a screen` 1–30).

## Made by people

See [docs/design/COMPOSING.md](docs/design/COMPOSING.md#made-by-people) (anti-AI-slop rules and copy bans).

## Space

| Space | For |
|---|---|
| 1, 2 | the hairline under an entry; the 2px rule over a section or under the decided one |
| 4 | a label and its value; a title and its grey line |
| 8 | a field label to its field; inside a control |
| 12 | a section title to its content; an entry's ink to its hairline above and below; a counter's label to its figure |
| 20 | the phone's gutter, a sheet's side on a phone; between blocks in one section; a field to the next; a page title to what follows it (its tabs, its search, its first entry) |
| 32 | between groups; a page title under the bar; the desktop gutter; a sheet's side on a desktop; a record sheet's name to its body |
| 52 | between sections; the desktop column gap |
| 84 | between chapters on desktop |

Outside beats inside by one step. Composite width tokens `--w-col-sm` (`s21 + s13` = 136) and `--w-dd` (`s21 * 2 + s13` = 220) in `tokens.css` stand for repeated small column and dropdown widths rather than repeating raw `calc(...)` expressions. An entry has no side padding: its words start on the column's own edge, where the rule over it starts. Desktop content is 1200 wide. A page with two kinds of thing splits it in two columns, 709 and 439, with 52 between them (the home; the team builder's list 439 and editor 709, with its rules on the same lines); both columns share their heading lines and their last line. A page of one list or one kind of entry (공지, 기록, 칭호, 명예의 전당, 게시판, 소개) uses the whole 1200, so its head's right end and every row end on the bar's right edge, a short bracket tree included. Its controls do not: a search, a select and a key follow Composing a screen 27. No page leaves a column empty; a form that is a whole page (making a bracket) uses the 1200 like a list page, its actions in the 439 at the right end.

Between a phone and the desktop (640 to 859: a tablet, a phone on its side) the phone's page stands as one 576 column on the ground, and the bars' contents, the docked action, its toast and the sheets stand on the same two lines; the tab bar still spans the window.

## Colour and light

Two layers in `tokens.css`: primitives and semantic tokens. Components read semantic tokens only.

| Token | Job | Dark (default) | Light |
|---|---|---|---|
| `--ground` | the page | `#050D1F` | `#FFFFFF` |
| `--panel` | the ground itself since the almanac: what was a surface stands on the page | `#050D1F` | `#FFFFFF` |
| `--panel-2` | the ground itself, as `--panel` | `#050D1F` | `#FFFFFF` |
| `--sheet` | the ground of a sheet or a dialog, and of everything in it | `#081C3D` | `#FFFFFF` |
| `--tint` | the one step a door, a menu row or a key takes under a pointer | `#0E2449` | `#E8ECF2` |
| `--rule` | the hairline that closes an entry, a bar's track | `#1D365F` | `#CED5E0` |
| `--lit` | lit: titles, names, figures, the thick rule, the main action's fill | `#FFFFFF` | `#081C3D` |
| `--dim` | dim: labels, grey lines, units | `#A8B8D3` | `#46536C` |
| `--mute` | muted: a loser, a waiting slot, a placeholder, rank numbers | `#8196B9` | `#56637A` |
| `--signal` | the amber mark: live, and nothing else | `#FFB21A` | `#B36F00` |
| `--gold` | the champions' gold: their rail, a banner's cap, a generation's figure (Titles), never a surface or a word | `#D9B45A` | `#7A5C12` |
| `--off` | the opacity of a faint mark (a stepper's dead end, a track's unreached part) | .08 | .06 |

- **One hue, navy.** In light the words are navy, not black: the whole site is one colour on one ground. Pokémon type colours are content and stay as drawn.
- **A type is its symbol everywhere** (2026-12-01, the owner: "타입을 묘사하는 모든 곳에 적용", "굳이 글로 서술하지 않고, 직관적으로 알아볼 수 있도록"), a Pokémon's or a move's alike, on the page and in the saved image: the games' own symbol (`public/brand/type-symbols.webp`, as the title seals draw it; on the page its three cuts at 28, 56 and 84 a symbol, one for each pixel density, since the 384 sheet drawn down to 28 by the browser had ragged edges, 2026-12-27), 20 square, in the type's colour on the ground with nothing under it (the owner's pick of draft B over a filled square, which stood louder than the name and the Pokémon: "네모 배경 없이 아이콘을 타입 색상으로"). A type colour that reads under 3:1 on a ground takes the least of the words' colour that lifts it there (`--type-mark`, measured on both grounds: electric and ice 32%, flying 23%, rock 16%, ghost and dark 15%, fighting and fairy 12%, normal 11%, ground 8%, bug and steel 5%); on a move key, already its type's colour, the symbol is the key's white. Its name is in the tag for a screen reader and in its title for a pointer, never shown: a type is then the same width in every language, so two types never part over a long word and a single type is the same shape as a double one (before, 불꽃 고스트 stood on one line and ほのお ゴースト broke onto two, and cards side by side started their abilities at different heights). Two types stand side by side 4 apart, on one line, everywhere. Square and on whole pixels, never slanted, so every tag draws alike. A trainer's league is not drawn in the records' lists since the almanac (2026-11-24): it stays in the words read out for the row and in the trainer's sheet. A signed-in trainer whose account holds their record finds their own things by 나 after their name (2026-11-16, the owner's pick of draft B; a 12 dim word since 2026-11-24), in the records' lists, in their match box and in the match sheet. Nothing else marks one's own: no rail, no second entry saying it again.
- **Content colours** live in `tokens.css` beside the site's own: the eighteen types (`--type-fire`), the word that reads on each (`--on-type-light` white or `--on-type-dark` navy, whichever has the higher contrast), and the Mega emblem's helix (`--mega-1` to `--mega-5`). They are the same in both themes.
- **Solid only.** No gradient, sheen, glow, soft light, blur or grain. Titles are postmarks under the same law (Titles and hall of fame, 2026-12-24, replacing the flat Almanac Seals of 2026-11-26): one ink a seal and the page's own ground, a middle tone only as lines cut into it. Colour never comes from opacity, with three exceptions: a faint mark at `--off`, a picture in a disabled control, and the veil behind a sheet.
- **고대비 (high contrast)** (2026-11-22, the owner's pick of draft A; a real high contrast 2026-11-24, the owner: "드라마틱한 차이가 없달까. 진짜 고대비 모드로 만들어줘"; then on the platforms' own convention the same day, the owner: "고대비가 근데 저런 스타일이 맞나? 노란색이 더 많았던 것 같은데"; 2026-11-26 separated into a toggle beside 어둡게, 밝게 and 기기 설정 so both dark and light high contrast are directly selectable): a switch in 더보기's 설정 and the top bar's 화면 menu beside 어둡게, 밝게 and 기기 설정, set on `<html data-contrast="more">`. It follows Windows' contrast themes and the browsers' forced colours (read from Chrome's forced-colours palette, 2026-11-24: black Canvas, white CanvasText, LinkText `#FFFF00`, Highlight `#1AEBFF` under black words; in light white, black, LinkText `#00009F`, Highlight `#37006E` under white words): ink for what is read, one strong colour for everything you can act on or that is chosen, a second for what a pointer or a keyboard is on. There is no navy in it. Dark: white ink on pure black (`--hc-black`), dim and muted words near white (`--hc-ink-1` #EDEDED, `--hc-ink-2` #CFCFCF), hairlines light grey (`--hc-line` #BDBDBD), the pointer's step a dark grey (`--hc-step` #2E2E2E); `--act` is the yellow (`--hc-yellow` #FFFF00) of every link and word key, the chosen tab's, chip's, choice's and option's words and their 2px rule, the decided entry (it reads its ink as `--act`), the main key's fill (black words), a check and a switch that are on, a field's line in focus; `--hl` is the cyan (`--hc-cyan` #1AEBFF) of the focus ring, a pointer on the main key and selected text; the live lamp is the yellow. Words and a section's opening rule stay white: what is read is never coloured. Light (밝게 with 고대비 on, or 기기 설정 on a device asking for more contrast in light): black ink on pure white, dim and muted words near black (`--hc-ink-3` #1A1A1A, `--hc-ink-4` #333333), hairlines black, the step a light grey (`--hc-step-light` #E0E0E0); `--act` the forced colours' link blue (`--hc-blue` #00009F, the main key blue with white words), `--hl` their purple (`--hc-purple` #37006E), the lamp a dark amber (`--hc-amber` #7A4A00); yellow is never used on white (1.07 to 1). `--act` and `--hl` are defined only under 고대비 and read only by the 고대비 block at the end of `board.css` (and battle.css's), so 어둡게 and 밝게 are untouched. The veil greys the page, so a black sheet stands over it. Every word and `--act` is 7 or more on its ground and its step, `--act` and `--hl` 7 or more on the ground with their words 7 or more on them, the lamp 3 or more (`tests/designLaw.test.mjs`). The battle: the court is painted again in 고대비 (`arena.js` `hcDark`/`hcLight`: a black court with white lines, a white court with black lines, drawn half as wide again; `gl.js` reads `data-contrast`, drops the floor reflection and the light theme's navy night, and repaints when the mode changes); the plates keep their ground with a 1px rule round them, the HP bar runs inside a 1px ink outline, the message window is solid, a move key keeps its type taken to 40% toward black so its white words stand 7 to 1 on every type, its tags solid black. The tower is drawn in black, white and greys (`battle-stage.css`, `tower.js` redraws on the mode). The Pokémon and type colours stay as content.
- **A QR code is navy on white in both themes** (2026-11-22, the owner's pick of draft A): a phone camera reads dark squares on a light ground, so the bracket's QR sheet draws them from the primitives `--white` and `--navy`, the one place a component reads them (tests/designLaw.test.mjs lists it), with the standard's four-module quiet zone.
- **The reader's own settings** (2026-12-26): every word grows with the browser's text size, the page's name too (`--t52`, `--t84`: 52 and 84 at the usual size); in a battle, one frame that never scrolls, up to what its lines hold. In Windows' high contrast (`forced-colors`) the chosen word's line, the main key, HP bars, move keys and type symbols are drawn all the same; 고대비 stays the site's own.
- **The dark page is the deep navy** (2026-12-27, the owner, of the battle's darker ground: "아주 좋은 변화라고 보여", then "전체에 적용"): `#050D1F`, the same hue as the navy taken near black, on every screen, so words, figures, pictures and seals stand brighter and a hairline and the hover step read more clearly. A sheet and a dialog are a page in the navy itself (`--sheet`): in the page's own colour they measured 1.03 to the veiled page and were lost. A battle's court keeps its navy, so only the stadium is lit (`docs/design/BATTLE.md`), and the brand's own pictures (app icon, share image) keep the navy. 밝게 and 고대비 are as they were.
- **Amber is a mark, never a word.** It marks what is happening now: today's event, a live match, a private bracket in progress. The words beside it are lit.
- **Status has no hue.** Done, waiting, error and success read through words, the amber mark, the decided look and the `!` square, never through a colour.
- **Dark is the first visit.** A chosen theme is stored and set before the first paint. The theme button shows the state the board is in: a sun in dark, a moon in light, a ring half filled (`contrast`, the one other filled icon) in 고대비; pressing it opens the 화면 menu (Bars and navigation).

Contrast, computed from the tokens (AA text is 4.5, the mark 3); `--panel` and `--panel-2` are the ground, so the ground and the hover step are the only two (in a dark sheet, on the navy: lit 16.9, dim 8.4, mute 5.6, mark 9.4):

| | On ground | On tint |
|---|---|---|
| lit, dark | 19.4 | 15.4 |
| dim, dark | 9.7 | 7.7 |
| mute, dark | 6.5 | 5.1 |
| mark, dark | 10.7 | 8.5 |
| lit, light | 16.9 | 14.2 |
| dim, light | 7.7 | 6.5 |
| mute, light | 6.1 | 5.1 |
| mark, light | 4.0 | 3.4 |

## Emphasis: the states of anything

| State | How it looks | Examples |
|---|---|---|
| Lit | `--lit` | a title, a name, a score |
| Dim | `--dim` | a label, a date, a unit |
| Muted | `--mute` | a loser, a waiting slot, a placeholder, a zero in a table |
| Empty | nothing set, or a muted dash in a figure | an unplayed score |
| Decided | `--lit`, 700, larger where the form allows, and the 2px `--lit` rule under it instead of a hairline | the winner, the record holder, the current champion, the chosen tab, chip or option |

**Decided means decided, current or chosen.** One thing in a group. In code it is `.inv`: the class keeps its old name, and inside it `--ground` reads as `--lit` so nothing set in the ground's colour disappears. Only two things are filled: the main action key (a solid lit bar with the ground's words) and a toast, both of which must be found at once.

**What a control does under a hand** (2026-12-26, set beside Apple's, Google's, Microsoft's and IBM's state tables; one meaning a look, on every page and in the battle):

| State | On the page | On a move's key |
|---|---|---|
| Under a pointer | `--tint` | its colour 6% lighter |
| Pressed | `--tint` and .976 of its size | its colour 28% toward the ink and .976 of its size, so it is seen round a finger |
| In focus by keyboard | a 2px line in `--lit` | a 2px white line inside its edge |
| Chosen | lit, 700, the 2px rule | its colour kept, one white line at its foot |
| **Waiting** (it will answer again in a moment) | .7 of its light | its colour sunk to 46% in `--bt-wait`, its words at .78: read, not pressed |
| Unusable | `--mute`, pictures at `--opacity-disabled` | grey, with the reason in words |

Waiting is never drawn as unusable: what comes back by itself stays readable.

**The small things** (2026-12-27, the owner: "사소하고 작아서 사용자 입장에서 이것까지 챙긴다면 감동을 받을 만한 부분들도 심미성을 끌어올리자"):

- **The ring never touches a letter.** A control as wide as its word (a word key, a tab) takes its focus ring clear of the ink: 4 outside a word key, round the tab's whole target.
- **One line where two parts meet.** Where one part closes and the next opens with its own 2px rule, only that rule is drawn. A hairline and a rule less than 20 apart read as one crooked line: the calculator's two sides over the attack, a battle's head over what it reads, a retry key under its error, the draft's counter.
- **A sign that clears stands where the sign that opens stood.** In a cell the × takes the fold's own point, on the value's line.
- **Nothing chosen is not lit.** A filter left at 모든 시즌 waits dim beside the lit one; a season chosen lights.
- **A row that slides under another control** goes under a hairline at that control's edge, never cut in open air.
- **A sentence parts between its thoughts.** Two short sentences stand on a line each, never one broken into the other.

## Figures

**The page announces in figures, the line reads in type.** A figure is a number set large in Albert Sans with tabular digits (`Fig` in `src/components/common/Fig.jsx`, the class `.fig`): days left, a start time and a clock, a score, a rank on a podium, a champion's generation, a live counter, the calculator's damage range and speed, 404. It replaces the seven-segment display everywhere (2026-11-24).

- **The larger the thinner.** 200 from 84 up, 300 from 40, 400 under 40. Its size is the height of its digits; the font size is that height over .72.
- **A leading zero is dropped** (5, not 05), except in a clock (13:00). Nothing to show is a muted dash.
- **Whole numbers only.** A figure never carries a decimal; the calculator shows 68 ~ 81 as figures and 68.4% ~ 81.0% in type under it.
- **Its unit is type,** 20 or 15 (32 beside a hero), on the figure's baseline: 5 일, 6 대.
- **Never under 32.** Below that it is type.
- **One hero a screen, one a sheet.** The lead's figure is 220 on a page and 136 on a sheet (84 on a phone); what else is counted is a row beside it. From 84 up a figure hangs from its column by its ink, pulled .05em into the air a digit keeps at its side, so it starts where the words over it start (2026-12-24).
- A count of the site's own things is not shown at all (Made by people). Everything read in a line (a date, a rank in a table, points in a list) is Albert Sans with tabular digits at its tier's size.

## Marks

An 8px amber square (`--signal`) beside a word, for what is live now and nothing else: 신청 접수 중, a deadline on its last day, 오늘 대회 진행 중, the live match, a running private bracket, a run being played. New or next is said by its word alone, lit and bold (새 글, 새 알림, 제출, 답글 전), in the grey line of what it belongs to (a notice's 새 글 after its date: 11.22 월, 새 글), never stranded at a row's far end; the scoreboard's lit squares and unlit housings went 2026-11-24, and a mark that is off is not drawn. A mark never blinks and never moves, and always stands beside a word that says the same thing. On event day the top bar shows the amber mark with 진행 중 and opens the bracket, and every page but the home and the bracket opens with a 44 strip: the mark, the event's name with 진행 중, and 대진표 at the right.

**The hearts of 도전의 탑** (2026-11-24, the owner: "램프는 하트 아이콘으로 하자. 그게 더 직관적일 것 같아"): a run's lives are hearts, a filled heart for each one left and an outlined heart for one spent or not yet earned; the word is 하트 (하트 +1, 남은 하트 2개).

## Entries and rules

1. **Nothing stands on a surface.** `--panel` and `--panel-2` are the ground itself; no radius, no border box, no shadow anywhere. `--tint` is the one step a door takes under a pointer.
   Nothing is ringed in a colour either: a thing that carries a colour (a type's move key, the red 기권, a tower door in its hue) is its colour alone, and when it is chosen the rule goes under it, never round it (2026-11-24, the owner: "이런 색이 있는 건 외곽선이 있으니 부자연스러워"). In the battle and the tower a card or a key is an entry closed by the hairline under it, and a plate over the picture is one solid colour with no edge.
2. **An entry is closed by a hairline.** What was a panel (`.pn`, `.pn2`) is an entry with a 1px `--rule` under it; a list is a stack of entries. No other line is drawn inside an entry.
3. **A section opens with a thick rule.** A table, a podium, a list or a contents block opens with a 2px `--lit` rule. A table's small dim column heads (순위, 트레이너, 우승), the one place a list names its columns, stand in a 44 band under the rule, closed by a hairline: the rule runs across the whole table with nothing over it, so it parts what stands above (a podium) from the table (2026-11-24, the owner: under the heads it read as an underline of the small words, shorter than the rows).
4. **An entry is a door.** Pressing it goes where its fact lives; one that leads to an address is a link to it.
5. **Rows have fixed heights.** 52 for one line, 64 for a title and a grey line, 44 for a key and value inside a spec, 32 for a match's head strip.
6. **The record holder is decided** (Emphasis): set larger, and over the thick rule.
7. **Golden splits.** A page divided in two divides 1.618 to 1, never in half unless the two are equal.
8. **Controls are lines and solid squares, never outlines** (2026-11-24, the owner: "외곽선이 있는 네모칸이 전부 너무너무 어색해", and a box whose outline fills when pressed, as the comment box did, likewise). No control, key, menu or square is ringed by a `box-shadow` or a border, at rest, under a pointer, in focus or chosen; the one ring left is a keyboard's `:focus-visible` on a key or a link (`tests/designLaw.test.mjs`). A field is its value over a 1px `--dim` line that thickens to 2px `--lit` in focus (by a click as by a key, never a ring) or in error; a long text is a solid `--tint` block, focus laying the 2px line along its bottom; a check and a switch are solid squares (Controls); a second action is a word key; a menu is a solid `--tint` plane; tabs, chips and choices are words with the chosen one over the 2px rule; a sheet is the ground itself over the veil, one solid colour with no edge of another tone (2026-11-23, the owner: 전부 단색으로).
9. **A control row stands on one line.** A search, its chips and a select that act on one list stand 52 tall on ONE 1px `--dim` line drawn under the whole row (`.ctl-row` in board.css); a part never keeps a line of its own at another height. A chosen chip's rule, a focused search's line and an open select's line fall on that same line. On a phone the search takes its own line and the rest share the next; from 860 everything stands on one line (2026-11-24, the owner: three lines at three heights read "분절된 것처럼").
10. **A door keeps room inside its own lit face.** A row-like door (a row, an option row, an alert kind, a lead, a post, a list's last key line, a menu row) lights only its own box under a pointer; its words, check, switch, arrow, time or figure stand `--band` inside that box on both sides (12 on a phone, 20 from 860), so nothing at its ends touches the lit edge, and the lit face never grows past the door (2026-11-24, the owner: "켜지는 면의 크기는 유지하면서 불편함을 해소"). Everything a list is read with takes that same inset (2026-11-25, the owner's choice B: "폭이 다른 게 두 개 있어", "다른 것들도 전부 통일해줘"): its rows that open nothing, the section's head over it and a table's heads and rows set their words `--band` in, so a list's head, its doors and its other entries start and end on one line; the rules and hairlines still span the column, and the page's name, tabs and controls stay on its edge. On a touch screen a scroller draws no bar, so a sheet's right edge is its left's. A cell that opens a select keeps its words `--band` inside it; a key keeps its words 20 inside it.
11. **A control that a list follows opens it.** A search, a control row or the tools over a list, when the list stands straight under them, draw the list's 2px `--lit` rule as their own line, and the list draws no rule and keeps no gap of its own: one line, never the control's line and the list's rule one on the other (2026-11-24, the owner: "두 줄이 있어 보이는 경우"). A table under the tools that filter it keeps only the hairline under its heads.

## Where a Pokémon stands

**A Pokémon always stands over a line, with air under its feet.** The line is the entry's hairline (or the 2px rule for the chosen one); nothing is painted under it and it never gets a box.

- The air is `--foot`, 8, over a hairline and `--foot-lit`, 12 on a phone and 20 on a desktop, over a 2px lit rule, the same for every Pokémon on the site (2026-12-23, the owner, of a six set on the lit rule: "흰색 밑줄이 포켓몬과 너무 빠짝 붙어 있어 불편해 보인다"). It is measured from the picture's ink (`inkCentre.js` reads each sprite's alpha once), not from its box. Where a name stands under the picture, the name's band is the floor; where none does, the floor is the air alone and the picture takes the cell. `.stand > .mon` in `board.css` centers horizontally by default (`left: 0; right: 0; margin-inline: auto;`); screens never repeat centering rules on `.mon`, and only named directional exceptions (such as `.rc-pk-stage .mon` or `.bt-info-hero > .mon.bt-info-mon`) override `left`/`right`/`margin-inline`.
- A party of six is six pictures on one line; a chosen member's name is decided.
- Sprites are transparent; no plate, glow, outline or shadow is added behind them. The battle stage's floor reflection is the one picture under a sprite, and only there.

## Type

Albert Sans for Latin and digits, Freesentation for Korean, Noto Sans JP for Japanese kana and kanji (unicode-range slices for both).

| Role | Size / line | Weight | For |
|---|---|---|---|
| Page name | `.page-title`: 52/60 on a phone, 84/92 on desktop, tracking -.02em | 700 | 기록, 공지, 대진표, 칭호, 명예의 전당, 소개, 배틀, 대진표 만들기 |
| Thing's title | 32/40, tracking -.02em | 700 | a thing opened in the page's place: a notice, a post, a bracket, a form |
| Section and sheet title | 20/28, tracking -.01em | 700 | YPL 시즌 3 순위, 역대 챔피언, an event's name |
| Row title, button, field | 15/20 | 700 titles and buttons, 600 fields and tabs | a notice row, a name, 이번 대회 신청 |
| Long reading | 17/30 on a phone, 18/32 on desktop; its heading 26/36 and 32/40, 700 | 400 | a notice's, a post's and a policy's body (Reading) |
| Explanation | 15/24 | 400 | a sentence in the interface, a comment |
| The page's one decided name | `.big-name`: 52/60 on a phone, 84/92 on desktop | 700 | the last winner on 대진표, the reigning champion |
| Label and grey line | 12/16 on a phone, 13/20 on desktop | 600 labels, 400 grey lines | 다음 대회까지, 6대, YPL 시즌 2 우승, units |
| Figure in a list | 15 or 20, tabular, Albert Sans | 400 (a zero muted) | points, ranks, a table's 우승 준우승 4강, base stat totals |

The page name is the one size outside the four: it is set on the space series (52 and 84), and one thing a page may share it: the decided name the page exists to say, once a page (`tests/designLaw.test.mjs` allows it only on `.page-title`, `.big-name` and the records' podium). On a desktop the label and grey line are 13/20 (`--t12`, `--l12`). They stood at 15 until 2026-12-23, as large as the row titles over them, and a page of rows read as one grey field; a size of their own gives the page its order back, and what is read at length steps up instead. What matters stands bold: 700 for titles, names and figures. A title stands first; nothing small sits above a title except a page's back link and a notice's date line. A long title holds two lines and ends in an ellipsis.

**A line runs to its column.** A line of words breaks where its column ends or where its sentence ends, never earlier: no measure narrower than the column, and no hand-placed break in the site's own copy. There is no exception. `tests/designLaw.test.mjs` holds both. Reading is the one kind of text with a widest measure: see Typesetting.

## Reading

A notice, a post and a policy are read from the first line to the last, so they are set as a book is, not as an interface is (2026-12-23, the owner: "긴 글을 읽을 때 가독성이 매우 떨어진다"). `Prose.jsx` draws every one of them.

- **One column of 709 at the page's middle**, its title, its body and its comments on the same edges.
- **17/30 on a phone, 18/32 on a desktop.** A paragraph stands 20 from the next, a line that follows a line 8.
- **A heading opens on the 2px rule** after 52 (84 on a desktop), 26/36 (32/40), so a long text shows its parts to a thumb that is scrolling. A small heading is 20, after 32 (52).
- **The structure is read, never added.** People paste their writing as it is; `prosePresentation.js` finds the headings (`#`, `◎`, `【 】`, a short line led by a pictograph), the lists and their depth, the small headings and the source line that are already there. No letter, link or line of the writer's is dropped, hidden or rewritten.

## Typesetting

See [docs/design/COMPONENTS_AND_VOICE.md](docs/design/COMPONENTS_AND_VOICE.md#typesetting).

## What stands on what

**Everything stands on the ground, and what sets it apart is its line.** There is one surface (Hierarchy) and five lights (Emphasis); this table is which line and which light each thing takes, gathered so a new part never has to guess. A thing that is not in it takes the row of the thing whose role it shares (When the law is silent).

| What | Holds | Its line | Words on it | Never |
|---|---|---|---|---|
| The page | the bars, a page's name and back link, a section's title and its link, reading (a notice, a post, a policy), the dock's strip, the hero figure on a page led by it | none | lit, dim, muted | a box, a tone of its own, a type colour as a fill |
| An entry | a row, a cell, a counter and its figure, a Pokémon on its line, a spec row, a choice, a chip, a post's comment | a 1px `--rule` under it | lit, dim, muted; amber only as the mark's square | a line drawn inside it, a second tone, a page's reading (a notice's or a post's body stands on the page) |
| A section | a list, a table, a podium, a group of entries | a 2px `--lit` rule over it; a table's dim column heads may stand on it | the section's title over the rule, its entries under it | a second rule under the first |
| The decided one | the one decided, current or chosen thing of a group: a winner, the champion, a chosen tab, chip or option | a 2px `--lit` rule in place of its hairline (under a card or a door, never round it) | lit, 700, larger where the form allows | a second decided thing in the group, an island of the old look (Composing a screen 13) |
| A control | a field, a check, a switch, a second action, a control row | a field's or a row's 1px `--dim` line (2px `--lit` in focus or error); a check's and a switch's solid `--rule` square; a long text's and a menu's solid `--tint` | lit, dim, muted | an outline or ring of any kind (a keyboard's focus ring on a key or a link is the one ring) |
| Filled (`--lit`) | the main action key, a toast, a check or a switch that is on | none | `--on-lit` only, one weight per line | amber (it falls under 3), a paragraph (one sentence at most, a toast's), anything else filled |

- **A type's colour is content** and stands only as the 20px symbol (`type-symbols.webp`) in its colour on the ground or the fill of a type's own cell, its word in `--on-type-light` or `--on-type-dark`. **The champions' gold** stands only on their rail, a banner's cap and a generation's figure. **Amber** is only the mark's 8 square. None of them is ever a word's colour or a surface.
- **A Pokémon** stands on its entry's line with its feet on it, never in a box of its own (Where a Pokémon stands); in the decided entry its cell stays transparent.
- **A figure** stands in the entry it belongs to, or on the page where it leads it; nothing is drawn behind it.
- `--tint` is a pointer's step on a door, a menu row or a key, never a resting tone.
- **Light falls with distance from the point.** In any entry the thing the visitor came for is lit, what describes it is dim, what waits or lost is muted. An entry never holds two lit things of different tiers side by side without the tier's size between them (Hierarchy).

## When the law is silent

**Nothing new is an exception.** The law is meant to answer every case; when a new part seems to fall outside it, the answer is found in this order, and the first step that answers ends the search.

1. **The same role already stands somewhere.** Use that form exactly: its tier, its tokens, its component in `Board.jsx`, its motion. A list of things is a stack of entries, a figure someone asks for is a counter or a figure in type, a pick is a choice, a filter is a chip, a refusal is a sentence in a kept place (Composing a screen 24).
2. **The nearest role by meaning.** A new thing takes the tier, the line and the light of what it most resembles in use, never in look: a thing pressed is a key of one of the three actions, a thing read once is a label, a thing that changes live is a figure with the amber mark.
3. **Fewer parts.** If two forms seem to fit, the one with fewer parts and fewer words wins (Composing a screen 23).
4. **Only then a change to the law.** A new value, a new form or a new kind of motion is written here first, with the owner's word and the reason it could not be one of the above, then in `tokens.css` and the shared parts, then on the screen. A value is never invented in place, a component never carries a private copy of a shared part, and `EXCEPT` in `tests/designLaw.test.mjs` names only a reason written in this file.

A screen built this way cannot be told from one the owner approved, which is the test: put it beside its neighbours, and nothing about it says it came later.

## Controls

See [docs/design/COMPONENTS_AND_VOICE.md](docs/design/COMPONENTS_AND_VOICE.md#controls).

## Icons

See [docs/design/COMPONENTS_AND_VOICE.md](docs/design/COMPONENTS_AND_VOICE.md#icons).

## Bars and navigation

See [docs/design/COMPONENTS_AND_VOICE.md](docs/design/COMPONENTS_AND_VOICE.md#bars-and-navigation).

## Sheets, dialogs, toasts

See [docs/design/COMPONENTS_AND_VOICE.md](docs/design/COMPONENTS_AND_VOICE.md#sheets-dialogs-toasts).

## Motion

See [docs/design/COMPONENTS_AND_VOICE.md](docs/design/COMPONENTS_AND_VOICE.md#motion).

## The eye

Distances are measured on rendered ink at 390 and 1440, within 1px.

| Seen | Distance |
|---|---|
| bar to the first line of a page | 32 |
| a section title to its stack | 12 |
| between sections | 52 |
| an entry's first ink to the column's edge | 0: it starts where the rule over it starts |
| an entry's ink to its hairline | 12 or more |
| a Pokémon's feet to its line | 8 over a hairline; 12 (phone) or 20 (desktop) over a 2px rule |
| a figure's baseline to its unit's baseline | 0 |
| the longest band without ink inside an entry | 40 at most |
| the bottoms of two columns side by side | 0 apart |
| a line of reading at 1440 | 709 at most, about 47 syllables (Typesetting) |
| a title and its grey line, a label and its value | one start edge, by ink |

Centring is by ink: text through the fonts' metrics (Albert Sans with its ascent override), pictures through `inkCentre.js`, except that a Pokémon is placed by its feet, not its centre.

## Layout and pages

See [docs/design/PAGES.md](docs/design/PAGES.md) (per-screen specs for Home, About, News, Board, Records, Brackets, Team Builder, Calculator, Hall of Fame, Titles, Privacy, Alerts, More, Admin).

## Battle

See [docs/design/BATTLE.md](docs/design/BATTLE.md) (Battle stage, HUD, Challenge Tower / 도전의 탑, World Tournament, rooms, and spectating).

## Head and share surfaces

The tab's title names the thing open in the page's place (38회 파이컵 공지 – YPL, 정두호 – YPL; 2026-11-16: every notice read 공지 | YPL), so the back list and a shared link's preview tell them apart ("The tab's title").

- **Tab icon:** the Wing Y alone, 64 wide on a transparent ground, no tile. the one SVG (`favicon-wing-<date>.svg`) is navy on a light browser and white on a dark one; `search-icon-192.png` stands the mark in a circle for search results; `favicon-32.png` and `favicon.ico` are the fallbacks. The YPL letters are not used at tab size: at 16 they are about 5px tall and cannot be read.
- **App icons:** a navy square with the white Wing Y inside the maskable safe zone, because a home screen fills transparency with black.
- **Share image:** 1200 by 630, the navy ground and the brand alone, the mark and the wordmark centred by their ink. No sentence, no counters, no Pokémon: nothing on it can go out of date.
- **theme-color:** the page's deep navy in dark, the navy in light (`App.jsx`). A changed picture takes a new file name, because browsers keep icons.

## Logo

The Wing Y (`public/brand/ypl-wing-y.svg`) and the slanted solid wordmark (`public/brand/ypl-wordmark.svg`) are used as drawn, never redrawn, never animated, in the colour they stand on. On the phone bar the Wing Y is 20 tall beside the wordmark, 8 apart.

## Voice and tone

See [docs/design/COMPONENTS_AND_VOICE.md](docs/design/COMPONENTS_AND_VOICE.md#voice-and-tone).

## Accessibility

- **AA** in both themes for all text; the amber mark at 3 or more.
- **Never light alone.** The amber mark stands beside a word; a winner reads by its weight, its rule and the word 승자 or the result; an error by the `!` square and a sentence; a heart by its fill and the words 남은 하트 N개 read out.
- **Touch:** 44 by 44 at least on a phone; rows and fields are 52; in a battle everything pressed every turn is 52 or more (the moves 64). A phone is a finger and a keyboard (2026-11-10): two quick taps never zoom the page (`touch-action: manipulation` on the root; a pinch still zooms); what a focus or a keyboard brings into view stops clear of the fixed bars, the tab bar and a docked action included (`scroll-padding` on the root); on iOS a field's focus does not zoom the page (the fields are 15, under Safari's 16, so `main.jsx` adds `maximum-scale=1` there only); a battle's whole phone screen takes no text selection or callout; the sound wakes when a finger lifts, not only when it lands; and a phone on its side keeps the battle's head and deck clear of the notch.
- **Keyboard:** everything by key, in reading order, with the one focus ring; a battle and a replay also answer their game keys (Battle).
- **Long press** shows what a thing is; it never does anything, so a press held too long only opens information. Sheets lock what is behind them with `inert`. The first stop is 본문으로 건너뛰기.
- **A figure is read as its value.** Each `Fig` is an image role carrying its value with its unit as text for assistive technology (`aria-label="5일"`); an empty one's dash is not read as a number.
- **Reduced motion:** see Motion.

## Don't

- Do not give a thing a surface: no panel, card, frame, radius or shadow. An entry is closed by a hairline and a section opens with the 2px rule; only the main action and a toast are filled.
- Do not add a hue. Amber is the one mark; status reads through light and words.
- Do not draw a number as a segment display, a dial or a pip row; do not set a reading number as a figure, a figure under 32, or a decimal in a figure.
- Do not give a Pokémon a box of its own or let it float: it stands on its line.
- Do not blur, glow, gradient, sheen or grain anything.
- Do not move what stands: no sliding pages, no rolling or counting digits, no bouncing cards, and no 12px wave lift on ordinary page switches. Only the home's single `coverOpen` stages an entrance and only the three moments (Motion) rise, ordinary screen switches fade cleanly in place over 160ms, and the battle stage moves by its own rules (Battle); nothing else travels.
- Do not animate a shadow, filter, clip, mask or background; move transform and opacity on a picture already drawn.
- Do not use View Transitions snapshots or copy the page for a transition.
- Do not put a small label above a title, or repeat one fact twice on a screen.
- Do not slant, fake a weight, justify, hyphenate, track open, or break a Korean word; do not centre a paragraph or run reading across the 1200 (Typesetting).
- Do not invent a value, a form or an exception in place: find it by When the law is silent, or change the law first.
- Do not change data behaviour from a visual change.

## Open

Built 2026-11-19: draft B on the records, segments taken off the ranking's points and the notices' dates, everything below the first screen drawn at once; then the owner's picks among that day's drafts (`.design-board/2026-11-19-law-drafts/`): 소개 as 1C, 개인정보처리방침's 439 as its articles (2A, 709/439), the hall's crown as 3B, a phone bracket's winner first (5B), the footer's note kept at 15/24 (6A), and every count of the site's own things taken off (the home's and the records' counts, the hall's and the titles' counters).

Measured in the browser but not yet on a real phone at the venue: the strength of the hairlines (1px, .5 on a 2x screen) and of the thin figures' 200 weight, the 44 touch floor on the bracket's 36 rows (the whole match box is the target), and each sprite's feet on its floor. Not yet played on two real phones: an official bracket match, and the battle stage's smoothness on a phone GPU. Waiting on the owner's word (2026-11-09): a practice run of 도전의 탑 that needs no account, which needs the battle function and `streak_runs.sql` to take an unranked run; until then the tab's second action is a battle with the computer. Frame measurements of the battle and 도전의 탑, and what they leave, live in `docs/BATTLE_FRAMES.md` (baseline 2026-11-18). Not yet tried on a real phone: the battle's long press against the browser's own text selection and callout, and the deck over the home indicator's safe area.
