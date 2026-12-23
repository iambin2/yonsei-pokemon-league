import React, { useEffect, useRef, useState } from "react";
import { Mon, Row, useArrival } from "../components/common/Board.jsx";
import { NoticeRow } from "../components/common/NoticeRows.jsx";
import { useEventWinners } from "../components/common/useEventWinners.js";
import { usePostMon } from "../components/common/usePostMon.js";
import { eventGroup } from "../services/eventWinners.js";
import ErrorNote from "../components/common/ErrorNote.jsx";
import Empty from "../components/common/Empty.jsx";
import Loader from "../components/common/Loader.jsx";
import { PushBoard, usePush } from "../components/common/PushControl.jsx";
import { alertsSeenAt, markAlertsSeen, readInbox } from "../services/announcementPush.js";
import { PUSH_KINDS, inboxDays, kindLabel } from "../services/announcementPushPolicy.js";
import { t } from "../i18n/t.js";

/* 알림 (?view=alerts, 2026-12-23): 받은 알림이 먼저 날짜별로 서고(데스크톱 709), 이 기기의 스위치와 받을 알림이 그 곁(439)에 선다. 폰은 스위치 한 줄이 먼저다. 날마다 작은 회색 머리가 2px 줄 위에 서고, 알림 한 줄은 밝은
   제목, 회색 줄의 종류, 오른쪽 끝의 시각이다. 받은 알림은 지난 7일, 이 기기가 받는 종류(꺼진 기기는 모든 종류)의 알림이다
   (docs/db/push_inbox.sql). 지난번에 본 뒤에 온 줄은 밝고 굵게 서며 회색 줄에 새 알림이 밝게 붙고, 읽은 줄은 흐리게 선다.
   화면에 온 때가 다음 방문의 기준이 된다. 개수를 크게 세워 두지 않는다(Made by people). */
const ALL = PUSH_KINDS.map(k => k.kind);

/* an alert's address opened as the site's own move where the shell knows it, otherwise as a page load (a battle seat) */
function opener(go) {
  return url => {
    const p = new URLSearchParams(url.replace(/^\?/, "")), view = p.get("view");
    if (view === "news") return go("news", { notice: p.get("notice") || undefined });
    if (view === "board") return go("board", { tab: p.get("tab") || undefined, post: p.get("post") || undefined });
    if (view === "bracket" && p.get("eventId")) return go("bracket", { eventId: p.get("eventId") });
    if (view === "battle" && !p.has("event")) return go("battle", { tab: p.get("tab") || undefined });
    window.location.assign(url);
  };
}

export default function AlertsPage({ go, data, admin = false }) {
  const winners = useEventWinners(data, admin), monOf = usePostMon();
  const push = usePush(t("새 소식을 알림으로 받습니다."), { onGoRecords: () => go("records", { tab: "trainer", me: "1" }) });
  const kinds = push.on && push.kinds ? push.kinds.kinds : ALL;
  // undefined while reading, null when push_inbox.sql has not run
  const [items, setItems] = useState(undefined);
  // a failed read is said as one (T-110), not shown as seven quiet days; 다시 불러오기 reads again
  const [failed, setFailed] = useState(false), [again, setAgain] = useState(0);
  const seen = useRef(alertsSeenAt());
  // seen once the page has stood: this visit still lights what came since the last one (seen.current), the next visit does not.
  // Marked on arrival, not on leaving, since a reload or a closed tab never runs a page's cleanup.
  useEffect(() => { markAlertsSeen(); }, []);
  useEffect(() => {
    if (!push.checked || push.mode === "none") return undefined;
    let cancelled = false;
    readInbox(kinds).then(rows => { if (!cancelled) { setFailed(false); setItems(rows); } }, error => { console.error(error); if (!cancelled) { setFailed(true); setItems([]); } });
    return () => { cancelled = true; };
  }, [push.checked, push.mode, kinds.join(), again]);
  const arrival = useArrival(items !== undefined);
  const open = opener(go);
  const notices = [...(data?.announcements || [])].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5);
  const days = items ? inboxDays(items, new Date(), seen.current) : [];
  return (
    <section className="alerts">
      <h1 className="page-title">{t("알림")}</h1>
      {push.mode === "none" ? <Empty title={t("알림을 사용할 수 없습니다.")} desc={t("현재 환경에서는 알림 기능이 꺼져 있습니다.")} /> : <>
        <div className="alerts-set"><PushBoard push={push} /></div>
        {items !== null && <div ref={arrival}>
          <h2 className="t20 alerts-h">{t("받은 알림")}</h2>
          {items === undefined ? <Loader small /> : failed ? <ErrorNote action={t("다시 불러오기")} onRetry={() => { setItems(undefined); setAgain(n => n + 1); }}>{t("알림을 불러오지 못했습니다.")}</ErrorNote>
            : !days.length ? <Empty title={t("최근 7일의 알림이 없습니다.")} />
            : days.map(({ day, items: list }) => <section className="alerts-day" key={day} aria-label={day}>
              <p className="t12 alerts-day-h">{day}</p>
              <div className="stack opens">{list.map((item, i) => (
                <Row key={i} href={item.url} onClick={() => open(item.url)} className={"alerts-row" + (item.unread ? " fresh" : "")}
                  title={item.body} line={<>{kindLabel(item.kind)}{item.unread && <>, <b className="alerts-new">{t("새 알림")}</b></>}</>}
                  value={<>{monOf({ id: item.url + item.body, title: item.body }) && <span className="stand row-mon" aria-hidden="true"><Mon src={monOf({ id: item.url + item.body, title: item.body })} small /></span>}<span className="t12 alerts-time">{item.time}</span></>} />
              ))}</div>
            </section>)}
          {/* a quiet week does not end the page: what the league last said follows it */}
          {items && items.length === 0 && notices.length > 0 && <section className="alerts-day alerts-notices" aria-labelledby="alerts-notices-h">
            <h2 className="t20 alerts-h" id="alerts-notices-h">{t("최근 공지")}</h2>
            <div className="stack opens">{notices.map(a => <NoticeRow key={a.id} a={a} won={eventGroup(winners, a.form?.eventId)} onOpen={() => go("news", { notice: a.id })} />)}</div>
          </section>}
        </div>}
      </>}
    </section>
  );
}
