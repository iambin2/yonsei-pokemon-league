# YPL Design — Typography, Controls, Motion & Voice

> Part of [DESIGN.md](../../DESIGN.md) (YPL League Almanac). Read together with `DESIGN.md` core tokens and hierarchy.

## Typesetting

**The type is set, not poured.** Type gives the sizes; this chapter is how a line of them is set: the face, where a line breaks, how long it runs, how far apart lines stand, which edge it hangs from, and what never parts. Each rule holds on every screen, the admin and the battle's page parts included, in both themes. Most are written once in `tokens.css`'s base and held by `tests/designLaw.test.mjs`; the rest are measured on the page (The eye).

**The faces**

- **Two faces, and a third only for Japanese.** `--font` sets Albert Sans first, so the Latin letters and every digit in a Korean line are Albert Sans and the Hangul falls through to Freesentation; kana and kanji, which neither has, fall through to Noto Sans JP (`YPL Noto JP`), which never claims Hangul, and punctuation both carry stays Freesentation's; the system fonts after them only stand in until a slice arrives. No serif, no monospace, no display face, no handwriting, no web font from a CDN.
- **Upright only.** Nothing is italic or oblique: Hangul has no italic, and a slanted Hangul is a machine's. `i` and `em` are upright, and a word is stressed by light or weight 700, never by a slant, an underline that is not a link, or quotation marks.
- **Nothing is faked.** `font-synthesis: none`: a weight or a style the files do not have is never drawn by the browser, so a missing 700 shows as a missing file, never as a smeared bold.
- **Three weights for words, each with a job.** 400 reads (a paragraph, a grey line), 600 labels and operates (a label, a field, a tab, a chip), 700 names (a title, a name, a key's word). A figure takes its own weight by its size (200 from 84, 300 from 40, 400 under; Figures), from Albert Sans's own files. A line never mixes weights to decorate; a 700 inside a 400 sentence is a figure or a name, never a phrase for stress.
- **Every digit is tabular.** Figures in a column line up by place, a clock that changes does not jitter, and a score never shifts its neighbours. Albert Sans has no `tnum` feature, so the file itself is built with tabular digits (2026-11-19, the owner's pick A): `scripts/build-albert-sans.py` gives all ten the zero's width at every weight, each centred on it, and leaves every other glyph as drawn. `font-variant-numeric: tabular-nums` is declared once on `body` (plus `.tnum`, `.num`, and `.fig`) in `tokens.css` and must not be repeated in screen stylesheets.
- **Tracking tightens with size and never opens.** 0 at 12 and 15, -.01em at 20, -.02em at 32 and the page name, -.04em on a figure (`--ls-fig`). Korean is never tracked open: spaced-out letters are a slogan's, not an almanac's.

**Leading: the more a text may run, the more room between its lines**

| Text | Size / line | Ratio | Why |
|---|---|---|---|
| a label, a grey line | 12/16 | 1.33 | one line, read in a glance |
| a row title, a key, a field | 15/20 | 1.33 | one line inside a box whose height is set |
| reading, and anything that may run to a third line | 15/24 | 1.6 | Hangul is dense and square; the eye needs the open line to find the next one |
| a section title | 20/28 | 1.4 | at most two lines |
| a thing's title | 32/40 | 1.25 | large type holds itself together |
| a page name | 52/60, 84/92 | 1.15, 1.1 | one line; the larger the tighter |
| a figure | its digits' height | about .72 of its size | a figure is one line; `Fig` sets it |

- A line height is a token, never `normal` (it differs between the two faces, so a line would jump when a slice loads) and never a bare ratio. `1` only on a box whose height its container sets (a digit in a counter, a figure in a chip).
- Text that can wrap to a third line is reading and takes 15/24, whatever its weight.

**Measure: how long a line of reading runs**

- **A reading line holds about 20 to 47 syllables.** On a phone that is the column (about 22 at 390); on desktop it is the 709, about 47 at 15. Reading never runs across the 1200: at about 80 syllables a line the eye loses its way back to the next one. A page of one kind that holds reading (a policy) keeps its reading in the 709; its 439 holds what belongs beside it, never nothing (Composing a screen 26). A notice and a board post are the owner's exception (2026-11-24: the 709 and a 439 held in view beside it read as shut in, "의미 없이 갇혀 있는 느낌"): they read across the 1200 in one column.
- The measure comes from the column, never from a width in characters (`ch`, `em`) on the text itself (Type).
- A short line (a label, a row's title, a grey line) has no widest measure; it runs to its cell.

**Where a line breaks**

- **Korean breaks between words, never inside one** (`word-break: keep-all` on the body). `word-break: break-all` and `break-word` are never used: they split 트레이너 into 트레이 and 너. Japanese, which has no spaces, breaks between phrases (`word-break: auto-phrase` under `:lang(ja)`, with the strict line-break rules; where a browser lacks it, between characters), so わざわいのたま never parts in the middle; a Japanese page sets its words, punctuation included, in the Japanese face first.
- **A run with no space** (an address, a long English name, a code someone typed) may break anywhere (`overflow-wrap: anywhere`), and only inside what people write: a notice, a post, a comment, a form's answers.
- **No hyphens and no hand breaks.** A break is never forced with `<br>` or a space run in the site's own words (Type).
- **The last line is never one word alone.** A paragraph is `text-wrap: pretty`; a title is `balance`, so its two lines stand near one length.
- **What never parts** stands as one unit (`white-space: nowrap` on its own box), and when a row is short of room the free words around it give way first and end in an ellipsis: a figure and its unit (32명, 6대, 5 일), a date with its weekday (11월 7일 (토)), a time (오후 3:05), a range (68 ~ 81), a score (2 : 1), a trainer's name, a Pokémon's name, a key's or a tab's word, a tag, a chip. A key's word is one line always: a key too narrow for its word gets a shorter word, never two lines.
- **How long a thing may run** is its tier's: a page title two lines, a section title two lines, a row's title one line, each then an ellipsis; reading has no limit; a label one line.

**Which edge a line hangs from**

- **Words hang from the start edge, ragged at the end.** Never justified: justified Hangul stretches the gaps between words into rivers.
- **Centred is for one line that stands alone in a box of its own:** a key's or a choice's word, a grid cell's name (a title medal, a type cell), a figure in a fixed cell, a figure's caption on a page led by its figure. A paragraph, a list of lines, a page title over a stack and a section's head are never centred: a column of centred lines is the first look of a machine-made page.
- **Figures in a column hang from the end edge** on their tabular digits, so places line up; a rank number stands centred in its fixed cell.
- **Two lines that belong together share one start edge** by their ink, a title and its grey line, a label and its value (The eye).

**Space inside a line**

- One space between words, never two. A figure and its unit join with none (32명, 6대, 15%). Hangul beside Latin or digits takes a space only where Korean grammar puts one (YPL 시즌 3, 39회 파이컵).
- Paragraphs part by 32 and a heading inside reading stands 20 over its paragraph (`.prose`); a paragraph is never indented and never parted by an empty line of `<br>`.
- A mark stands before its word in one unit (→ 파티 보기), and the pair never parts (What never parts).

## Controls

| Control | Form |
|---|---|
| Main action | One per screen or sheet: a filled lit key, its words `--on-lit`, 52 tall, full width on a phone; an icon stands before the word only when explicitly meaningful (`✓` when it commits, `+` when it creates, `↗` when it leaves the site — never a default `→` arrow, updated 2026-12-02). Beside a search it keeps its own width at the row's right end. On a scrolling screen it docks above the tab bar on a ground strip with a hairline, so it never scrolls away. Beside a back action (취소, 이전, 나중에) the back stands first and the main action last, 1 to 1.618, in a dock as in a sheet; two forward actions keep the main action first |
| Second action | A word key with no box that stands on its own place (2026-11-24, the owner: no outline, "외곽선이 있는 네모칸이 전부 너무너무 어색해", and then not floating either, "너무 공중에 둥둥 떠보임"): lit 700 words centred over the key's own 1px `--rule` line across its share or width, 52 tall (44 in a row of small actions), so a row of keys reads as entries on one ruled line, every key of a bar the same height as the filled main key beside it; a pointer lays `--tint` on the key. In a sheet's bottom strip it takes its share of the strip on its line. One that ends a list (N명 전체 보기) is the list's last entry over the hairline across the column (`Button line`), with no trailing `→` arrow |
| Link | A 12px word, underlined 4px under, in `--dim`; 15 when it stands alone |
| Field | Its value over a 1px `--dim` line, 52 tall, no box; its label 12px dim, 8 above. Focus (by a click or a key) and an error both thicken the line to 2px `--lit`, and a field never draws a ring (2026-11-24: the line is the field, so it is the field's focus too). A long text (글 쓰기, a form's answer) is a solid `--tint` block, no outline, the 2px `--lit` line along its bottom in focus. The placeholder is muted and never replaces the label; where a form is too tight for labels above (a comment), each field is a solid `--tint` cell, its label 12 over what is typed, the 2px line along its bottom in focus |
| Error on a field | The 2px line stays; under it a solid `--tint` 20 square with a lit `!` and the sentence in 12px |
| Choice (a few options) | Words in a row of 44 entries, the chosen one lit and 700 over the 2px rule The chosen one's rule draws in from the start edge over 160 when it is chosen. |
| Chip (filters, counts) | 32 tall words, 12px, 2 apart, the applied one lit and 700 over the 2px rule, the count in its word (전체 59). The target is a finger's 44: it runs 6 past the chip above and below, inside room the row keeps for it; chips that wrap on a phone (the calculator's field toggles) keep 12 between their rows for it The chosen one's rule draws in from the start edge over 160 when it is chosen. |
| Page tabs | Words 15 on a 44 line with a hairline under the row; the chosen word is 700, lit, with a 2px line under it. The line is the word's own (its `::before`, exactly the word's width), so it can never stand off the word; a change of word only slides it in from where the old line stood |
| Check | A solid 20 square in `--rule` (`--tint` measured 1.06 to the ground in dark, too faint to find); on it is filled `--lit` with its check in `--on-lit`; a pointer or a keyboard's focus steps the empty square to `--mute`; disabled it steps down to `--tint`. No outline. A list of kinds to take (받을 알림) is rows with the check at the row's end |
| Switch | 52 by 32, a solid `--rule` track with a 24 square in `--dim` at the left; on, the track goes `--lit`, the square `--on-lit`, and the square slides to the right. No outline. Always the one `.sw`, a span inside the key that turns it (a row, or a 44 key of its own), never the button itself: as a button it takes a phone's 44 minimum and stands 52 by 44 with its square at the top (the sound sheet, 2026-11-22; `tests/designLaw.test.mjs`) |
| Steps of a flow | A row of three words on 44, 12px: done dim with a check, current lit and 700 over the 2px rule, next muted The chosen one's rule draws in from the start edge over 160 when it is chosen. |
| Pager | Three places at their own width (52, 84, 52), centred: back, the page as `1 / 2`, next. A dead end keeps its place and mutes its chevron |
| Select and menu | A select is a field: the value and a chevron over the 1px `--dim` line. Open, the field has exactly ONE line, the 2px `--lit` (in a cell it is the cell's, the button inside drawing none), never the 1px and the 2px together. Its menu, and every menu and popover, is a solid `--tint` plane with no outline; the row under the pointer or a keyboard steps to `--rule`, the chosen one is lit 700 with its check |

Every control has the five states: rest, press (scale .976, 100), chosen (lit, 700, over the 2px rule), disabled (its words and marks muted while its line keeps its place; the main action steps its fill down to `--tint` with muted words; a check's square steps down to `--tint`; a picture in it dims to .382, the one place a disabled control takes its colour from opacity; a row of tabs has no disabled word, since it would read as one not chosen), keyboard focus (a 2px `--lit` inset ring on a key, a link, a choice or an option row, only by a keyboard, defined once globally in `tokens.css` `:focus-visible` and never duplicated in screen CSS; a field's and a search's focus is its 2px line, by a click as by a key; a check's is its square's step; a menu row's its `--rule` step; on the main action a ground ring inside a lit ring). One form for each state everywhere, the battle's page parts included (2026-11-16: disabled had four looks and focus three). Desktop hover lays `--tint` on a door, a key or a menu row. Nothing grows on hover. Canonical shared controls live in `Board.jsx` and `Field.jsx` (`Field`/`Bang`, `SwitchRow`, `SpecRow`, `TypeMark`/`TypeMarks`, `Choice`, `OptionRows`, `useFloatingLayer`).

## Icons

Drawn for this site on a 24 grid: 1.5 stroke, square caps, mitred corners, no curves where a corner will do. Sizes 16, 20, 24. The tab bar: 홈 (a house), 공지 (a page with lines), 대진표 (a bracket's arm into a box), 기록 (three bars), 더보기 (three filled 3px squares). The theme button: a sun with eight rays, a crescent moon. Others: back, chevrons, up, down, plus, minus, close (×), check, search, bell, download, image, external, link, info, alert, lock, edit, trash, refresh, login, logout, form, and the heart, 도전의 탑's lives (2026-11-24), the one icon drawn filled: filled `--lit` for a heart left, outlined and dim for one spent or not yet earned (its two lobes are curves, since a heart has no corner to stand for them). The theme button's 고대비 state is `contrast`, a ring with its left half filled (2026-11-24), drawn filled as one path whose right half is wound as a hole. An icon only says what words cannot: going back or on (← →), creating (+), leaving the site (external), closing (×). A mark that belongs to a word stands before it (→ 파티 보기, ↗ 디스코드 참여, ✓ 기권, + 글쓰기); marks that belong to a row stay at the row's right edge: a door's chevron, a fold's chevron, the check of a chosen row, a chip's ×, so nothing in a row moves when it is chosen. `Icon.jsx` holds them all; an unknown name draws nothing.

## Bars and navigation

- **Phone top bar:** 56, the ground with a hairline under it. The Wing Y (20 tall) and the wordmark, then at the right the Google account word and the theme button. On event day the amber mark with 진행 중 stands before the theme button and opens the bracket; on any other day nothing stands there (no unlit housing since 2026-11-24). It stands still.
- **The account word** (added 2026-11-06, docs/db/player_accounts.sql): Google's G (20 square) and one word at 15/600, on every width. The account exists to hold one's own record, so the word says that (2026-11-06: 구글 로그인 did not say why it was there): signed out it is the G and 로그인 as words on the bar and opens the records' trainer list on 내 기록 찾기, where Google sign-in is offered in the flow; signed in it is the G and the trainer name as words on the bar, the same shape (내 기록 until one is linked), and opens that trainer's sheet (the owner's draft A, 2026-11-23, twice: in or out, a G and a word read alike; the panel with the name's first letter on an inverted square read 이 이제빈, "너무 못생겼어"). The account's own acts (로그아웃, 기록 연결 해제, 계정 삭제) are draft B of the same day: the account as the decided entry (the G with 구글 계정, the address, the name it holds) beside three rows, 1 to 1.618, each the act, what it means and its mark at the end, 계정 삭제 dim; in 더보기, where the account is already a row, the three rows alone. It shows only where Supabase is configured. The G is Google's own G shape drawn in the ink of the words beside it (`GoogleMark` in SiteHeader.jsx, its four pieces one path): lit on the bar and in an entry, `--on-lit` on a filled key, in both themes (the owner's draft B, 2026-11-23: the four-colour G stood alone in colour on the navy board; Google's sign-in guide asks for the four-colour G, and the owner chose the one ink knowing that); it stands before the words of every Google sign-in, the bar's and the 구글 로그인 buttons on the form and the trainer sheet, and nowhere else.
- **Phone tab bar:** 64, the ground with a hairline on top: 홈, 공지, 대진표, 기록, 더보기. The words are 12/600. The chosen tab is lit and 700 with a 2px line 32 wide centred on its top edge; the rest are muted. On a phone on its side (under 480 tall) the words go and the icons stay.
- **Admin mode:** a 40 strip of the ground under a 2px `--lit` rule, directly above the tab bar on every screen: 관리자 모드 in 12/700, and at the right 운영 (연결 요청 N while link requests wait; gone on the 운영 screen itself) and 로그아웃. On desktop, with no tab bar, it stands on the window's bottom edge.
- **더보기** is a page, not a popover: grouped entries, each group a 12 label over a 2px rule, 20 between groups (기록: 칭호, 명예의 전당; 함께하기: 알림, 게시판, 팀 빌더, 배틀, 계산기; 리그: 소개, 개인정보처리방침, 디스코드 참여), then the theme as a three-way choice (어둡게, 밝게, 기기 설정). The 알림 row carries 새 알림, lit and bold, before the chevron while something came since the alerts page was last seen. Admin login is a row here. On desktop the page uses the 1200 as a page of two kinds: the groups in the 709, the settings and the login in the 439.
- **알림** (`?view=alerts`, redrawn 2026-11-24 for reading, the owner: "알림창도 가독성이 최악이야") is one column on the 1200: the page name; 이 기기 알림 as a row with the switch at its end; 받을 알림, a 12 label over the 2px rule, then a row of 64 for each kind (공지, 대회 일정, 내 경기, 게시판 새 글, 내 글의 댓글, 도전의 탑 순위, 도전의 탑 신기록), its name lit at 15/700 over its group as the grey line and the check at the row's end, two columns from 860; then 받은 알림 at 20 and the alerts of the last seven days by day, each day a 12 label over the 2px rule (오늘, 11월 18일), days 32 apart, each alert a row of 64: its words as the title, its kind as the grey line, its time at the row's end in tabular digits. One that came since the page was last seen is lit and 700 with 새 알림 lit in its grey line; a read one steps its words and time to dim. No count stands over it (the figures 최근 7일 and 새 알림 went: counts set out as if they mattered read as a machine's). While the device is off every check stands empty and a press asks to switch it on; a kind that needs a Google account stands empty on a device without one, its reason one press away (docs/PUSH.md). It is a page of its own, not a part of 공지 (2026-11-19): one of the pages 더보기 holds, so it stands in 더보기 and its menu and, from 1100, in the bar.
- **The theme button** (2026-11-24, the owner's pick of A): it does not flip the theme. Pressed, it opens the 화면 menu under it, the same four choices as 더보기's 화면 (어둡게, 밝게, 고대비, 기기 설정; one list, `src/components/layout/themes.js`, applied by App.jsx's one `chooseTheme`), the current one checked and 700; choosing one turns the board at once (the theme turn) and closes the menu. On a desktop the menu is the popover, a solid `--tint` plane under the button; on a phone the same rows rise as a sheet titled 화면. Enter or Space opens it, the arrows move, Esc closes it and the focus goes back to the button.
- **Desktop (860 and up):** a 64 top bar on the 1200 content: the brand, then the pages as 15 words with a 2px line under the current one (the word's own width), each word taking the bar's height and 12 on each side for the pointer and the focus ring, the words 32 apart; the line is never under 20, so a one-letter word (홈) keeps a line centred on it; the account word, on event day the amber mark with 진행 중, and the theme button at the right end; the 대진표 word carries the amber mark too while an event runs. From 860 the words are the tab bar's five (홈, 공지, 대진표, 기록, 더보기), 더보기 opening a menu of the other pages, 디스코드 참여 and 관리자 로그인; from 1100 every page stands in the bar and 더보기 goes. No tab bar. 관리자 로그인 stands as a door of the footer at every width (and as a row on 더보기), not as an icon in the bar.
- **Back:** a 12px dim link with a chevron, 20 under the bar, naming where it goes (← 공지).
- **A battle on a phone takes the window** (2026-11-09): while its team preview, its play or its end stands, the top bar and the tab bar leave, and they come back with the page it is left for (Battle, The play screen). It is the one screen without them, because there a tab pressed by a slipping thumb left a match, and the bars took a seventh of the screen from the stage.
- **Nothing is tied to the scroll.** The bars do not move; a sideways list is the browser's own scroll. On a phone a sideways row (page tabs, chips) runs on to the screen's edge, so a word cut there says the row goes on; a row of tabs keeps its hairline to the content's edge.

## Sheets, dialogs, toasts

- **A sheet** rises from the bottom over a veil that sends the page under it back (2026-11-24, the owner: a sheet the colour of the page was not seen as one, "팝업이라고 인지를 못함"): in dark a deep navy near black (#010813) at .8, in light the navy at .5, so the sheet, the page's own ground with no edge, reads as a lit page laid over a dimmed one; no outline, shadow, blur or edge of another tone marks it. It is the ground itself, one solid colour (2026-11-23, the owner: "윗변만 색깔이 약간 다르던데 ... 전부 단색으로"), opened by a 2px `--lit` rule on its top edge as a section is (2026-11-24), a 32 by 4 grip, its title at 20 and a × at the top right. Pull down or press the veil to close; the phone's back closes the top sheet and leaves the page where it was (2026-11-16: back left the page from under an open sheet), and a sheet a page opens from its address (a trainer, a Pokémon, a title, a reign, a match) is in the address while it stands, so a reload or a shared link opens it again.
- **A sheet holds what a page holds, as the page does:** entries on hairlines, sections on the 2px rule, a Pokémon on its line; nothing steps up because it is on a sheet.
- **Every sheet is built like the party sheet:** its title and one grey line under it, then its content in one column that only scrolls down (nothing in a sheet scrolls sideways; rows of chips wrap), then its actions along its foot. The actions stand inside the sheet on the content's own edges: the same `--pad` from the sheet's left, right and bottom edges as everything in it (12 on a phone, 20 on a desktop), the main key and the word key at 1.618 to 1, no key wider than the content column (2026-11-24, the owner: keys narrower than the sheet yet flush on its bottom edge, "팝업 화면의 크기와 버튼의 크기가 안 맞는"; measured 0 off on every sheet). On desktop a sheet's single utility key (링크 공유) is as wide as its word, at the sheet's end edge. A sheet that shows a record (a party, a trainer, a Pokémon, a champion) is as wide as the content on desktop; a form, a question or a single sample (one case) keeps 576, so no sheet stands half empty.
- **A dialog** is the ground laid on the veil, one solid colour as a sheet is, its title, a sentence saying why, then what to do. A dialog that refuses (공지를 지울 수 없습니다) lists what blocks it as entries.
- **A form on a sheet says what is missing under its own field** (Controls, Error on a field), every missing field at once; it never opens a dialog over itself to say it (2026-11-10: the board's 글쓰기 and 새 사설 대진표 laid 닉네임을 입력해 주세요. over the sheet, one field at a time, hiding the field it was about).
- **A toast** is one of the two filled things (Emphasis): a `--lit` fill, 52, its words `--on-lit`, above the docked action or the tab bar, so it is found at once over whatever it lies on (on a phone page with a docked action it stands 12 over the dock, never on it: 2026-11-10, it lay on 건너뛰기 for the whole of a four-name draw), with its one action as an underlined word (되돌리기, 다시 시도). An error toast starts with the `!` square.
- **Confirm by undo.** Where an action can be undone (saving a result, moving a seed), it acts at once and offers 되돌리기, rather than asking first. A delete that cannot be undone still asks.

## Motion

**A page is set; it does not fly.** Four verbs, all transform and opacity on a picture already drawn. The battle stage moves by its own rules (Battle) and is the only place outside them. The site is meant to feel finished, not still: what arrives rises the last 12 into its place as it lights, and everything a pointer can press answers it.

| Verb | When | Length | Curve |
|---|---|---|---|
| press | a finger comes down: scale .976 | 100 | ease-out |
| tone | a state changes: a word's light, the hover step, the decided rule, a figure brightening once | 160 | ease-out |
| leave | a sheet or toast goes, a page's old content goes | 260 | ease-in |
| light | things arrive by lighting: entries, then figures and words, then pictures | 420 an entry, about 680 until the last has lit | ease-out |

- **First open:** the ground and the bars are in the HTML's first paint, so there is no loading screen and no white frame. What is in view comes on in reading order, one line 38 apart (the stagger stops growing at 260): the page name first; a section's 2px rule draws in from the start edge, then its head, tabs, chips and keys, then its entries, each rising 12 over 420. Things side by side on one line (a figure and its unit, a row of keys) are one beat. An entry's hairline stands; only its ink rises. Pictures come last. A delay is held inside the keyframes, never by a backwards fill, so nothing is drawn lit before its turn. On a return nothing replays. A returning visitor's board opens on the facts it last read (the last `site_data` kept in the browser) and lights as on first open; when the new read differs, the changed facts switch at once, as a score does, and nothing replays. A first visit, or one whose kept copy is gone, waits for the read as before. The home opens by its own scene (The cover, below).
- **The cover:** the home's first open is its own scene, the site's one entrance (`coverOpen` in `motion.js`), all on the 38 beat: the three rules draw in from the start edge three beats apart, 840 each; the three words rise 12 from the ninth beat, three beats apart; the facts and keys light from the twenty-first beat, three apart; the Wing Y lights last, from the twenty-fifth, over 840. About 1.8 seconds, then nothing moves. A return to the home within the site is an ordinary page change (light): only the words rise, 38 apart.
- **Below the first screen:** everything is already drawn and lit. Nothing waits dark for the scroll to reach it (2026-11-18: sections that appear only as they scroll into view are a tell of a machine-made site, Made by people); the first screen's lighting on open is the site's one entrance.
- **A unit lights with its figure.** 일 beside the countdown is a word of the figure and comes on with it, never before it.
- **A picture that arrives late** (a sprite still loading when its entry lit) comes on by tone when it has loaded, so no picture pops in. Late pictures set down together (a party's six, a board's row) come on together, once the last has loaded or 1200 has passed (2026-11-22: a party lit one Pokémon at a time read as stuttering); a lazy picture below the view comes on by itself. A cell at most 64 across shows the picture's small copy (`<Mon small>`, 192, `public/sprites/pokemon-s/`).
- **Page change:** the moment a page is pressed, the line under the top bar's words slides to it and the page being left dims; if the next page takes longer than 260 (its code, its data), the busy line runs along the top bar's hairline, the window's width, and the main action on the page being left gives up its fill and stands as its 1px outline. The new page then lights as on first open. Going back is the same motion (2026-11-06: a back that only swapped the page read as a cut): the page returned to lights where it was left, from the first line in view. A page within a page (a notice, a post, a bracket, a form, making a bracket) goes in and comes out the same way. The bars never move.
- **The sliding line:** the 2px line under the chosen word of a row of words (the top bar's pages, page tabs, a Segmented choice) is one line that slides to the chosen word over 420. The first placing does not move.
- **The pointer:** a door lifts one tone; a Pokémon in a door steps 4 up off its floor; an arrow leans 4 toward where it goes (back leans back); a link's word brightens. All by transform or colour over 160. Nothing grows.
- **A score changes:** the figure switches to its new value at once and brightens once (tone, `Fig`). Nothing rolls and nothing counts up.
- **A winner is decided:** the winner's line goes lit and bold on its 2px rule and the loser's mutes (tone); the amber mark moves to the next live match. This is the celebration; there is no burst.
- **Sheet:** the veil comes up (leave length, opacity) while the sheet rises by translateY (light length). It closes the same way, faster.
- **Busy:** a short lit line, .382 of its track, runs along a 2px hairline (`--rule`), out at one end and in at the other, 840 a run (`Loader.jsx`, `.y-busy`); its track is 1.3 times the height it stands for. A sending action shows it in place of its word, in the action's own ink (the ground's colour over a `--dim` track on the lit main action; 2026-11-10: lit on lit, every busy main action stood as a blank slab), never a word such as 보내는 중…; a place that is loading shows it at its centre. It moves by transform alone, so it keeps running on the compositor while the page under it is drawn; under reduced motion it stands still in its track.
- **Nothing breathes.** No opacity pulse marks a waiting thing: a slot being drawn shows the names rolling through it, and a line that waits on data says so in its words (an error, the `!` square).
- **Loading** is the page's places at their size with the busy line in them: every entry, rule and table head standing, no figures, no pictures and no marks. Content lights into those places, so nothing shifts. There is no spinner other than the line and no loader wordmark. A long list (the builder's 359) fills the frame after its page stands. A place that stood while it was read keeps its rules and table head when its content comes; only what came into it rises, 38 apart.
- **Sheet on desktop:** the veil comes up while the dialog rises 12 into place over 420.
- **Reduced motion:** everything appears at once; only tone remains.
- **Theme change:** the page turns in one frame and a wash of the old ground, at .382, leaves it over a tone (160), so it reads as a cross-fade that does not dwell in the muddy middle of navy over white; nothing is restyled frame by frame. The sun or moon turns in.
- **A control that swaps what is under it** (page tabs, filter chips, the pager) lights the new content as a page does. A switch's square slides across its track; a fold's chevron turns over 420 and its rows rise in one after another; a Pokémon that joins a team rises into its slot.

## Voice and tone

Words are under the law too. Korean, plain and factual: what happens, then what to do. These rules cover the words the site itself writes, never what people write in it, and never the game's own battle messages: those are quoted as the game prints them (Showdown's Korean text, taken from Pokémon Champions), 반말 and exclamation marks included, and only the site's words around them follow this chapter. The message window says only what the game says (decided 2026-11-07): a line the engine marks `[silent]` (Yawn wearing off before the sleep, Regenerator, the items Trick trades), a note Showdown writes in brackets (the weather going on, Roost) and an ability's "[…의 …]" line (the ability plate shows it) are never printed, and each line is picked and filled the way Showdown's own client does, so no name is ever left blank.

**Register.** Polite formal 합니다체, one voice everywhere.

| Where | Form | Example |
|---|---|---|
| Why a key is off or waits (the one place guidance stays, Composing a screen 22) | ~합니다 (avoid "~할 수 있습니다." padding) | 운영진이 트레이너 이름을 확인하면 도전이 열립니다. |
| Asking someone to act | ~해 주세요 | 제목을 입력해 주세요. |
| Confirming an action | ~할까요? | 이 공지를 삭제할까요? |
| Something finished | ~했습니다 | 저장했습니다. |
| Errors | ~하지 못했습니다, then a request | 글을 올리지 못했습니다. 잠시 뒤 다시 시도해 주세요. |
| Buttons, links, tabs | Noun form | 저장, 대진표 보기 |
| Status labels | Short noun phrase | 진행 중, 종료, 대기 |
| Field hints | 예: and a real value | 예: 37회 파이컵 |

**Labels.** One form: a noun. Sino-Korean verbs lose 하기 (저장, 신청, 등록, 수정); native verbs keep 기 (보기, 만들기, 올리기, 내려받기). Object first (대진표 만들기). One action has one name on every screen. No `+` before a label in text, no 하세요 on a button.

**Particles.** A name takes the particle its last sound asks for (가디안은, 리자몽을, 한카리아스가; `src/services/josa.js`), never both in brackets (은(는), 을(를)): a bracketed pair reads as written by a machine (2026-11-10: the builder's rule errors and the record apply's note).

**Punctuation.** No exclamation marks. A sentence ends with a period wherever it stands; a label takes none. Ellipsis is `…`, only on visible progress text and a field prompt. Quotes are straight (`"`, `'`). **No middle dot**: a list takes commas. No em dash in a sentence; an empty stat cell uses `-`. Arrows only beside a stat (S↑ C↓; in a battle a stage as the games show it, 공격 ▲2) and in explicit sequential flows — never appended to generic links or buttons.

**Numbers, dates, time.** Dates through `formatDate` (11월 7일 (토)); in a tight row digits and dots (10.28) with the weekday dim beside them; time 오후 3:05 in reading text and 13:00 as a clock figure. Number and unit with no space (32명, 6대).

**English.** Names only. YPL, Yonsei Pokémon League, Pokémon with its accent. 디스코드 in running Korean. No all-caps labels. No emoji.

**Errors.** What did not happen, then what to do. Never a bare noun (저장 실패), never an error code or a technical word for a visitor.

**Page titles.** What one looks at, an en dash, the brand: `칭호 – YPL`, `38회 파이컵 공지 – YPL`; the home is `YPL, 포켓몬센터 연세점 배틀 리그` (Layout and pages, The tab's title); a hidden battle tab whose choice is awaited reads `선택할 차례 – …`.

**Official names.** A thing is called by its official name: 포켓몬 챔피언스, never 포챔스 or another short form; 포켓몬센터 연세점 (never 포켓몬 센터 연세점); YPL and Yonsei Pokémon League as written. A share preview and a tab title say the name and nothing else.

**No filler.** A line earns its place by saying something the screen does not already show. What reads as written by a machine goes: a sentence that repeats its label or its heading, reassurance (걱정하지 마세요, 간편하게, 손쉽게), a summary of what was just seen, a list of benefits, a line that addresses the reader's feelings. When unsure, the shorter sentence that states the fact wins.

**Don't.** Claims with no fact behind them, pushing, invitations to a feeling, and 당신.

**Other languages (2026-12-01).** The site reads in 한국어, English and 日本語 (`src/i18n/`). The language has its own key in the top bar, a globe beside the theme button, opening a menu of the three each named in its own words, and the same choice stands in 더보기's 설정 under the theme (2026-12-01, the owner: "다크 모드 라이트 모드 선택에 해놓으니까 직관적이지 않아. 따로 빼는 게 나을 것 같아"); the battle's menu shows the same choice. Korean is the source: every word the site writes is `t("한국어 원문 {0}", [값])`, and `src/i18n/en.json` and `ja.json` hold the same line keyed by that Korean. What people and operators wrote (notices, posts, event and player names, bracket labels) and the admin stay as written. The rules above hold in every language, each in its own form:

| | English | 日本語 |
|---|---|---|
| Register | Plain, short, sentence case; no "Please" | です・ます for sentences, plain nouns for labels |
| Errors | Couldn't save. Try again in a moment. | 保存できませんでした。しばらくしてからもう一度お試しください。 |
| Lists | Commas | 、 (never ・ as a separator) |
| Spacing | As written | None between phrases; the games' spacing only in the battle's own questions (`{0}は どうする？`) |
| Never | Exclamation marks, em dashes, middle dots | ！ outside the battle's own lines, em dashes |

Game words are each language's own games' words (Showdown's English and Japanese text, PokeAPI's names); 파이컵 is PY-CUP in both, 도전의 탑 is Challenge Tower / チャレンジタワー. A page name must stand on one line at 390: the shortest natural word wins (Builder / ビルダー, トーナメント). The same Korean meaning two things takes a context key, `"확인||review step"`, which Korean reads only up to `||`.
