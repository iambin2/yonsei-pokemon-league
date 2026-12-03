# 레귤레이션 M-D 수동 반영 및 향후 레귤레이션 무인 자동 전환 설계

작성일: 2026-12-03

## 1. 목적과 배경

포켓몬 챔피언스의 레귤레이션이 M-C(2026.09.09 – 2026.12.02)에서 M-D로 전환되었지만, 현재 사이트의 자동 갱신 워크플로는 기존 레귤레이션의 데이터(도감, 기술, 도구, 한국어 설명, 랭커 팀, 미디어)만 주 1회 PR로 올릴 뿐 새 레귤레이션 전환 자체를 감지하거나 반영하지 못한다.

이번 작업은 두 가지 목표를 함께 달성한다.
1. **레귤레이션 M-D를 즉시 수동 반영**한다(팀 빌더, 배틀 엔진, 도전의 탑, 신규 포켓몬 24종의 이상적 샘플 세트, 배북 짝수 체력 교정, 로비 경기장 배율 고정 포함).
2. **M-E 이후부터는 새 레귤레이션 전환을 자동 감지하고 테스트 통과 시 자동 머지·배포까지 끝내는 무인 파이프라인**을 구축한다.

## 2. 목표, 비목표, 금지 사항

### 목표
- 레귤레이션 M-D의 모든 신규 포켓몬과 신규 도구(메가스톤 포함)를 팀 빌더, 계산기, 기록, 배틀 엔진(`@pkmn/sim` 0.11.0), 도전의 탑에 반영한다.
- 기존 샘플 알고리즘(`tune-sets`, `curate-sets`, `check-sets`)을 참고해 M-D 신규 포켓몬의 실전급 샘플 세트를 구성하고 도전의 탑 풀과 티어에 편입한다.
- 배북(Belly Drum)을 가진 샘플 중 레벨 50 체력이 홀수인 세트를 모두 짝수로 교정하고, 앞으로도 `check-sets.mjs`와 샘플 생성기에서 이를 강제한다.
- 배틀 탭 로비에서 규정이나 상대를 바꿀 때 우측 패널 높이에 따라 경기장 배율이 변하는 문제를 해결해, 어떤 룰을 선택하든 동일한 크기와 배율의 경기장을 보여준다.
- M-E 이후 새 레귤레이션이 Showdown과 `@pkmn/sim`에 모두 반영되면 별도 소스 코드 편집 없이 매일 자동 감지 → 데이터/엔진/샘플/미디어/도전의 탑 갱신 → 전체 테스트 및 빌드 통과 → 자동 머지 및 배포까지 완료되도록 만든다.

### 비목표
- 공식 포켓몬 웹사이트의 보도자료 크롤링(HTML 구조 변경에 취약하므로 Showdown과 npm을 단일 출처로 삼는다).
- 이미 완료된 과거 대회의 DB 레코드나 과거 레귤레이션(`m-a`, `m-b`, `m-c`) 포켓몬 풀 변경.

### 금지 사항 (안티 목표)
- Showdown에만 새 레귤레이션이 올라오고 `@pkmn/sim` npm 패키지가 아직 지원하지 않는 상태에서 반쪽짜리 전환을 실행하지 않는다.
- `npm test`, `npm run build`, `npm run build:battle` 중 하나라도 실패한 상태로 자동 머지하지 않는다.
- UI 시각 변경 시 데이터 동작이나 기존 테스트 계약을 깨뜨리지 않는다(`DESIGN.md`, `tests/designLaw.test.mjs` 준수).

## 3. 제약 사항

- **기간 문자열**: Showdown에는 레귤레이션의 공식 종료일이 없다. 자동 전환 시 기간은 `"YYYY.MM.DD – 진행 중"`으로 기록하고, 이전 레귤레이션의 `"진행 중"`은 새 레귤레이션 전환일 전날 또는 당일로 닫는다.
- **배틀 엔진 번들**: `supabase/functions/battle/engine.mjs`는 `npm run build:battle`로 번들링되며, `main` 푸시 시 `.github/workflows/functions.yml`과 `.github/workflows/deploy.yml`이 각각 Edge Function과 GitHub Pages를 배포한다.
- **도전의 탑 티어 균형**: `tests/streak.test.mjs`는 `tower-tiers.json`의 6개 티어 크기가 균등할 것을 요구한다(11월 30일 `refresh-battle-samples.yml` 실패 원인도 이 테스트 위반이었다). 티어 재계산 시 6개 티어가 항상 균등 분할되도록 보장해야 한다.
- **Smogon 래더 통계 시차**: 새 레귤레이션 출시 직후에는 Smogon 월간 chaos 통계가 아직 없다(예: M-D는 2026-12 말에 최초 집계). 통계가 없을 때도 실전급 샘플을 만들 수 있어야 하며, 이후 통계가 나오면 래더 기반 튜닝으로 자연스럽게 승격되어야 한다.

## 4. 검토한 접근 방식과 선택

### 접근 1 (채택): 단일 매니페스트(`src/data/regulations.json`) + 통합 자동 전환 워크플로
- 흩어져 있는 레귤레이션 정의와 `m-c` 하드코딩을 `src/data/regulations.json` 하나로 모으고, 팀 빌더(`teamBuilderRegulations.js`), 배틀 엔진(`engine.mjs`), 도전의 탑(`streak.js`), UI(`BattlePage.jsx`), 스크립트와 테스트가 모두 이 매니페스트에서 현재 레귤레이션을 읽도록 일반화한다.
- 통합 워크플로(`.github/workflows/regulation-watch.yml`)가 매일 1회 Showdown + npm을 확인해 새 레귤레이션이 준비되면 데이터, 엔진, 샘플, 미디어, 티어를 한 트랜잭션으로 갱신하고, 검증 통과 시 자동 머지한다.
- **선택 이유**: 소스 코드를 정규식으로 편집하지 않고 JSON 데이터만 갱신하므로 무인 자동 머지가 안전하며, 팀 빌더·엔진·샘플·미디어가 어긋나는 반쪽 배포를 원천 차단한다.

### 접근 2 (기각): 기존 주간 워크플로 3개 유지 + JS 소스 자동 수정
- 기존 파일 구조를 유지한 채 스크립트가 JS 파일을 직접 수정하고 워크플로 3개가 각각 PR을 자동 머지하는 방식.
- **기각 이유**: JS 소스 자동 편집은 충돌과 파싱 오류 위험이 높고, 워크플로가 분리되어 있어 팀 빌더와 배틀 엔진·스프라이트가 서로 다른 레귤레이션 상태로 배포될 수 있다.

## 5. 상세 설계

### 5.1 단일 레귤레이션 매니페스트 (`src/data/regulations.json`)
- 모든 레귤레이션 메타데이터와 델타 포켓몬 풀을 `src/data/regulations.json`에 저장한다.
  - `defaultId`: 현재 현행 레귤레이션 ID(예: `"m-d"`)
  - `regulations`: 최신순 배열 또는 맵 (`id`, `name`, `shortName`, `status`, `period`, `mod`, `formats: { singles, doubles }`, `seasons: [start, end]`, `addedPokemon` 또는 전체 풀)
- `src/data/teamBuilderRegulations.js`는 `regulations.json`을 읽어 기존 export(`DEFAULT_REGULATION_ID`, `REGULATIONS`, `resolveRegulationId`)와 동일한 인터페이스를 유지한다.
- `supabase/functions/battle/engine.mjs`는 `regulations.json`의 `formats`를 읽어 `FORMAT_IDS`와 `DEX`를 동적으로 구성한다(`@pkmn/mods/champions`는 최신 `champions` 모드 포맷을, 과거 전용 모드가 필요한 `m-b`만 `championsregmb`를 매핑).
- `src/services/streak.js`의 `STREAK_REGULATION`, `STREAK_FORMAT_ID`도 `regulations.json`의 `defaultId`와 해당 `singles` 포맷에서 파생한다.
- `src/pages/BattlePage.jsx`의 `REGULATIONS` 맵도 `teamBuilderRegulations.js`에서 가져와 하드코딩을 없앤다.

### 5.2 레귤레이션 M-D 수동 반영
1. **엔진 업그레이드**: `package.json`의 `@pkmn/sim`과 `@pkmn/mods`를 `0.11.0`으로 올리고 `engine.mjs`의 `ENGINE` 문자열을 갱신한다.
2. **포켓몬 풀 등록**: Showdown의 M-C `banlist` 및 `champions` 모드 정식 데이터를 교차 확인해 M-D 신규 포켓몬 24종(지역 폼/전용 폼 포함)을 `regulations.json`에 등록하고 `defaultId`를 `"m-d"`로 전환한다.
3. **기초 데이터 및 미디어 갱신**:
   - `npm run data:champions`, `npm run data:battle-info` 실행
   - `scripts/build-sprites.py`, `scripts/build-cries.py` 실행 후 신규 자산이 있으면 `build-sprite-ink.cjs`, `build-cry-levels.py` 실행
4. **M-D 신규 포켓몬 이상적 샘플 세트 제작 및 도전의 탑 편입**:
   - 기존 M-C 튜닝 세트(`random-sets.json`)를 M-D 베이스로 복사하고, M-D 신규 포켓몬 24종(메가히드런, 메가라티아스, 메가라티오스, 메가싸리용 등 메가진화 형태 포함)에 대해 싱글/더블 실전급 샘플을 작성한다.
   - 샘플 구성 원칙은 기존 `tune-sets.mjs` + `curate-sets.mjs` + `check-sets.mjs` 알고리즘을 따른다:
     - 한 세트에 하나의 완성된 빌드와 하나의 도구
     - M-D에서 새로 해금된 핵심 도구(돌격조끼, 구애머리띠, 구애안경, 화염구슬, 맹독구슬, 약점보험, 흉내허브, 각 메가스톤 등)를 역할에 맞게 반영
     - 데미지 계산기(`@smogon/calc`, Champions 스탯 포인트 66 / 단일 최대 32 규칙) 기준으로 효율적인 노력치(스탯 포인트) 배분
     - 모든 세트가 `validateTeam(formatId("m-d", kind))`와 `check-sets.mjs`를 통과
   - 도전의 탑 티어(`src/data/tower-tiers.json`)와 `species-power.json`을 M-D 전체 풀 기준으로 재계산해 신규 포켓몬이 6개 티어에 균등하게 편입되도록 한다(기존 11월 30일 실패 원인인 티어 불균형 문제도 함께 해결).

### 5.3 배북(Belly Drum) 짝수 체력 교정 및 상식 검사 강화
- Champions 레벨 50 HP 공식: `Math.floor((2 * baseHP + 31) / 2) + 60 + evHP`
- `scripts/check-sets.mjs`의 `faults()`에 규칙 추가:
  - 세트 기술에 `Belly Drum`(배북)이 포함되어 있고 계산된 레벨 50 최대 HP가 홀수이면 결함(`"배북 형태인데 레벨 50 체력이 홀수"`)으로 차단한다.
- 기존 `random-sets.json`의 배북 홀수 HP 세트(마릴리 `m-c` 싱글/더블 및 `m-b` 세트 등)를 스탯 포인트 합 66을 유지하면서 HP가 짝수가 되도록 보정한다(예: `hp` 1포인트 조정 후 잉여 1포인트를 `def`/`spd`/`spe`에 배치).
- `scripts/tune-sets.mjs`와 `scripts/fill-missing-samples.mjs`에서도 `Belly Drum`이 포함된 세트를 생성/튜닝할 때 레벨 50 HP가 반드시 짝수가 되도록 제약을 추가한다.

### 5.4 배틀 탭 로비 경기장 배율 고정
- **원인**: `src/styles/battle.css` 데스크톱(`min-width: 860px`) 레이아웃에서 `.bt-lobby-main > .bt-lobby-arena { flex: 1 0 auto; }`와 `.bt-lobby-arena > .bs-stage { align-self: stretch; }` 때문에 좌측 경기장 높이가 우측 설정 패널(`.bt-lobby-set`) 높이에 끌려 늘어나고, `arena.js`의 `P3()`가 높이 `H`에 비례해 코트를 그리므로 규정이나 상대를 바꿀 때마다 경기장 배율이 달라진다.
- **수정**: 데스크톱 로비에서 `.bt-lobby-arena`가 우측 패널 높이에 맞춰 무제한 늘어나지 않도록 `.bt-lobby-arena > .bs-stage`에 고정 종횡비(`aspect-ratio`, 배틀 본 경기장과 동일한 비율)를 유지하고 `flex: 0 0 auto`로 둔다. 모바일(390px)과 데스크톱(1440px), 다크/라이트 테마에서 규정 전환(M-D / M-C / M-B) 및 상대 전환(컴퓨터 / 친구) 시 경기장 크기와 배율이 픽셀 단위로 동일함을 확인한다.

### 5.5 향후 새 레귤레이션 무인 자동 전환 시스템
1. **감지 스크립트 (`scripts/detect-regulation.mjs`)**:
   - Showdown `config/formats.ts`에서 `[Gen 9 Champions] BSS Reg M-*` 및 `VGC 2026 Reg M-*` 포맷 목록을 파싱해 최신 레귤레이션 ID(예: `m-e`)를 추출한다.
   - `src/data/regulations.json`의 `defaultId`와 같으면 종료(`changed=false`).
   - 새 레귤레이션이 발견되면 npm 레지스트리에서 `@pkmn/sim`과 `@pkmn/mods` 최신 버전을 확인하고, 해당 버전에 새 포맷(`gen9championsbssregme` 등)이 실제로 존재하는지 검증한다. 아직 `@pkmn/sim`이 업데이트되지 않았으면 에러를 내지 않고 다음 날 재시도한다.
2. **자동 전환 스크립트 (`scripts/auto-rollover-regulation.mjs`)**:
   - `package.json`의 `@pkmn/sim`, `@pkmn/mods` 업그레이드 및 `npm install`
   - Showdown의 `formats-data.ts`와 직전 레귤레이션 `banlist`를 비교해 신규 해금 포켓몬 목록을 자동 추출하고 `src/data/regulations.json`에 새 레귤레이션 등록(`status: "current"`, `period: "YYYY.MM.DD – 진행 중"`, 이전 레귤레이션 `status: "past"` 전환)
   - `data:champions`, `data:battle-info` 실행
   - PokeOS 스프라이트/울음소리 증분 수집 + 변경 시 `build-sprite-ink.cjs`, `build-cry-levels.py` 실행
   - `random-sets.json`: 이전 레귤레이션 세트를 새 레귤레이션으로 승계한 뒤, 신규 포켓몬에 대해 개선된 자동 샘플 생성기(`fill-missing-samples.mjs`: 메가스톤/핵심 특성·도구 시너지 + 스탯 포인트 66 배분 + 배북 짝수 HP + `check-sets.mjs` 통과)로 싱글/더블 세트 생성
   - `tower-tiers.json` 및 `ranker-teams.json` 재계산(6개 티어 균등 분할 보장)
   - `npm run build:battle`, `npm test`, `npm run build` 실행
3. **통합 GitHub Actions 워크플로 (`.github/workflows/regulation-watch.yml`)**:
   - 매일 09:00 KST (`cron: "0 0 * * *"`) 및 `workflow_dispatch`로 실행.
   - 변경이 감지되고 모든 테스트와 빌드가 통과하면:
     - `data/regulation-<id>` 브랜치로 커밋(커밋 메시지 4섹션 규칙 준수) 및 PR 생성
     - `gh pr merge --squash --auto` (또는 즉시 머지)로 `main`에 반영 → `deploy.yml`과 `functions.yml`이 사이트와 배틀 Edge Function을 자동 배포
   - 실패 시 기존 `./.github/actions/alert`를 통해 GitHub Issue와 Discord로 알림.
   - 기존 주간 워크플로(`refresh-champions-data.yml`, `refresh-battle-samples.yml`, `refresh-media-assets.yml`)도 `regulations.json`의 `defaultId`를 동적으로 읽도록 맞춰 충돌을 없앤다.

## 6. 구현자에게 남기는 결정 사항
- `fill-missing-samples.mjs`의 자동 샘플 휴리스틱 세부 가중치(메가스톤 우선순위, 스탯 포인트 66 최적화 디테일)는 `check-sets.mjs`와 `validateTeam`을 모두 통과하는 선에서 가장 실전적인 세트가 나오도록 조정한다.
- `tower-tiers.json`의 6티어 균등화 로직은 `scripts/build-ranker-teams.mjs`와 `scripts/rate-species.mjs` 양쪽 중 어느 경로로 돌리든 `tests/streak.test.mjs`를 통과하도록 통일한다.
