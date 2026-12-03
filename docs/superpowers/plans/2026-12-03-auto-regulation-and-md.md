# 레귤레이션 M-D 반영 및 무인 자동 전환 구현 계획

> **For agentic workers:** Native execution in this session. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 레귤레이션 M-D(신규 포켓몬 24종, 신규 도구, 이상적 샘플, 도전의 탑 편입, 배북 짝수 체력, 로비 경기장 배율 고정)를 수동 반영하고, M-E 이후 새 레귤레이션을 매일 자동 감지해 테스트 통과 시 자동 머지·배포하는 단일 매니페스트 기반 파이프라인을 구축한다.

**Architecture:** `src/data/regulations.json`을 레귤레이션 메타데이터, 포켓몬 풀 델타, Showdown 포맷 ID의 단일 출처로 삼는다. 팀 빌더, 배틀 엔진, 도전의 탑, 배틀 화면, 스크립트와 테스트가 이 매니페스트에서 현재 레귤레이션을 읽으며, `.github/workflows/regulation-watch.yml`이 Showdown과 npm을 확인해 무인 전환한다.

**Tech Stack:** React 18, Vite 5, Node 24 (`node:test`), `@pkmn/sim@0.11.0`, `@pkmn/mods@0.11.0`, `@smogon/calc`, GitHub Actions.

**Spec:** [2026-12-03-auto-regulation-and-md-design.md](../specs/2026-12-03-auto-regulation-and-md-design.md)

## Global Constraints
- Showdown과 `@pkmn/sim` 둘 다 새 레귤레이션을 지원할 때만 자동 전환한다.
- `npm test`, `npm run build`, `npm run build:battle` 전부 통과해야 자동 머지한다.
- `DESIGN.md`와 `tests/designLaw.test.mjs`, `tests/i18nCatalog.test.mjs`를 모두 준수한다.
- 배북(Belly Drum) 보유 세트의 Champions 레벨 50 HP는 항상 짝수여야 한다.
- 도전의 탑 6개 티어(`tower-tiers.json`)는 항상 균등한 크기를 유지한다.

## Review Focus
- M-D 신규 포켓몬 중 폼이 여러 개인 종(싸리용 3폼, 개굴닌자 유대 등)과 메가진화(메가히드런, 메가라티아스, 메가라티오스, 메가싸리용)가 정식 종 ID 감사(`teamBuilderCanonicalIdentityAudit.test.mjs`)를 통과하는지.
- 배북 짝수 HP 검증이 `m-d`뿐 아니라 `m-c`, `m-b` 기존 샘플과 `fill-missing-samples.mjs` 생성 결과에도 적용되는지.
- `tower-tiers.json` 6개 티어가 신규 24종 편입 후에도 `tests/streak.test.mjs` 균형 검사를 통과하는지.
- 데스크톱 로비에서 M-D / M-C / M-B 및 컴퓨터 / 친구 전환 시 `.bs-stage`의 너비와 높이가 픽셀 단위로 고정되는지.
- `detect-regulation.mjs`가 Showdown에만 새 레귤레이션이 있고 `@pkmn/sim`에는 아직 없을 때 실패하지 않고 대기(`ready=false`)로 종료하는지.

---

### Task 1: `@pkmn/sim`과 `@pkmn/mods` 0.11.0 업그레이드
- [ ] `package.json`의 `@pkmn/mods`, `@pkmn/sim`을 `0.11.0`으로 올리고 `npm install` 실행
- [ ] `0.11.0`의 `@pkmn/mods/champions`에 `gen9championsbssregmd`, `gen9championsvgc2026regmd`와 M-D 신규 포켓몬/도구가 포함되어 있는지 확인

### Task 2: `src/data/regulations.json` 매니페스트 분리 및 M-D 풀 등록
- [ ] Showdown `champions` 모드와 M-C `banlist`에서 M-D 신규 포켓몬 전체 목록(폼 포함) 검증
- [ ] `src/data/regulations.json` 생성 (`m-d`, `m-c`, `m-b`, `m-a`) 및 `defaultId: "m-d"` 설정
- [ ] `src/data/teamBuilderRegulations.js`, `supabase/functions/battle/engine.mjs`, `src/services/streak.js`, `src/pages/BattlePage.jsx`, `src/services/battleDamage.js`가 매니페스트를 읽도록 수정
- [ ] 관련 테스트(`teamBuilderRegulationMC.test.mjs`, `battleEngine.test.mjs`, `streak.test.mjs` 등) 갱신 및 통과 확인

### Task 3: 기초 데이터 및 미디어 자산 갱신
- [ ] `npm run data:champions` 및 `npm run data:battle-info` 실행
- [ ] 신규 포켓몬 스프라이트/울음소리 확인 및 필요 시 `scripts/build-sprites.py`, `scripts/build-cries.py`, `build-sprite-ink.cjs`, `build-cry-levels.py` 실행

### Task 4: 배북 짝수 HP 교정, M-D 이상적 샘플 제작 및 도전의 탑 편입
- [ ] `scripts/check-sets.mjs`에 배북(Belly Drum) 레벨 50 홀수 HP 차단 규칙 추가
- [ ] `scripts/tune-sets.mjs`, `scripts/fill-missing-samples.mjs`에 배북 짝수 HP 보장 및 신규 포켓몬 자동 세트 품질 보강
- [ ] 기존 `random-sets.json`의 배북 홀수 HP 세트(마릴리) 교정
- [ ] `random-sets.json`에 `m-d` 섹션 생성(기존 M-C 튜닝 세트 승계 + M-D 신규 24종 및 메가진화 싱글/더블 이상적 실전 세트 작성, `validateTeam` + `check-sets.mjs` 전수 통과)
- [ ] `scripts/build-ranker-teams.mjs` 및 `tower-tiers.json` / `species-power.json` 갱신(M-D 신규 포켓몬 포함, 6개 티어 균등화 보장)

### Task 5: 배틀 탭 로비 경기장 배율 고정
- [ ] `src/styles/battle.css`의 데스크톱 `.bt-lobby-arena` / `.bs-stage` 신축 규칙을 고정 종횡비로 수정
- [ ] `tests/designLaw.test.mjs` 통과 확인

### Task 6: 향후 새 레귤레이션 무인 자동 전환 시스템 구현
- [ ] `scripts/detect-regulation.mjs` 작성(Showdown + npm `@pkmn/sim` 이중 확인) + 단위 테스트(`tests/regulationAutoDetect.test.mjs`)
- [ ] `scripts/auto-rollover-regulation.mjs` 작성(엔진 업그레이드, `regulations.json` 갱신, 데이터/미디어/샘플/티어/번들 일괄 실행)
- [ ] `.github/workflows/regulation-watch.yml` 작성(매일 09:00 KST, 테스트+빌드 통과 시 PR 생성 후 자동 머지, 실패 시 alert)
- [ ] 기존 주간 워크플로 및 `scripts/rollover-regulation.mjs`, `scripts/check-sets.mjs`, `scripts/build-ranker-teams.mjs`가 `DEFAULT_REGULATION_ID`를 동적으로 읽도록 정리

### Task 7: 전체 검증
- [ ] `npm run build:battle` 실행 및 번들 로드 확인
- [ ] `npm test` 전체 통과 확인
- [ ] `npm run build` 경고/오류 0 확인
- [ ] 개발 서버에서 배틀 탭 로비 규정 전환 시 경기장 크기/배율 동일 여부 확인
