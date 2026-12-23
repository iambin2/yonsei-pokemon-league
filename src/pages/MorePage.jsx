import React, { useEffect, useState } from "react";
import { THEMES } from "../components/layout/themes.js";
import { Choice, Mon, Row, SwitchRow } from "../components/common/Board.jsx";
import Icon from "../components/common/Icon.jsx";
import { resolveSiteConfig } from "../services/siteConfig.js";
import { alertsSeenAt, readInbox, readPushKinds } from "../services/announcementPush.js";
import { PUSH_KINDS, unreadCount } from "../services/announcementPushPolicy.js";
import { viewHref } from "../services/appRouting.js";
import { useChampions } from "../components/common/useChampions.js";
import { useCommunityList } from "../components/common/useCommunityList.js";
import { usePostMon } from "../components/common/usePostMon.js";
import { FREE_BOARD_KEY } from "../services/communityStore.js";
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
   그 아래에 설정(테마)과 관리자 로그인을 둔다. 자주 쓰는 함께하기가 먼저이고, 줄마다 그 뒤에 무엇이 있는지(가장 새 글, 현 챔피언)를 회색 줄로 말한다. 새 알림이 있으면 그 말이 켜진다. 줄은 64, 오른쪽 끝에 → 또는 바깥으로 나가는 표시. */
// read as drawn, in the site's language; the first of each group is its key
const GROUPS = () => [
  ["together", t("함께하기"), [["battle", t("배틀"), t("컴퓨터, 친구, 도전의 탑")], ["board", t("게시판")], ["builder", t("팀 빌더"), t("파티를 짜고 대회에 제출")], ["calc", t("계산기"), t("대미지, 스피드, 상성")], ["alerts", t("알림"), t("공지와 내 경기를 이 기기로")]]],
  ["records", t("기록||Records"), [["champions", t("명예의 전당")], ["titles", t("칭호"), t("챔피언, 타입, 지방, 파트너")]]],
  ["league", t("리그"), [["about", t("소개"), t("리그의 역사와 참가하는 방법")], ["privacy", t("개인정보처리방침")]]],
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

export default function MorePage({ data, go, themePref, onTheme, contrast = false, onToggleContrast, admin, onAdmin, siteConfig }) {
  const cfg = resolveSiteConfig(siteConfig);
  const fresh = useNewAlerts();
  const account = useAccount();
  const own = accountsEnabled() && Boolean(account);
  const language = useLang();
  // the doors say what stands behind them today: the newest post, the reigning champion and the Pokémon that opened the party
  const reigning = useChampions(data, admin)[0];
  const { posts } = useCommunityList(FREE_BOARD_KEY);
  const newest = [...(posts || [])].sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))[0];
  const monOf = usePostMon();
  const [climber, setClimber] = useState(null);
  useEffect(() => { let on = true; readStreakBoard().then(rows => on && setClimber(rows?.[0] || null), () => {}); return () => { on = false; }; }, []);
  const pictures = { board: monOf(newest), champions: reigning?.party[0]?.img };
  const today = { ...(climber && { battle: t("이번 달 도전의 탑 1위 {0}, {1}연승", [climber.trainer_name, climber.wins]) }), board: newest && (newest.title || newest.body || "").slice(0, 60), champions: reigning && `${reigning.label} ${reigning.name}` };
  return (
    <section className="more">
      <h1 className="page-title">{t("더보기")}</h1>
      <MyAccount go={go} account={account} fresh={fresh} />
      {GROUPS().map(([group, label, items]) => (
        <div className="more-group" key={group}>
          <p className="t12 dim more-label">{label}</p>
          <div className="stack opens">
            {items.filter(([key]) => !(own && key === "alerts")).map(([key, text, about]) => <Row key={key} title={text} line={today[key] || about || (key in today ? READING : undefined)}
              value={<>{pictures[key] && <span className="stand row-mon" aria-hidden="true"><i className="floor" /><Mon src={pictures[key]} small /></span>}{key === "alerts" && fresh && <span className="t12 more-new">{t("새 알림")}</span>}<Icon n="chevr" size={20} /></>} onClick={() => go(key)} href={viewHref(key)} />)}
            {group === "league" && <Row title={t("디스코드 참여")} value={<Icon n="ext" size={20} />} href={cfg.discordUrl} target="_blank" rel="noopener noreferrer" />}
          </div>
        </div>
      ))}
      <div className="more-side">
        <div className="more-group">
          <p className="t12 dim more-label">{t("설정")}</p>
          <Choice name="theme" ariaLabel={t("테마")} options={THEMES.map(([key, label]) => [key, label])} value={themePref} onChange={key => { if (key !== themePref) onTheme(key); }} />
          {/* the site's language, each named in its own words (src/i18n/lang.js), beside the theme it no longer shares a menu with */}
          <Choice name="lang" ariaLabel={t("언어")} options={LANGS.map(([key, label]) => [key, label])} value={language} onChange={key => { if (key !== language) setLang(key); }} />
          <div className="stack">
            <SwitchRow label={t("고대비")} checked={contrast} onChange={onToggleContrast} />
          </div>
        </div>
        <div className="more-group">
          <div className="stack opens"><Row title={admin ? t("관리자 로그아웃") : t("관리자 로그인")} value={<Icon n={admin ? "logout" : "login"} size={20} />} onClick={onAdmin} /></div>
        </div>
      </div>
    </section>
  );
}
