// 월드 토너먼트 전용 대형 4대 기믹 문양(엠블럼) 및 16:10 스타디움 무대 씬.
// 도전의 탑(tower.js)과 동일한 16:10 시각적 무게감과 YPL 딥 네이비 + 1px/2px 라인 언어를 유지하면서
// 과감한 기믹 문양과 포켓몬 대치 구도로 게임다운 박진감을 준다.
import React from "react";
import { onSpriteError, spriteUrl } from "../../services/teamBuilderCore.js";
import { trainerById } from "../../services/worldTournament.js";
import { trainerLabel } from "../../services/worldTournamentRoster.js";
import { t } from "../../i18n/t.js";

// 4대 기믹 공식 문양 (메가진화, Z기술, 다이맥스, 테라스탈 공식 PNG)
const EMBLEM_SRC = {
  mega: "/brand/mega-evolution.png",
  zmove: "/brand/z-move.png",
  dynamax: "/brand/dynamax.png",
  terastallize: "/brand/terastallize.png",
};

export function GimmickEmblem({ kind, size = 36 }) {
  const src = EMBLEM_SRC[kind] || EMBLEM_SRC.terastallize;
  return (
    <img
      className="wt-emb-img"
      src={src}
      alt=""
      width={size}
      height={size}
      draggable="false"
    />
  );
}

// 16:10 스타디움 토너먼트 무대 (도전의 탑 .tw-hall과 동일한 자리와 비율)
export function TournamentStage({ run, party, lang }) {
  const roundIdx = run?.roundIndex ?? 0;
  const active = run?.status === "active";
  const won = run?.status === "won";
  const foeTrainer = run?.bracket
    ? trainerById(roundIdx === 0 ? run.bracket.qfOpponentId : roundIdx === 1 ? run.bracket.sfOpponentId : run.bracket.finalOpponentId)
    : null;
  const ourLead = party?.members?.[0]?.species || "Landorus-Therian";
  const foeAce = foeTrainer?.ace || "Metagross";
  const roundTag = won
    ? t("월드 토너먼트 우승")
    : active
      ? (roundIdx === 0 ? t("8강 Bo3") : roundIdx === 1 ? t("4강 Bo3") : t("결승 리미트 해제"))
      : t("월드 토너먼트");

  return (
    <div className="wt-stage" role="img" aria-label={t("월드 토너먼트 스타디움")}>
      {/* 배경 원근 스타디움 코트 & 대형 기하학 문양 */}
      <svg className="wt-stage-bg" viewBox="0 0 709 443" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {/* 상단 스포트라이트 빔 */}
        <line x1="120" y1="0" x2="220" y2="330" className="wt-beam" />
        <line x1="589" y1="0" x2="489" y2="330" className="wt-beam" />
        <line x1="354" y1="0" x2="354" y2="290" className="wt-beam strong" />
        {/* 중앙 거대 원형 아레나 링 (원근 타원) */}
        <ellipse cx="354" cy="316" rx="296" ry="78" className="wt-court-ring" />
        <ellipse cx="354" cy="316" rx="184" ry="48" className="wt-court-ring lit" />
        <ellipse cx="354" cy="316" rx="64" ry="18" className="wt-court-ring" />
        <line x1="58" y1="316" x2="650" y2="316" className="wt-court-ring" />
        {/* 8강 → 4강 → 결승 상단 대진 게이트 와이어프레임 */}
        <path className={roundIdx >= 1 || won ? "wt-gate lit" : "wt-gate"} d="M 110 86 H 236 V 118" />
        <path className={roundIdx >= 2 || won ? "wt-gate lit" : "wt-gate"} d="M 236 118 H 354 V 86" />
        <path className={won ? "wt-gate lit" : "wt-gate"} d="M 599 86 H 473 V 118 H 354" />
        {/* 중앙 챔피언 크라운 다이아몬드 마크 */}
        <polygon points="354,56 376,86 354,116 332,86" className={roundIdx >= 2 || won ? "wt-crown lit" : "wt-crown"} />
        {active && <rect x="350" y="82" width="8" height="8" className="wt-live-dot" />}
      </svg>

      {/* 상단 좌우 라운드 배지 및 4대 기믹 엠블럼 스트립 */}
      <div className="wt-stage-top">
        <div className="wt-stage-title">
          {active && <i className="lamp sig" aria-hidden="true" />}
          <b className="t15">{roundTag}</b>
          {foeTrainer && <span className="t12 dim">{trainerLabel(foeTrainer, lang)}</span>}
        </div>
        <div className="wt-stage-emblems" aria-hidden="true">
          <GimmickEmblem kind="mega" size={24} />
          <GimmickEmblem kind="zmove" size={24} />
          <GimmickEmblem kind="dynamax" size={24} />
          <GimmickEmblem kind="terastallize" size={24} />
        </div>
      </div>

      {/* 무대 중앙 대치 구도: 내 선봉 vs 상대 챔피언 에이스 */}
      <div className="wt-stage-duel">
        <div className="wt-duel-mon own">
          <img src={spriteUrl(ourLead)} alt="" draggable="false" onError={onSpriteError()} />
        </div>
        <div className="wt-duel-vs" aria-hidden="true">
          <span className="wt-vs-mark">VS</span>
        </div>
        <div className="wt-duel-mon foe">
          <img src={spriteUrl(foeAce)} alt="" draggable="false" onError={onSpriteError()} />
        </div>
      </div>

      {/* 하단 3단계 라운드 진행 트랙 (도전의 탑 TrackBar 문법 계승) */}
      <div className="wt-stage-track">
        {[
          { idx: 0, label: t("8강") },
          { idx: 1, label: t("4강") },
          { idx: 2, label: t("결승") },
        ].map(step => {
          const state = won || roundIdx > step.idx ? "won" : active && roundIdx === step.idx ? "now" : "";
          return (
            <div key={step.idx} className={"wt-track-step " + state}>
              <span className="t12">{step.label}</span>
              <i aria-hidden="true" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
