---
name: ui-change
description: Before and after any visual or presentation change in the YPL site (styling, layout, copy, motion, page or component edits). Triggers "redesign", "레이아웃", "스타일", "디자인 수정", "UI 바꿔", "motion", "애니메이션", "폰트", "간격".
---

# YPL visual change

1. Read `DESIGN.md`. It gives the intent; the form is yours to imagine.
2. See the screen as it is now, on a phone and a desktop, and say what it is for before changing it.
3. Change the shared part or the token when the change is about a kind of thing, so the whole family follows. Reuse what `src/components/index.js` already has.
4. Leave data alone: a change that reaches `src/services/` is a data change and starts at `docs/ARCHITECTURE.md`. Operators never lose a working function to a visual change.
5. Use the result yourself in dark and light, at 390 and 1440, with recorded frames for anything that moves, and judge it by DESIGN.md "How to judge".
6. Run `node scripts/class-coverage.mjs` (no new class without a rule, no rule nothing uses) and `npm test`.
