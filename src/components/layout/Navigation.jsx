import React, { useSyncExternalStore } from "react";
import Icon from "../common/Icon.jsx";
import { follow } from "../common/Board.jsx";
import { viewHref } from "../../services/appRouting.js";
import { liveRow, t } from "../../i18n/t.js";

/* 폰은 화면 아래 탭 바 다섯 칸, 데스크톱은 상단 바에 같은 다섯. 더보기에는 나머지 화면. */
export const TABS = [liveRow("home",()=>t("홈"),"home"),liveRow("news",()=>t("공지"),"news"),liveRow("bracket",()=>t("대진표"),"bracket"),liveRow("records",()=>t("기록||Records"),"records"),liveRow("more",()=>t("더보기"),"more")];
export const MORE_ITEMS = [liveRow("titles",()=>t("칭호")),liveRow("champions",()=>t("명예의 전당")),liveRow("alerts",()=>t("알림")),liveRow("board",()=>t("게시판")),liveRow("builder",()=>t("팀 빌더")),liveRow("battle",()=>t("배틀")),liveRow("calc",()=>t("계산기")),liveRow("about",()=>t("소개"))];
/* 탭 제목에 쓰는 화면 이름. 홈은 빠져서 기본 제목을 쓴다. */
export const NAV_ITEMS = [...TABS, ...MORE_ITEMS].filter(([k]) => k !== "home" && k !== "more");
export const tabOf = (view, wide = false) => TABS.some(([k]) => k === view) || (wide && MORE_ITEMS.some(([k]) => k === view)) ? view : MORE_ITEMS.some(([k]) => k === view) ? "more" : null;

/* 넓은 데스크톱(1200px 이상)은 더보기 없이 모든 화면을 상단 바에 바로 놓는다. 관리자 로그인은 바닥글의 문(모든 폭)과 더보기에 선다. */
const WIDE = "(min-width: 1200px)";
const wideNow = () => typeof window !== "undefined" && Boolean(window.matchMedia?.(WIDE).matches);
const onWide = fn => { const m = typeof window !== "undefined" && window.matchMedia?.(WIDE); m?.addEventListener("change", fn); return () => m?.removeEventListener("change", fn); };
export const useWideNav = () => useSyncExternalStore(onWide, wideNow, () => false);
/* the desktop top bar holds all twelve on one line: where English and Japanese run long, the bar takes the shorter word players use
   ("||top bar" keys; Korean reads as before), and the page itself keeps its full name */
const SHORT = { news: () => t("공지||top bar"), bracket: () => t("대진표||top bar"), champions: () => t("명예의 전당||top bar"), builder: () => t("팀 빌더||top bar"), calc: () => t("계산기||top bar") };
export const WIDE_TABS = [...TABS.filter(([k]) => k !== "more"), ...MORE_ITEMS].map(row => (SHORT[row[0]] ? liveRow(row[0], SHORT[row[0]], ...row.slice(2)) : row));

/* 더보기 안의 화면에 있을 때는 더보기 칸이 선택 표시를 받지만, 페이지 자체는 아니므로 aria-current 는 달지 않는다. */
/* 더보기는 이제 페이지다: 더보기 안의 화면(칭호 등)에 있을 때는 선택 표시만 받고, 더보기 페이지에서는 그 페이지다. */
export const current = (cur, key, view) => cur !== key ? {} : key === "more" && view !== "more" ? { "data-current": "" } : { "aria-current": "page" };

/* 고른 칸은 켜진 글자(700)와 윗변의 2px 선. 선은 미끄러지지 않고 그 자리에서 켜진다. */
export default function TabBar({ view, onNavigate, live = null }) {
  const cur = tabOf(view);
  return (
    <nav className="tabbar" aria-label={t("주요 메뉴")}>
      {TABS.map(([key, label, ic]) => {
        const lit = key === "bracket" && live;
        return <a key={key} href={viewHref(key)} className="tab" data-tab={key} {...current(cur, key, view)}
          onClick={follow(() => onNavigate(key))} aria-label={lit ? t("{0}, 진행 중", [label]) : undefined}>
          <Icon n={ic} size={24} />
          {lit && <i className="lamp sig tab-lamp" aria-hidden="true" />}
          <span>{label}</span>
        </a>;
      })}
    </nav>
  );
}
