import React, { Suspense, lazy } from "react";
import { Mon } from "./Board.jsx";
import Loader from "./Loader.jsx";
import Modal from "./Modal.jsx";
import Fig from "./Fig.jsx";
import ShareHere from "../ShareHere.jsx";
import { t } from "../../i18n/t.js";
import { generationUnit } from "../../services/hallOfFamePresentation.js";

/* 세부 명판은 배틀 데이터와 팀 시트 모델을 쓰므로, 세부 값이 있는 우승을 열 때만 받는다(홈의 첫 번들에 넣지 않는다) */
const ChampionPlaques = lazy(() => import("./ChampionPlaques.jsx"));
const hasSets = sets => (sets || []).some(set => set?.move_1_id);

/* 챔피언 시트 (DESIGN.md "Titles and hall of fame", 2026-12-24): 홈의 챔피언 패널과 전당의 명판이 여는 한 장. 세대의 가는 숫자와 그날의
   여섯이 굵은 줄 하나를 함께 딛고, 여섯의 이름은 줄 아래에 선다. 그날의 세부 값(sets)이 있으면 숫자가 줄로 닫히고 여섯이 한 마리씩
   명판으로 선다. 데스크톱은 콘텐츠 폭이다. children 은 아래의 행동이고, 이 시트에 대한 한 마디는 그 왼쪽에 선다. */
export default function ChampionSheet({ name, line, generation = 0, genText = "", reigning = false, party, sets, regulationId, share = false, onClose, children }) {
  const six = <div className="hof-six">
    {party.map((m, i) => <span className="hof-cell" key={i}><span className="stand"><Mon src={m.img} /></span><b className="t15">{m.name}</b></span>)}
  </div>;
  const seal = <div className="hof-seal">
    {reigning && <span className="t12 dim">{t("현 챔피언")}</span>}
    {generation > 0
      ? <span className="hof-gen"><Fig value={String(generation)} h={136} label={t("{0}대 챔피언", [generation])} /><span className="t20">{generationUnit(generation, true)}</span></span>
      : <b className="t32">{genText ? t("{0} 챔피언", [genText]) : t("챔피언")}</b>}
  </div>;
  const detailed = hasSets(sets), note = detailed ? null : <span className="t12 dim reg">{t("이 우승 엔트리는 포켓몬 구성만 기록되어 있습니다.")}</span>;
  return (
    <Modal title={name} hint={line} record action={share && <ShareHere title={name} />} className="wide" onClose={onClose}>
      {detailed
        ? <div>{seal}<Suspense fallback={<Loader small />}><ChampionPlaques sets={sets} regulationId={regulationId}
            fallback={<>{six}<p className="t12 dim reg hof-sheet-note">{t("배틀 데이터를 불러오지 못해 포켓몬 구성만 보입니다.")}</p></>} /></Suspense></div>
        : <div className="hof-sheet">{seal}{six}</div>}
      {children ? <div className="modal-actions">{note}{children}</div> : note && <p className="hof-sheet-note">{note}</p>}
    </Modal>
  );
}
