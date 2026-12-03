import { lang } from "../i18n/lang.js";
import { t } from "../i18n/t.js";

// 공지 알림 버튼의 상태. ready: 켜고 끌 수 있다, install: iOS라 홈 화면에 추가해야 한다,
// unsupported: 앱 안의 브라우저처럼 푸시가 없는 곳이라 이유를 알려 준다, none: Supabase가 없어 보이지 않는다.
// iOS는 홈 화면에 추가한 앱에서만 PushManager가 생긴다.
export function pushMode({ connected, hasPush, ios, standalone }) {
  if (!connected) return "none";
  if (hasPush) return "ready";
  return ios && !standalone ? "install" : "unsupported";
}

// 구 GitHub Pages 도메인(iambin2.github.io)에서는 푸시 구독을 받지 않는다(커스텀 도메인 이전 뒤 중복 알림 방지).
export function isLegacyPushOrigin(origin) {
  if (!origin) return false;
  try { return new URL(origin).hostname.endsWith(".github.io"); }
  catch { return false; }
}

/* 알림 종류(docs/PUSH.md), 알림 화면의 판에 이 차례로 선다. personal: 구글 계정에 이어진 기기에만 오는 것. group: 판의 칸 아래 회색 줄.
   이름은 docs/db/push_kinds.sql 의 push_subscriptions_kinds 와 같아야 한다(tests/announcementPushPolicy.test.mjs). */
// label and group read the language when they are drawn
const kindOf = (kind, label, group, personal) => ({ kind, get label() { return label(); }, get group() { return group(); }, ...(personal ? { personal } : {}) });
export const PUSH_KINDS = [
  kindOf("notice", () => t("공지"), () => t("리그")),
  kindOf("schedule", () => t("대회 일정"), () => t("리그")),
  kindOf("match", () => t("내 경기"), () => t("리그"), true),
  kindOf("board", () => t("게시판 새 글"), () => t("게시판")),
  kindOf("reply", () => t("내 글의 댓글"), () => t("게시판"), true),
  kindOf("tower", () => t("도전의 탑 순위"), () => t("도전의 탑"), true),
  kindOf("record", () => t("도전의 탑 신기록"), () => t("도전의 탑")),
];
export const kindLabel = kind => PUSH_KINDS.find(k => k.kind === kind)?.label ?? "";

// one kind switched: the list the server keeps, in this order
export const toggleKind = (kinds, kind) => PUSH_KINDS.map(k => k.kind).filter(k => (k === kind) !== kinds.includes(k));

/* 받은 알림(docs/db/push_inbox.sql)을 한국 시각의 날짜로 묶는다: [{ day: "오늘" | "11월 18일", items: [{ ...item, time: "오전 1:12" }] }].
   seenAt(ISO) 뒤에 온 것은 unread. */
const DAY = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" });
// the clock in the reader's language: 오전 1:12, 1:12 AM, 午前1:12
const LOCALE = { ko: "ko-KR", en: "en-US", ja: "ja-JP" };
const timeOf = at => new Intl.DateTimeFormat(LOCALE[lang()] || "ko-KR", { timeZone: "Asia/Seoul", hour: "numeric", minute: "2-digit", ...(lang() === "ja" ? { hourCycle: "h12" } : {}) }).format(at);
const dayOf = date => { const p = Object.fromEntries(DAY.formatToParts(date).map(x => [x.type, x.value])); return [p.month, p.day]; };
export function inboxDays(items, now = new Date(), seenAt = null) {
  const today = dayOf(now).join(), seen = seenAt ? Date.parse(seenAt) : -Infinity, days = [];
  for (const item of items) {
    const at = new Date(item.created_at), md = dayOf(at), day = md.join() === today ? t("오늘") : t("{0}월 {1}일", md);
    if (days.at(-1)?.day !== day) days.push({ day, items: [] });
    days.at(-1).items.push({ ...item, time: timeOf(at), unread: at.getTime() > seen });
  }
  return days;
}
export const unreadCount = (items, seenAt) => items.filter(item => Date.parse(item.created_at) > (seenAt ? Date.parse(seenAt) : -Infinity)).length;
