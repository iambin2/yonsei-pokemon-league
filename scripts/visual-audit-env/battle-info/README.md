# 배틀 정보 점검

`docs/visual-audit/battle-info-report.md`의 점검을 다시 돌리는 스크립트입니다. 일반 배틀(컴퓨터, 무작위 여섯 마리)과 도전의 탑을 끝까지 진행하며, 단계마다 13개 화면 크기에서 사진을 찍고 정보 묶음 27개(대전자, 이름표, HP, 기술 키, 기록 등)가 창 안에 보이는지, 잘리거나 가려지지 않는지 잽니다.

## 준비

- 스탠드인: `node scripts/visual-audit-env/standin/server.mjs .` (54321, 실제 `docs/db` SQL과 `battle` 함수). 도전의 탑은 새로 띄운 스탠드인에서 시작합니다.
- 배포와 같은 빌드를 스탠드인에 붙여 띄웁니다. 개발 서버는 StrictMode가 컴퓨터 배틀을 두 번 시작해 상대 파티 줄이 틀리게 보이므로 쓰지 않습니다.
  - `VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=local VITE_YPL_DATA_SCHEMA=ypl_schema_validation npx vite build --outDir <dir>`
  - `npx vite preview --outDir <dir> --port 4175`
- Playwright는 npx 캐시에서 씁니다(`npx playwright --version` 한 번).

## 돌리기

```
BASE=http://localhost:4175/ node battle.cjs 싱글
BASE=http://localhost:4175/ node battle.cjs 더블
BASE=http://localhost:4175/ node tower.cjs W,L,W
node sum.cjs "sgl-2-choose"
python sheet.py <사진 폴더> <시트.png> <장면> [WxH,...]
```

- 사진과 `measure.jsonl`은 `docs/visual-audit/shots/battle-info/run/`(git 밖)에 쌓입니다. `OUTDIR`로 바꿀 수 있습니다.
- `VPS`로 크기를 줄일 수 있습니다(예: `VPS=390x844,844x390,1440x900`). `PFX`는 장면 이름 앞에 붙습니다.
- `sum.cjs`의 `가림(bs-world)`은 무대의 포인터 층이 잡히는 것이라 무시합니다.
