import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { lastEventResult } from "../services/lastEvent.js";
import ChampionSheet from "../components/common/ChampionSheet.jsx";
import ErrorNote from "../components/common/ErrorNote.jsx";
import Button from "../components/common/Button.jsx";
import { coverOpen, light } from "../components/common/motion.js";
import { BrandMark } from "../components/layout/SiteHeader.jsx";
import { championLine, loadChampions, seenChampions } from "../components/home/homeFacts.js";
import { getEvent, getLeagueIntakeEvents, listNormalizedBracketRuntimes } from "../services/normalizedCompetitionService.js";
import { freshRead } from "../services/readCache.js";
import { liveMatches, myNextMatch } from "../services/recordsAnalytics.js";
import { useMe } from "../components/common/useMe.js";
import { myCheckin } from "../services/visitorAuth.js";
import { listEventBattles } from "../services/battleService.js";
import { submissionDue } from "../services/submissionDue.js";
import { applicationsOpen } from "../services/announcementTimes.js";
import { readBracketSchedule, roundKeyOf, tableWord } from "../services/bracketSchedule.js";
import { lastGroup } from "../services/eventWinners.js";
import { readStorageJson, writeStorageJson } from "../services/localJson.js";
import { daysUntil } from "../services/dateFormat.js";
import { sep, t } from "../i18n/t.js";
import { useLang } from "../i18n/useLang.js";

export function nextEvent(announcements, now = new Date()) {
  let best = null;
  for (const a of announcements || []) {
    const draft = a?.form?.enabled ? a.form.eventDraft : null;
    if (!draft) continue;
    const champions = draft.eventType === "champions";
    // each day with its start time (HH:MM, announcementTimes.js): the event-day clock reads it
    const dates = champions ? [[draft.qualifierHeldOn ?? draft.heldOn, draft.qualifierStartTime], [draft.finalHeldOn, draft.finalStartTime]] : [[draft.heldOn, draft.startTime]];
    for (const [raw, time] of dates) {
      const dday = daysUntil(raw, now);
      if (dday == null || dday < 0 || (best && best.dday <= dday)) continue;
      best = { a, draft, champions, raw, time, dday };
    }
  }
  return best;
}

/* 오늘 열리는 대회: 바의 램프, 대진표 탭의 램프, 다른 화면의 진행 띠가 읽는다. 없으면 null. */
export function todayEvent(announcements) {
  const upcoming = nextEvent(announcements);
  return upcoming?.dday === 0 ? { name: upcoming.draft.name || upcoming.a.title } : null;
}

/* 첫 등장은 사이트에 들어올 때마다 한 번이다. 판정은 처음 그릴 때 받아 두고 그려진 뒤에 지운다
   (개발 모드의 두 번 호출도 같은 답을 받는다). 홈에 다시 오면 보통의 화면 전환으로 선다. */
let firstOpen = true;
const opening = () => firstOpen;


/* 지난 대회: 다음 대회가 없는 날의 첫 자리. 기록 화면과 같은 정규 기록 읽기(캐시 "records")에서 찾고, 지난 방문의 답을 첫 그림부터 쓴다. */
const LAST_KEY = "ypl-home-last", WON_KEY = "ypl-home-won";
const seenLast = () => { try { return JSON.parse(localStorage.getItem(LAST_KEY) || "null"); } catch { return null; } };
async function loadLast(admin) {
  const records = await import("../services/normalizedRecordsService.js");
  if (!records.normalizedRecordsReadEnabled()) return null;
  const last = lastEventResult(await freshRead("records", records.fetchNormalizedRecordsSnapshot, admin ? 0 : 60_000));
  try { last ? localStorage.setItem(LAST_KEY, JSON.stringify(last)) : localStorage.removeItem(LAST_KEY); } catch { /* 다음에 다시 읽는다 */ }
  return last;
}


/* 리그의 이름 세 줄이 단을 채운다: 한 줄씩 100에서 잰 폭으로 크기를 정하고(넓은 화면은 줄 끝의 사실 자리를 비운다), 이름이 첫 화면의
   남은 높이를 넘으면 세 줄을 같은 비율로 줄인다. 줄은 단 끝까지 그대로다. 글꼴이 다 온 뒤와 창이 바뀔 때 다시 잰다 */
function useFit(cover, name, deps) {
  useLayoutEffect(() => {
    const fit = () => {
      const box = name.current, page = cover.current;
      if (!box || !page) return;
      const wide = matchMedia("(min-width: 860px)").matches;
      const full = box.clientWidth;
      const facts = wide ? Math.min(Math.max(0, ...[...box.querySelectorAll(".ho-fact")].map(f => f.offsetWidth)) + 52, full / 2) : 0;
      const words = [...box.querySelectorAll("[data-fit]")];
      const sizes = words.map(el => { el.style.fontSize = "100px"; return 100 * (full - facts) / el.scrollWidth; });
      words.forEach((el, i) => { el.style.fontSize = `${sizes[i]}px`; });
      const cs = getComputedStyle(box);
      const room = parseFloat(getComputedStyle(page).minHeight) - [...page.children].filter(c => c !== box).reduce((s, c) => s + c.offsetHeight, 0)
        - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      // only the words shrink: what else stands in the name (the facts under the words on a phone) keeps its height
      const own = [...box.children].reduce((s, c) => s + c.offsetHeight, 0), inWords = words.reduce((s, el) => s + el.offsetHeight, 0);
      const k = Math.min(1, (room - (own - inWords)) / inWords);
      if (k < 1) words.forEach((el, i) => { el.style.fontSize = `${(sizes[i] * k).toFixed(2)}px`; });
    };
    let raf = 0;
    const onResize = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); };
    fit();
    document.fonts?.ready.then(fit);
    addEventListener("resize", onResize);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", onResize); };
  }, deps);
}

/* 표지의 작은 키 하나: 굵은 말, 흐린 덧말. 누르면 간다 */
const Key = ({ mark = false, word, sub, onClick, label, disabled = false }) => <button type="button" className="ho-key" onClick={onClick} aria-label={label} disabled={disabled}>
  {mark && <i className="lamp sig" aria-hidden="true" />}{word}{sub && <span className="ho-key-sub">{sub}</span>}
</button>;

/* ============================== HOME ==============================
   리그의 표지 (DESIGN.md "Layout and pages", Home; the owner's draft A, 2026-11-24). 위에 머리글 한 줄(리그의 이름과 오늘),
   그 아래 Yonsei, Pokémon, League가 각자 제 줄 위에 서서 첫 화면을 채운다. 줄마다 리그의 사실 하나가 그 줄 끝에 선다
   (2023년 5월부터, 현 챔피언, 지금 할 일의 작은 키). 폰에서는 사실이 단어 아래, 줄 위로 내려온다. 기능은 작은 키뿐이다. */
export default function HomePage({ data, go, admin, siteFailed = false, onRetrySite }) {
  const [enter] = useState(opening);
  const language = useLang();
  const root = useRef(null), name = useRef(null);
  const [champions, setChampions] = useState(seenChampions), [pop, setPop] = useState(null);
  const [champsFailed, setChampsFailed] = useState(false), [champsTry, setChampsTry] = useState(0);

  useEffect(() => {
    let on = true;
    loadChampions(data, admin).then(rows => { if (on) { setChampions(rows); setChampsFailed(false); } })
      .catch(error => { console.warn("home champions read failed", error); if (on) { setChampions(seen => seen || []); setChampsFailed(true); } });
    return () => { on = false; };
  }, [data, champsTry]);

  /* 첫 등장은 표지만의 장면이다(coverOpen): 줄이 그어지고, 이름이 올라오고, 사실과 키가 켜지고, Wing Y가 마지막이다.
     사이트 안에서 다시 오면 보통의 화면 전환(light)으로 단어만 짧게 선다 */
  useLayoutEffect(() => {
    firstOpen = false;
    if (enter) coverOpen(root.current);
  }, [enter]);
  /* 읽는 동안 제 크기로 서 있던 자리([data-wait]: 챔피언, 지난 대회)는 그대로 서고, 들어온 것만 켜진다 */
  const waiting = useRef([]);
  useLayoutEffect(() => {
    const came = waiting.current.filter(el => el.isConnected && !el.hasAttribute("data-wait"));
    waiting.current = [...root.current.querySelectorAll("[data-wait]")];
    if (came.length) light(came, { kept: true });
  });

  /* 대회 단계: 남은 날과 키가 같은 계산을 읽는다 */
  const now = useMemo(() => {
    const upcoming = nextEvent(data.announcements);
    if (!upcoming) return null;
    const { a, draft, dday } = upcoming;
    return { today: dday === 0, dday, name: draft.name || a.title, eventId: a.form?.eventId || null, noticeId: a.id,
      // 파티 제출은 대회 시작까지다: 그날 시작 전에만 남은 시간을 센다
      open: dday > 0 && applicationsOpen(a.form), due: dday === 0 ? submissionDue(draft) : null };
  }, [data.announcements]);
  /* 대회 당일의 지금 경기, 내 다음 경기, 체크인, 사이트 배틀 관전: 그날 대회의 대진표를 대진표 화면과 같은 읽기로 가져와 15초마다
     다시 읽는다(2026-11-08). 공지 하나가 루키와 마스터를 함께 받으면 두 리그의 대회를 함께 본다. 표지에서는 모두 작은 키다 */
  const [live, setLive] = useState(null);
  const me = useMe();
  const [myNext, setMyNext] = useState(null);
  const [checkin, setCheckin] = useState(null);
  const [checkinIds, setCheckinIds] = useState([]);
  useEffect(() => {
    if (!now?.today || !now.eventId || !me?.playerId) { setCheckin(null); return undefined; }
    let on = true;
    getEvent(now.eventId).then(event => (event ? getLeagueIntakeEvents(event) : [])).then(events => events.map(e => e.id)).catch(() => [now.eventId])
      .then(ids => { if (!on) return; setCheckinIds(ids); return myCheckin(ids).then(state => on && setCheckin(state)); });
    return () => { on = false; };
  }, [now?.today, now?.eventId, me?.playerId]);
  const [checkinBusy, setCheckinBusy] = useState(false);
  const [checkinErr, setCheckinErr] = useState(false);
  const checkIn = async () => {
    if (checkinBusy) return;
    setCheckinBusy(true); setCheckinErr(false);
    try { setCheckin(await myCheckin(checkinIds, true)); }
    catch { setCheckinErr(true); }
    finally { setCheckinBusy(false); }
  };
  const [myWhere, setMyWhere] = useState(null);
  const [liveBattles, setLiveBattles] = useState([]);
  // the match shown as 지금 경기 is another than my own, which has its own key (2026-11-22: the same final stood twice)
  const liveMatch = live?.live?.find(m => m.id !== myNext?.id) || null;
  useEffect(() => {
    if (!now?.today || !now.eventId) { setLive(null); setLiveBattles([]); return undefined; }
    let on = true;
    const ids = getEvent(now.eventId).then(event => (event ? getLeagueIntakeEvents(event) : [])).then(events => events.map(e => e.id)).catch(() => [now.eventId]);
    const read = async () => {
      if (document.visibilityState !== "visible") return;
      const eventIds = await ids;
      freshRead("brackets", listNormalizedBracketRuntimes, 10_000)
        .then(rows => {
          if (!on) return;
          const plays = (rows || []).map(row => row.bracket).filter(b => eventIds.includes(b?.eventId)).map(b => ({ ...liveMatches(b), eventId: b.eventId, runtimeId: b.projection?.runtimeId || null }));
          setLive(plays.find(p => p.live.length) || null);
          const mineIn = me?.playerId ? (rows || []).map(row => row.bracket).filter(b => eventIds.includes(b?.eventId))
            .map(b => { const m = myNextMatch(b, me.playerId); return m && { ...m, eventId: b.eventId, runtimeId: b.projection?.runtimeId || null }; }).find(Boolean) : null;
          setMyNext(prev => (prev && mineIn && prev.id === mineIn.id && prev.opponent === mineIn.opponent ? prev : mineIn || null));
        })
        .catch(error => { console.warn("home live matches read failed", error); if (on) setLive(null); });
      Promise.all(eventIds.map(listEventBattles)).then(lists => { if (on) setLiveBattles(lists.flat().filter(row => row.status === "active")); }, () => {});
    };
    read();
    const timer = setInterval(read, 15_000);
    return () => { on = false; clearInterval(timer); };
  }, [now?.today, now?.eventId, me?.playerId]);
  useEffect(() => {
    if (!myNext?.runtimeId) { setMyWhere(null); return undefined; }
    let on = true;
    readBracketSchedule({ eventId: myNext.eventId, runtimeId: myNext.runtimeId }).then(sc => {
      if (!on || !sc) return;
      const at = sc.rounds[roundKeyOf(myNext.id)], table = sc.tables.get(myNext.id);
      const clock = at ? new Date(at).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Seoul" }) : "";
      setMyWhere([table ? tableWord(table) : "", clock ? t("{0} 시작", [clock]) : ""].filter(Boolean).join(sep()) || null);
    }, () => {});
    return () => { on = false; };
  }, [myNext?.id, myNext?.runtimeId, language]);
  /* 다음 대회가 없는 날의 키는 지난 대회다 (2026-11-16) */
  // undefined while a first visit (no kept copy) still reads it: its key stands at its size, unlit
  const [last, setLast] = useState(() => (now ? null : seenLast() ?? undefined));
  useEffect(() => {
    if (now) return undefined;
    let on = true;
    loadLast(admin).then(next => { if (on) setLast(next); }, error => { console.warn("home last event read failed", error); if (on) setLast(null); });
    return () => { on = false; };
  }, [!now, data]);
  const lastWait = !now && last === undefined;
  const reigning = champions?.[0] || null;
  /* 가장 최근에 끝난 대회의 우승자들이 Yonsei의 줄에 선다 (2026-12-24: 이맘때의 옛 우승자는 갱신이 멈춘 기록으로 읽혔다). 지난 방문의
     답으로 첫 그림부터 서고, 새 답은 화면이 선 뒤에 받는다. 처음 온 기기에는 그때까지 리그가 시작한 달이 선다 */
  const [won, setWon] = useState(() => readStorageJson(WON_KEY));
  useEffect(() => {
    let on = true;
    const timer = setTimeout(() => import("../components/common/useEventWinners.js").then(m => m.readEventWinners(data, admin)).then(winners => {
      const group = lastGroup(winners);
      if (!group.length) return;
      const next = { year: +group[0].date.slice(0, 4), month: +group[0].date.slice(5, 7), names: group.map(w => w.name) };
      writeStorageJson(WON_KEY, next);
      if (on) setWon(next);
    }).catch(error => console.warn("home winners read failed", error)), 4000);
    return () => { on = false; clearTimeout(timer); };
  }, [data]);

  /* 지금 할 일의 키들: 첫 키가 오늘의 일이고, 공지가 늘 끝에 선다 */
  const keys = [];
  if (now?.today) {
    keys.push(<Key key="today" mark word={t("오늘 대회 진행 중")} sub={t("대진표")} label={t("{0}, 오늘 진행 중, 대진표 보기", [now.name])} onClick={() => go("bracket", myNext ? { eventId: myNext.eventId } : undefined)} />);
    if (now.due) keys.push(<Key key="due" mark={now.due.unit === "시간"} word={t("파티 제출")} sub={now.due.unit === "시간" ? t("{0}시간 남음", [now.due.value]) : t("{0}일 남음", [now.due.value])} onClick={() => go("news", { notice: now.noticeId })} />); // i18n-keep: the unit key submissionDue gives
    if (myNext) keys.push(<Key key="mine" word={t("내 다음 경기")} sub={[myNext.stage, myNext.opponent ? t("상대 {0}", [myNext.opponent]) : t("상대 결정 전"), myWhere].filter(Boolean).join(sep())}
      onClick={() => go("bracket", { eventId: myNext.eventId, m: myNext.id })} />);
    else if (checkin === "open") keys.push(<Key key="in" word={checkinBusy ? t("체크인 중") : t("체크인")} onClick={checkIn} disabled={checkinBusy} />);
    else if (checkin === "done") keys.push(<span key="in" className="ho-key done">{t("체크인 완료")}</span>);
    if (liveMatch) keys.push(<Key key="live" mark word={t("지금 경기")} sub={t("{0}, {1} 대 {2}", [liveMatch.stage, liveMatch.a, liveMatch.b])} onClick={() => go("bracket", { eventId: live.eventId, m: liveMatch.id })} />);
    liveBattles.slice(0, 2).forEach(b => keys.push(<Key key={b.id} mark word={t("관전")} sub={t("{0} 대 {1}", [b.p1_name, b.p2_name])} onClick={() => go("battle", { battle: b.id })} />));
    if (liveBattles.length > 2) keys.push(<Key key="watch-more" mark word={t("관전 더 보기")} sub={t("{0}개 진행 중", [liveBattles.length])} onClick={() => go("battle", { tab: "watch" })} />);
  } else if (now) {
    keys.push(<Key key="next" mark={now.open} word={now.open ? t("이번 대회 신청") : t("다음 대회")} sub={t("{0}일 남음", [now.dday])}
      label={now.open ? t("{0}, 신청 접수 중, {1}일 남음", [now.name, now.dday]) : t("{0}, 다음 대회, {1}일 남음", [now.name, now.dday])} onClick={() => go("news", { notice: now.noticeId })} />);
  } else if (last || lastWait) {
    keys.push(lastWait ? <span key="last" className="ho-key" data-wait="">{t("지난 대회")}</span>
      : <Key key="last" word={t("지난 대회")} sub={last.name} onClick={() => go("bracket", { eventId: last.eventId })} />);
  }
  if (data.announcements.length) keys.push(<Key key="news" word={t("공지")} onClick={() => go("news")} />);
  useFit(root, name, [champions, won, last, now, myNext, myWhere, liveMatch?.id, liveBattles.length, checkin, siteFailed, champsFailed, language]);

  return (<div className="ho" ref={root}>
    {/* a failed read is said, not left as an empty place (DESIGN.md "Errors and empty") */}
    {(champsFailed || siteFailed) && <ErrorNote action={t("다시 불러오기")} onRetry={() => { if (champsFailed) { setChampsFailed(false); setChampsTry(n => n + 1); } if (siteFailed) onRetrySite?.(); }}>{t("리그 기록을 불러오지 못했습니다.")}</ErrorNote>}
    {checkinErr && <ErrorNote action={t("다시 시도")} onRetry={checkIn}>{t("체크인을 처리하지 못했습니다.")}</ErrorNote>}
    <div className="ho-name" ref={name}>
      <h1 className="sr-only">Yonsei Pokémon League</h1>
      <div className="ho-entry">
        <span className="ho-fig" aria-hidden="true" data-fit><span>Yonsei</span></span>
        <span className="ho-fact">{won ? t("{0}년 {1}월 우승 {2}", [won.year, won.month, won.names.join(", ")]) : t("2023년 5월부터")}</span>
      </div>
      <div className="ho-entry decided">
        <span className="ho-fig heavy" aria-hidden="true" data-fit><span>Pokémon</span></span>
        {reigning ? <button type="button" className="ho-fact ho-champ" onClick={() => setPop(reigning)} aria-label={t("현 챔피언 {0}, {1}, 파티 보기", [reigning.name, reigning.label])}>
          <span>{reigning.generation > 0 ? t("제{0}대 챔피언", [reigning.generation]) : t("{0} 챔피언", [reigning.label])}</span><b>{reigning.name}</b>
        </button> : <span className="ho-fact ho-champ" data-wait={champions ? undefined : ""}><b>{" "}</b></span>}
      </div>
      <div className="ho-entry">
        <span className="ho-fig" aria-hidden="true" data-fit><span>League</span><BrandMark className="ho-wing" /></span>
        {keys.length > 0 && <nav className="ho-fact ho-keys" aria-label={t("바로 가기")}>{keys}</nav>}
      </div>
    </div>

    {pop && <ChampionSheet name={pop.name} line={"slabel" in pop ? championLine(pop) : pop.line} generation={pop.generation} genText={pop.label} reigning={pop.key === reigning?.key}
      party={pop.party} sets={pop.sets} regulationId={pop.regulationId} onClose={() => setPop(null)}>
      <Button variant="second" data-tab="champions" onClick={() => { setPop(null); go("champions"); }}>{t("명예의 전당 보기")}</Button>
      <Button variant="main" onClick={() => { setPop(null); go("records", { trainer: pop.name }); }}>{t("{0} 기록 보기", [pop.name])}</Button>
    </ChampionSheet>}
  </div>);
}
