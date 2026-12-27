# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: members of 포켓몬 센터 연세점 (연세대학교 포켓몬스터 동아리) — trainers who play in YPL. They open the site mostly on a phone, both on ordinary days and on tournament day at the venue, to read notices, apply, submit an official party, follow the live bracket, and look up records, rankings, titles, and the hall of fame.

Secondary: the operating committee (운영위원) using the same site in admin mode to run events end to end; newcomers who arrive from Discord to see what the league is.

## Product Purpose

YPL is the league's single source of truth: notices → application → official party submission → bracket → results → records, rankings, titles, and hall of fame, all connected in one event lifecycle. Success is that a member can find "what's next for me" and "what happened" in seconds on a phone, and that operators can run a whole tournament from the UI.

## Positioning

Not a generic club homepage: every record on the site is derived from real, operated brackets and frozen official submissions. The history (2023.05 파이컵 → 2025.06 YPL 체제 → Champions series) is the league's own.

## Operating Context

- Monthly 파이컵 (Master / Rookie league), event 파이컵 라이트 (no ranking points, its own prizes), and the semester-closing 챔피언스 시리즈 (Qualifier + Final).
- Seasons roll over every March 1 / September 1 (current: YPL Season 3 from 2026-09-01).
- Community lives on Discord; the site links there.
- Team Builder follows the current Pokémon Champions regulation and saves drafts in the browser; signed in with Google, saved teams and battle history follow the account (docs/db/account_teams.sql), and the browser stays the fallback.

## Capabilities and Constraints

- Views: 홈, 소개, 공지, 게시판 (자유, 샘플, 파티), 기록 (트레이너, 대회, 포켓몬, 랭킹), 대진표 (공식, 사설), 배틀 (배틀 열기, 도전의 탑, 방 목록, 관전), 알림, 칭호, 명예의 전당, 팀 빌더, 계산기, 더보기. URL routing via `?view=`.
- Anonymous board posts and comments by nickname; notice search; application and party submission from notices; notice alerts by Web Push.
- Admin mode behind the shared Supabase Auth login, with editors, bracket making and result entry, record apply and revert. The database is the integrity boundary.
- React 18 + Vite, deployed to GitHub Pages; data from Supabase normalized schema. Frontend redesign must not change data behavior.
- Light and dark themes with a user toggle (어둡게, 밝게, 기기 설정) are a required feature. Dark is the first visit; a chosen theme is kept and set before the first paint.

## Brand Commitments

- Name: YPL, Yonsei Pokémon League, 포켓몬 센터 연세점. The marks in `public/brand/` (the Wing Y and the solid wordmark, the owner's picks) are used as drawn.
- An official league site, not a fan page: restrained, spacious, confident, precise. It has one hue, navy, and its own history as its material.
- This site is the league's first and official source of notices and records; Discord is where battles are played and streamed. Copy must not call Discord the first place for news.
- Unofficial fan site: Pokémon trademarks belong to Nintendo, Creatures and GAME FREAK; the footer disclaimer stays.
- How it looks, moves and speaks is `DESIGN.md`.

## Evidence on Hand

Real content only: notices, board posts, tournament results, rankings, titles, hall of fame parties, Pokémon sprites/artwork already bundled for the team builder and HOF. No testimonials, sponsors, or member counts beyond what the data computes.

## Product Principles

1. The phone at the venue is the primary screen; every flow must be one-handed and fast.
2. Records are facts — present them with the clarity of an official league archive, never decoration over data.
3. One system everywhere: public pages, admin editors, and bracket runtime speak the same visual language.
4. Operators must never lose a working function to a visual change.

## Accessibility & Inclusion

Korean-first UI. Readable type on small screens, visible focus, sufficient contrast in both themes, reduced-motion respected.
