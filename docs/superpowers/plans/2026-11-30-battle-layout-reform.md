# 배틀과 도전의 탑 화면 구조 개편 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**목표:** 배틀과 도전의 탑의 모든 정보가 모든 화면 크기와 방향에서 보이거나 한 번 눌러 열리게, 배치를 정보 구역 넷과 배치 셋으로 다시 짭니다.

**구조:** 배치는 `layoutOf(폭, 높이)` 하나가 `"tall" | "short" | "wide"` 중 하나로 정하고, 플레이 화면 뿌리의 `data-layout`으로 내보냅니다. CSS는 폭 미디어 조건 대신 `[data-layout]`과 그리드 영역으로 자리를 잡습니다. 정보 칸은 하나의 `InfoPanel` 컴포넌트가 펼침(옆 칸)과 접힘(시트) 두 모양을 갖습니다.

**기술:** React 18, Vite, 순수 CSS(컨테이너 쿼리 포함), `node:test`, 점검은 Playwright(npx 캐시).

**설계:** `docs/superpowers/specs/2026-11-30-battle-layout-reform-design.md` (2026-11-30 승인). 점검 근거는 `docs/visual-audit/battle-info-report.md`.

## Global Constraints

- 겉모습(토큰, 글꼴, 선, 무대 그림, 연출, 소리)과 데이터 동작은 바꾸지 않습니다. 새 값이 필요하면 DESIGN.md부터 고칩니다(CLAUDE.md).
- 배치 기준값: 낮은 가로 = 가로 방향이고 높이 < 680(처음 600, 구현 뒤 1280×600 측정으로 조정), 세로 = 폭 < 860이고 낮은 가로가 아님, 넓음 = 그 밖.
- 낮은 가로의 오른쪽 열: `clamp(320px, 40vw, 460px)`. 넓음의 정보 칸: 400(860~1199는 지금처럼 336).
- 배틀과 도전의 탑 화면의 글자는 12px 이상입니다.
- `display: none`으로 정보를 숨기는 규칙에는 바로 위 주석에 그 정보가 옮겨 가는 곳을 적습니다.
- 한국어 문구는 합니다체, 가운뎃점과 줄표와 느낌표 없음(DESIGN.md Voice and tone).
- 커밋 메시지는 네 절(문제 인식, 사고 과정, 기획 방향성, 프롬프트 (사용자 지시))을 갖습니다.
- 커밋과 배포는 소유자가 말할 때만 합니다.

## Review Focus

- **회전과 창 분할**: 배틀 중 폰을 돌리거나 창 크기를 바꾸면 배치가 바뀌어도 선택 중인 기술, 대상, 열린 시트, 스크롤 위치가 유지되어야 합니다. Task 3에 회전 중 선택 유지 점검을 둡니다.
- **iPhone Safari 전체 화면**: 요소 전체 화면 API가 없을 때 전체 화면 키는 사이트 바를 걷는 상태로만 동작하고 오류를 내지 않아야 합니다. Task 4에 API 없는 경우를 시험합니다.
- **더블과 대상 고르기**: 낮은 가로의 2×2 덱에서 대상 칸 네 개가 한 화면에 들어가야 합니다. Task 3의 점검 장면에 더블 대상을 넣습니다.
- **관전과 리플레이의 첫 탭**: 관전 중에는 정보 칸이 기록 탭으로 열리고, 앉은 플레이어는 상대 파티 탭으로 열립니다. Task 2의 시험에 넣습니다.
- **도전의 탑 수문장 판과 교환 승급**: 문과 교환 화면에서 늘어난 정보가 낮은 가로에서도 다음 키를 밀어내지 않아야 합니다. Task 5의 점검 장면에 넣습니다.

---

### Task 1: 시안 (멈추고 소유자의 답을 받음)

설계 13장 3번입니다. 시안이 없는 넷을 실제 화면에 시안 CSS와 시안 DOM 조작만으로 입혀 찍고, 글자로 번호를 붙인 안과 추천을 보입니다. 사이트 코드는 바꾸지 않습니다.

**Files:** 스크래치패드 `audit/draft/` 아래 시안 CSS와 찍는 스크립트. 결과 사진은 `docs/visual-audit/shots/battle-info/draft/` (git 밖).

- [ ] **Step 1:** 도전의 탑 낮은 가로(드래프트, 결과, 교환, 문, 탑 장면)를 844×390, 667×375, 932×430에서 지금과 시안으로 찍습니다.
- [ ] **Step 2:** 문의 상대 여섯을 390×844에서 지금과 시안(작은 그림 한 줄, 고른 문만 펼침)으로 찍습니다.
- [ ] **Step 3:** 폰 정보 칸 시트를 390×844에서 지금 메뉴 시트와 시안(탭 시트, 한 장으로 이어진 시트)으로 찍습니다.
- [ ] **Step 4:** 무대 위 표시를 12px로 올린 이름표와 능력치 변화 접기 시안을 390×844 싱글과 더블에서 찍습니다.
- [ ] **Step 5:** 시안 시트를 만들고 보고서 8장에 적은 뒤, 소유자의 답을 받을 때까지 멈춥니다. 답에 따라 Task 2~6의 해당 부분을 고칩니다.

### Task 2: 배치 결정과 정보 칸

**Files:**
- Create: `src/pages/battle/layout.js`, `src/pages/battle/InfoPanel.jsx`
- Modify: `src/pages/BattlePage.jsx` (`useNarrow`, `compact`, `narrow`, `wide`의 15개 분기, `menu`, `LogBox`, `TeamInfo` 배치)
- Test: `tests/battleLayout.test.mjs`

**Interfaces:**
- Produces: `layoutOf(width: number, height: number): "tall" | "short" | "wide"`, `useLayout(): "tall" | "short" | "wide"`(resize와 orientationchange를 따름), `firstInfoTab({ seated: boolean, ended: boolean, theater: boolean }): "log" | "foe"`.
- Produces: `<InfoPanel mode="open" | "sheet" tab={...} onTab={...} log={...} foe={...} own={...} menu={...} />`. 탭 순서는 기록, 상대 파티, 내 파티, 메뉴입니다(펼침에서는 메뉴가 탭 밖, 머리 아래).

- [ ] **Step 1: 실패하는 시험 작성** (`tests/battleLayout.test.mjs`)
  - `layoutOf(390, 844) === "tall"`, `layoutOf(844, 390) === "short"`, `layoutOf(932, 430) === "short"`, `layoutOf(1280, 600) === "wide"`, `layoutOf(1280, 599) === "short"`, `layoutOf(1440, 900) === "wide"`, `layoutOf(859, 900) === "tall"`, `layoutOf(600, 599) === "short"`, `layoutOf(500, 599) === "tall"`(세로 방향이므로 낮은 가로 아님)
  - `firstInfoTab({ seated: true, ended: false, theater: false }) === "foe"`, `firstInfoTab({ seated: false, ended: false, theater: false }) === "log"`, `firstInfoTab({ seated: true, ended: true, theater: true }) === "log"`
- [ ] **Step 2:** `node tests/battleLayout.test.mjs`를 돌려 실패를 확인합니다.
- [ ] **Step 3:** `layout.js`를 구현합니다. 방향은 `width > height`로 판단합니다(`matchMedia`의 `orientation`과 같은 정의).
- [ ] **Step 4:** 시험이 통과하는지 확인합니다.
- [ ] **Step 5:** `BattlePage.jsx`의 `useNarrow` 분기를 `useLayout()` 값으로 바꾸고, 뿌리 `.bt-match`에 `data-layout`을 붙입니다.
  - 머리, 무대, 덱, 정보 칸은 배치와 상관없이 늘 그립니다.
  - 정보 칸은 `tall`과 `short`에서 `sheet`, `wide`에서 `open`입니다.
  - 상대 줄과 내 줄을 누르면 시트의 해당 탭이 열립니다.
- [ ] **Step 6:** `npm test`와 `npm run build`가 경고 없이 통과하는지 확인합니다.
- [ ] **Step 7:** 커밋합니다(소유자가 말한 경우).

### Task 3: 배틀 CSS를 배치 셋으로

**Files:**
- Modify: `src/styles/battle.css` (`@media (max-width: 859px)`와 `(min-width: 860px)` 묶음을 `.bt-match[data-layout=tall|short|wide]`로 옮김, 무대 위 표시 글자 12)
- Modify: `src/styles/battle-stage.css` (필요한 곳만)
- Create: `scripts/visual-audit-env/battle-info/` (스크래치패드의 점검 스크립트 `lib.cjs`, `battle.cjs`, `sum.cjs`, `sheet.py`를 옮김. 크기 13개)

**Interfaces:** Consumes Task 2의 `data-layout`.

- [ ] **Step 1:** 점검 스크립트를 옮깁니다. 개편 전 기준선을 13개 크기, 싱글과 더블에서 `docs/visual-audit/shots/battle-info/before/`에 찍습니다. 뼈대 요소의 위치를 `before.json`으로 남깁니다.
- [ ] **Step 2:** `tall`과 `wide` 규칙을 지금 값 그대로 옮깁니다.
  - 기준선과 비교해 뼈대가 1px 안에서 같은지 확인합니다.
  - 뼈대는 무대, 양쪽 줄, 기술 키, 교체 줄, 덱, 머리입니다.
- [ ] **Step 3:** `short` 배치를 설계 7장대로 짭니다(시안 a가 참고, 그대로 옮기지 않음).
  - 덱의 기술 배열은 컨테이너 쿼리로 정합니다. 덱 폭이 좁으면 2×2, 넓으면 1×4입니다.
- [ ] **Step 4:** 무대 위 표시를 12px 이상으로 올리고, 능력치 변화 넘침은 Task 1에서 고른 접기 방식으로 바꿉니다. 더블 이름표가 포켓몬을 덮지 않게 합니다.
- [ ] **Step 5:** 점검을 돌려 정보 도달 표가 모든 칸에서 보임 또는 한 번 눌러 열림인지 확인합니다. 대상은 13개 크기, 선출, 선택, 더블 대상, 교체, 연출 중, 결과, 리플레이입니다. 함께 확인할 것:
  - 배틀 중 스크롤 0
  - 덱과 이름표가 포켓몬 자리를 가리지 않음
  - 12px 미만 글자 0
- [ ] **Step 6:** 회전 점검: 844×390에서 기술 하나를 길게 눌러 카드를 연 채 390×844로 바꿔도 카드와 선택이 유지되는지 확인합니다.
- [ ] **Step 7:** `npm test` 통과를 확인하고 커밋합니다.

### Task 4: 전체 화면을 상태로

**Files:**
- Modify: `src/pages/BattlePage.jsx` (`theater`, `idle`, `toggleTheater`)
- Modify: `src/styles/battle.css` (`.bt-match.theater` 묶음)

- [ ] **Step 1:** 전체 화면 규칙을 정리합니다.
  - 덱이 무대 위에 뜨는 규칙(`position: absolute`)과 가만히 있으면 사라지는 규칙(`idle`)을 지웁니다.
  - 전체 화면은 사이트 바를 걷고, 그때의 `data-layout` 배치를 따릅니다.
  - `wide`에서는 정보 칸이 창 높이 전체로 섭니다.
- [ ] **Step 2:** `requestFullscreen`이나 `screen.orientation.lock`이 없거나 거부되는 브라우저 시험: 점검 스크립트에서 두 API를 지운 페이지로 전체 화면 키를 눌러, 오류 없이 사이트 바만 걷히는지 확인합니다.
- [ ] **Step 3:** 점검을 돌려 전체 화면의 정보 도달을 확인합니다. 대상은 1440×900, 1920×1080, 1280×720, 390×844, 844×390이고, 메시지, 내 줄, 기록, 파티가 모두 보여야 합니다.
- [ ] **Step 4:** `docs/BATTLE_TRANSITIONS.md`의 전체 화면 장면을 다시 재서 프레임 누락이 늘지 않았는지 확인하고 커밋합니다.

### Task 5: 도전의 탑

**Files:**
- Modify: `src/styles/tower-play.css` (27, 31, 200행 주변의 숨김 규칙, 낮은 가로 배치)
- Modify: `src/styles/streak.css` (필요한 곳만)
- Modify: `src/pages/battle/Streak.jsx` (드래프트와 쉬는 화면의 뿌리에 `data-layout`)

- [ ] **Step 1:** 숨김 규칙 셋을 설계 8장 표와 Task 1의 답대로 바꿉니다(문의 여섯, 교환의 이름, 드래프트의 특성과 도구).
- [ ] **Step 2:** `short` 배치를 드래프트, 결과, 교환, 문, 탑 장면에 적용합니다.
  - 사이트 바는 플레이 화면 뿌리의 `data-layout`으로 걷습니다.
  - 판 목록 같은 일반 탭은 그대로 둡니다.
- [ ] **Step 3:** 머리의 층 숫자에 `층` 단위를 보이게 붙입니다.
- [ ] **Step 4:** 스탠드인으로 도전의 탑을 한 번 끝까지 돌리며 13개 크기에서 정보 도달을 확인합니다. 승리, 패배, 교환, 교환 승급, 수문장 문이 모두 지나가야 합니다.
- [ ] **Step 5:** `npm test` 통과를 확인하고 커밋합니다.

### Task 6: 문서와 마무리

**Files:**
- Modify: `DESIGN.md` (설계 11장의 다섯 곳)
- Modify: `docs/visual-audit/battle-info-report.md` (개편 후 결과)
- Modify: `tests/designLaw.test.mjs` (배틀 파일의 12px 하한만 더함. 다른 예외는 그대로)

- [ ] **Step 1:** `tests/designLaw.test.mjs`에 배틀과 도전의 탑 CSS의 `font-size`가 12px 이상인지 확인하는 시험을 더하고, 통과를 확인합니다.
- [ ] **Step 2:** DESIGN.md를 고칩니다. "The play screen", "Replay", "The party", "Judging the play screen", 도전의 탑 폰 규칙입니다.
- [ ] **Step 3:** 보고서에 개편 전후 정보 도달 표와 사진을 적습니다. 실기기(iPhone Safari, 안드로이드 크롬) 확인은 소유자에게 요청할 항목으로 남깁니다.
- [ ] **Step 4:** `npm test`, `npm run build` 통과를 확인하고 커밋합니다.
