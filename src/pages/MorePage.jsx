import React, { useEffect, useState } from "react";
import { THEMES } from "../components/layout/themes.js";
import { Choice, Row } from "../components/common/Board.jsx";
import Icon from "../components/common/Icon.jsx";
import { resolveSiteConfig } from "../services/siteConfig.js";
import { alertsSeenAt, readInbox, readPushKinds } from "../services/announcementPush.js";
import { PUSH_KINDS, unreadCount } from "../services/announcementPushPolicy.js";
import { viewHref } from "../services/appRouting.js";
import AccountKeys from "../components/AccountKeys.jsx";
import { useAccount } from "../components/common/useMe.js";
import { formatDate } from "../services/dateFormat.js";
import { pushOnHere } from "../services/announcementPush.js";
import { readAccountTeams, readMyBattles } from "../services/accountTeams.js";
import { accountsEnabled, readStreakBoard, signInWithGoogle } from "../services/visitorAuth.js";
import { t } from "../i18n/t.js";
import { useLang } from "../i18n/useLang.js";
import { LANGS, setLang } from "../i18n/lang.js";

/* 더보기 (DESIGN.md "Bars and navigation"): 탭 바에 없는 화면을 묶음 제목 아래 같은 줄로 두고,
   그 아래에 설정(테마)과 관리자 로그인을 둔다. 알림 화면은 함께하기의 첫 줄이고, 새 알림이 있으면 그 말이 켜진다. 줄은 52, 오른쪽 끝에 → 또는 바깥으로 나가는 표시. */
// read as drawn, in the site's language; the first of each group is its key
const GROUPS = () => [
  ["records", t("기록||Records"), [["titles", t("칭호")], ["champions", t("명예의 전당")]]],
  ["together", t("함께하기"), [["alerts", t("알림")], ["board", t("게시판")], ["builder", t("팀 빌더")], ["battle", t("배틀")], ["calc", t("계산기")]]],
  ["league", t("리그"), [["about", t("소개")], ["privacy", t("개인정보처리방침")]]],
];


/* 알림 줄의 새 알림: 이 기기가 받는 종류(꺼진 기기는 모든 종류)에서 지난번 알림 화면을 본 뒤에 온 것이 있는가. 읽지 못하면 말은 서지 않는다. */
function useNewAlerts() {
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    let cancelled = false;
    readPushKinds().catch(() => null)
      .then(k => readInbox(k?.kinds ?? PUSH_KINDS.map(x => x.kind)))
      .then(rows => { if (!cancelled && rows) setFresh(unreadCount(rows, alertsSeenAt()) > 0); }, () => {});
    return () => { cancelled = true; };
  }, []);
  return fresh;
}
/* 내 계정 (2026-11-22, the owner's draft A): at the top of 더보기, where the phone's tab bar already leads, what the Google account holds
   (its record link, saved teams, battles, the tower, alerts on this device) a row each, each a door to its place, and the account's keys
   under them. Signed out, one row to sign in. Each line is read as the block opens; one that cannot be read stays a plain door. */
const READING = "\u00a0";
function MyAccount({ go, account, fresh }) {
  const [lines, setLines] = useState({});
  const language = useLang();
  useEffect(() => {
    if (!account) return undefined;
    let on = true;
    const set = (key, value) => on && setLines(l => ({ ...l, [key]: value }));
    /* a line not read yet holds its place (READING), one that failed says so; null (the feature not set up) leaves a plain door
       (2026-11-23 audit, R-09: rows grew 52 to 64 as their lines came, and stayed 52 when a read failed) */
    const failed = key => () => set(key, t("불러오지 못했습니다."));
    readAccountTeams().then(teams => set("teams", teams ? t("{0}팀, 이 계정의 모든 기기에서", [teams.length]) : null), failed("teams"));
    readMyBattles().then(b => set("battles", b ? (b.length ? t("{0}판, 마지막 {1}", [b.length, formatDate(b[0].updated_at)]) : t("아직 한 배틀이 없습니다.")) : null), failed("battles"));
    readStreakBoard().then(rows => { const mine = rows?.find(r => r.mine); set("tower", mine ? t("이번 달 최고 {0}연승, {1}위", [mine.wins, mine.place]) : t("이번 달 기록이 없습니다.")); }, failed("tower"));
    pushOnHere().then(on => set("alerts", on ? t("이 기기에서 켬") : t("이 기기에서 꺼짐")), failed("alerts"));
    return () => { on = false; };
  }, [account?.status, language]);
  if (!accountsEnabled()) return null;
  if (account === undefined) return <div className="more-group more-account" aria-hidden="true">
    <p className="t12 dim more-label">{t("내 계정")}</p>
    <div className="stack opens"><div className="pn row" data-wait="">{READING}</div></div>
  </div>;
  const chev = <Icon n="chevr" size={20} />;
  const line = key => (key in lines ? lines[key] || undefined : READING);
  if (!account) return <div className="more-group more-account">
    <p className="t12 dim more-label">{t("내 계정")}</p>
    <div className="stack opens"><Row title={t("구글 계정으로 로그인")} line={t("내 기록, 저장한 팀, 배틀을 계정에 둡니다.")} value={chev} onClick={() => signInWithGoogle("", `${window.location.origin}${window.location.pathname}?view=more`)} /></div>
  </div>;
  const linked = account.status === "approved" && account.player_id;
  const state = { approved: t("기록 연결됨"), pending: t("연결 확인 중"), rejected: t("연결 요청 거절됨") }[account.status] || t("기록 연결 전");
  return <div className="more-group more-account">
    <p className="t12 dim more-label">{t("내 계정")}</p>
    <div className="stack opens">
      <Row className={linked ? "inv" : ""} title={account.requested_name || t("이름 연결 전")} line={account.email ? t("Google 계정 {0}, {1}", [account.email, state]) : t("Google 계정, {0}", [state])} value={chev} onClick={() => go("records", { tab: "trainer", me: "1" })} />
      {linked && <Row title={t("내 기록")} line={t("우승, 준우승, 4강과 지난 대회")} value={chev} onClick={() => go("records", { trainer: account.requested_name })} />}
      <Row title={t("저장한 팀")} line={line("teams")} value={chev} onClick={() => go("builder")} />
      <Row title={t("내 배틀")} line={line("battles")} value={chev} onClick={() => go("battle", { tab: "mine" })} />
      {linked && <Row title={t("도전의 탑")} line={line("tower")} value={chev} onClick={() => go("battle", { tab: "streak" })} />}
      {/* signed in, 알림 stands here only, with its 새 알림 word (2026-11-23 audit, H-04: it stood twice) */}
      <Row title={t("알림")} line={line("alerts")} value={<>{fresh && <span className="t12 more-new">{t("새 알림")}</span>}{chev}</>} onClick={() => go("alerts")} />
    </div>
    <AccountKeys bare link={account.requested_name && account.status !== "rejected" ? account : null} />
  </div>;
}

export default function MorePage({ go, themePref, onTheme, contrast = false, onToggleContrast, admin, onAdmin, siteConfig }) {
  const cfg = resolveSiteConfig(siteConfig);
  const fresh = useNewAlerts();
  const account = useAccount();
  const own = accountsEnabled() && Boolean(account);
  const language = useLang();
  return (
    <section className="more">
      <h1 className="page-title">{t("더보기")}</h1>
      <MyAccount go={go} account={account} fresh={fresh} />
      {GROUPS().map(([group, label, items]) => (
        <div className="more-group" key={group}>
          <p className="t12 dim more-label">{label}</p>
          <div className="stack opens">
            {items.filter(([key]) => !(own && key === "alerts")).map(([key, text]) => <Row key={key} title={text} value={<>{key === "alerts" && fresh && <span className="t12 more-new">{t("새 알림")}</span>}<Icon n="chevr" size={20} /></>} onClick={() => go(key)} href={viewHref(key)} />)}
            {group === "league" && <a className="pn row" href={cfg.discordUrl} target="_blank" rel="noopener noreferrer">
              <span className="row-main"><b className="t15">{t("디스코드 참여")}</b></span><span className="row-value"><Icon n="ext" size={20} /></span>
            </a>}
          </div>
        </div>
      ))}
      <div className="more-side">
        <div className="more-group">
          <p className="t12 dim more-label">{t("설정")}</p>
          {/* Choice's radiogroup takes no name of its own (Board.jsx), so the group around it carries one */}
          <div role="group" aria-label={t("테마")}>
            <Choice name="theme" options={THEMES.map(([, label]) => label)} value={THEMES.find(([key]) => key === themePref)?.[1]} onChange={v => { const key = THEMES.find(([, label]) => label === v)?.[0]; if (key && key !== themePref) onTheme(key); }} />
          </div>
          {/* the site's language, each named in its own words (src/i18n/lang.js), beside the theme it no longer shares a menu with */}
          <div role="group" aria-label={t("언어")}>
            <Choice name="lang" options={LANGS.map(([, label]) => label)} value={LANGS.find(([key]) => key === language)?.[1]} onChange={v => { const key = LANGS.find(([, label]) => label === v)?.[0]; if (key && key !== language) setLang(key); }} />
          </div>
          <div className="stack">
            <button type="button" className="pn row switch-row" role="switch" aria-checked={contrast} onClick={onToggleContrast}>
              <span className="row-main"><b className="t15">{t("고대비")}</b></span>
              <span className={"sw" + (contrast ? " on" : "")} aria-hidden="true"><i /></span>
            </button>
          </div>
        </div>
        <div className="more-group">
          <div className="stack opens"><Row title={admin ? t("관리자 로그아웃") : t("관리자 로그인")} value={<Icon n={admin ? "logout" : "login"} size={20} />} onClick={onAdmin} /></div>
        </div>
      </div>
    </section>
  );
}
