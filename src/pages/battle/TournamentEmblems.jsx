// 월드 토너먼트 4대 기믹 공식 문양 및 일반 배틀(LobbyArena + LobbyStage) 기반 로비 경기장.
import React from "react";
import { TOURNAMENT_ROUNDS, trainerById } from "../../services/worldTournament.js";
import { trainerLabel } from "../../services/worldTournamentRoster.js";
import { LobbyArena, LobbyStage } from "./Stage.jsx";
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

// 6라운드 진행 트랙 (로비, 브래킷, 결과 화면 공용)
export function TournamentTrack({ roundIndex = 0, active = false, won = false, lost = false }) {
  return (
    <div className="wt-stage-track" role="img" aria-label={t("토너먼트 진행")}>
      {TOURNAMENT_ROUNDS.map((step, idx) => {
        const state = won
          ? "won"
          : lost
            ? (idx < roundIndex ? "won" : idx === roundIndex ? "lost" : "")
            : active
              ? (idx < roundIndex ? "won" : idx === roundIndex ? "now" : "")
              : "";
        return (
          <div key={step.id} className={"wt-track-step " + state}>
            <span className="t12">{t(step.labelKey)}</span>
            <i aria-hidden="true" />
          </div>
        );
      })}
    </div>
  );
}

// 일반 배틀 로비와 동일한 WebGL2 경기장 + 월드 토너먼트 4대 기믹/라운드 트랙
export function TournamentStage({ res, run, party, lang }) {
  const roundIdx = run?.roundIndex ?? 0;
  const active = run?.status === "active";
  const won = run?.status === "won";
  const inPrep = active && (run?.phase === "draft" || run?.phase === "setup");
  const foeId = run?.bracket?.opponents?.[roundIdx]
    || (roundIdx <= 3 ? run?.bracket?.qfOpponentId : roundIdx === 4 ? run?.bracket?.sfOpponentId : run?.bracket?.finalOpponentId);
  const foeTrainer = !inPrep && foeId ? trainerById(foeId) : null;
  const six = (party?.members?.length ? party.members : run?.playerTeam || []).map(m => m.species).filter(Boolean);
  const ourLead = six[0] || "Metagross";
  const foeAce = foeTrainer?.ace || "Charizard";
  const roundSpec = TOURNAMENT_ROUNDS[roundIdx] || TOURNAMENT_ROUNDS[0];
  const roundTag = won
    ? t("월드 토너먼트 우승")
    : inPrep
      ? (run.phase === "draft" ? t("파티 드래프트") : t("엔트리 세팅"))
      : active
        ? t(roundSpec.labelKey)
        : t("64강 싱글 토너먼트");

  return (
    <div className="wt-lobby-stage">
      {res && (
        <LobbyArena
          res={res}
          foe={foeTrainer ? trainerLabel(foeTrainer, lang) : t("월드 토너먼트")}
          foeNote={roundTag}
          waiting={active}
          foeWord={(
            <span className="wt-stage-emblems" aria-label={t("4대 기믹 활성화")}>
              <GimmickEmblem kind="mega" size={18} />
              <GimmickEmblem kind="zmove" size={18} />
              <GimmickEmblem kind="dynamax" size={18} />
              <GimmickEmblem kind="terastallize" size={18} />
            </span>
          )}
          ours={<b className="bt-trainer">{run?.playerName || t("도전자")}</b>}
          six={six}
          oursWord={!six.length ? t("66 내셔널 덱스 드래프트") : ""}
        >
          <LobbyStage
            leads={[ourLead]}
            foeLead={foeAce}
            doubles={false}
            res={res}
            label={t("월드 토너먼트 경기장")}
          />
        </LobbyArena>
      )}

      {(active || won) && <TournamentTrack roundIndex={roundIdx} active={active} won={won} />}
    </div>
  );
}
