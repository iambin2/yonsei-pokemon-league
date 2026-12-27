---
name: ui-change
description: Pre- and post-flight for any visual or presentation change in the YPL site — styling, layout, copy, motion, page or component edits. Enforces the repo's binding rule that a visual change must never alter data behavior. Use when editing anything under src/styles, src/pages, src/components, src/admin, or any JSX that affects what the site looks like. Triggers "redesign", "레이아웃", "스타일", "디자인 수정", "UI 바꿔", "motion", "애니메이션", "폰트", "간격".
---

# YPL visual change procedure

`PRODUCT.md` principle 4 is the hard rule: **operators must never lose a working function to a visual change.** This repo has regression tests named after times that rule was broken (`recordsPresentationRegression`, `championsUxRegression`, `teamBuilderCanonicalIdentityAudit`). Follow the procedure.

## Before editing

1. Read `DESIGN.md` (core tokens, hierarchy, rules) and only the relevant sub-doc under `docs/design/` (`COMPOSING.md`, `COMPONENTS_AND_VOICE.md`, `PAGES.md`, or `BATTLE.md`). They form the YPL League Almanac law, with every value and the reason for it.
2. Build from the shared parts in `src/components/index.js` (`Board.jsx`, `Field.jsx`, `TypeMark`/`TypeMarks`, `SwitchRow`, `SpecRow`, `TeamSheet`, `sheetGeometry`, and shared hooks `src/components/common/use*.js`) and `src/styles/board.css`, and take every value from `src/styles/tokens.css` (including `--w-col-sm` and `--w-dd`). Both themes live there under `<html data-theme>`; a hardcoded color breaks one theme silently. If a new value or pattern seems needed, propose a change to `DESIGN.md` first.
3. Confirm the change is presentation-only. If it touches anything in `src/services/`, it is a data change — stop and read `docs/ARCHITECTURE.md` first.

## Standing constraints

These come from the site owner and override generic design instincts:

- One hue, navy `#081C3D` (the dark page is `#050D1F`, its sheets the navy); emphasis is size, weight and the rule (lit, dim, muted, and bold over the 2px rule for the decided thing). Amber is the one 8px mark, for live things, and never text. No status hue; champions' `--gold` is reserved solely for the hall of fame rail, banner cap, and generation figure.
- No radius, border, outline, shadow, gradient, glow or blur. Entries close by a 1px `--rule` hairline, and sections open with a 2px `--lit` rule.
- Big numbers are thin Albert Sans figures (`Fig`, `src/components/common/Fig.jsx`), never under 32; everything read in a line is type.
- A Pokémon stands in a panel on its floor, placed by its ink; it never floats or gets a box. `.stand > .mon` in `board.css` centers horizontally by default — never repeat `left: 0; right: 0; margin-inline: auto;` on `.mon` rules, and never duplicate inherited `tabular-nums`, global `:focus-visible`, dead tokens, or battle/tower/WT shared CSS rules.
- Things switch on, they do not fly: transform and opacity only, on the four verbs and their lengths in DESIGN.md "Motion". Only `HomePage`'s `coverOpen` stages an entrance; ordinary page switches fade in place without 12px wave lifts. Respect `prefers-reduced-motion`.
- No AI slop chrome (DESIGN.md "Made by people"): no default `→` arrows on buttons or home keys, no decorative `01/02/03` numbering on non-sequences, at most 1–2 primary hero `<Counter>` figures per sheet/section (supporting counts go in `<Row>`), no scattered hex literals even in `battle.css` (define `--bt-*` tokens in `:root`).
- Korean copy in active 합니다체: no `"~할 수 있습니다."` padding, no AI sales/inflation words (주목할, 혁신적, 획기적, 탁월한, 심층적, 포괄적, 패러다임), no exclamation marks, no em dashes, no middle-dot (·) separators, straight quotes, and consistent `"포켓몬 센터 연세점"`.
- One visual language for public pages, admin editors and the bracket runtime. Phone-first: check the venue phone before the desktop.

## After editing

```bash
node scripts/class-coverage.mjs   # className tokens with no CSS rule
npm test                          # service tests and the design law
```

`class-coverage.mjs` also lists dynamic and composed class names. What matters is whether **your** change added new ones: a new unstyled class means a rule that never landed. A rule whose class nothing renders any more is deleted, not kept.

`npm test` must stay green. `tests/designLaw.test.mjs` fails on a value outside the law: fix the value, never widen its `EXCEPT` to silence it. A failure in a service test after a styling-only edit means the edit was not styling-only.

Then verify in the browser rather than asking the user to check: `npm run dev`, load the page, and confirm both themes at 390 and 1440. Measure distances on rendered ink (DESIGN.md "The eye"), not in the CSS.
