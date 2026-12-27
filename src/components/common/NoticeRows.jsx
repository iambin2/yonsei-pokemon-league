import React from "react";
import { Row } from "./Board.jsx";
import { isNewNotice } from "./seenNotices.js";
import { dotDate, formatDate } from "../../services/dateFormat.js";
import { viewHref } from "../../services/appRouting.js";
import { sep, t } from "../../i18n/t.js";

/* 공지 한 줄: 제목과 날짜, 새 글은 날짜 뒤에 밝게 선다(2026-11-24, 줄 끝에 홀로 떨어져 있던 말). 끝난 대회의 공지는 누가 우승했는지를
   함께 말한다(won: eventWinners.js eventGroup). 그림은 두지 않는다. */
const when=(a,fresh)=>{const d=dotDate(a.date);return <>{a.pinned&&<><b className="nw-pin">{t("고정")}</b>{sep()}</>}{d?<><span className="num">{d.day}</span> {d.weekday}</>:formatDate(a.date)}{fresh&&<>{sep()}<b className="nt-new">{t("새 글")}</b></>}</>;};
export const NoticeRow=({a,won=[],onOpen})=>{
  const fresh=isNewNotice(a), names=won.map(w=>w.name).join(sep());
  return <Row title={a.title} line={<>{when(a,fresh)}{names&&<>{sep()}{t("우승 {0}",[names])}</>}</>}
    label={[a.title,formatDate(a.date),fresh&&t("새 글"),names&&t("우승 {0}",[names])].filter(Boolean).join(sep())} onClick={onOpen} href={viewHref("news",{notice:a.id})}/>;
};
