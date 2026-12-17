/* 사이트의 모든 날짜는 이 한 곳에서 같은 표기로 바뀐다.
   올해: "10월 4일 (일)", 다른 해: "2025년 10월 4일 (토)", 달까지만: "2026년 8월", 시각이 있으면 뒤에 "오후 4:00".
   받는 값: "2026-10-04", "2026.10.04", "2026.08", "2024년 11월", ISO 시각("2026-10-04T07:00:00Z")과 Date. */
import { lang as siteLang } from "../i18n/lang.js";

/* each language says the same parts its own way (2026-12-01, the site in English and Japanese): English "Oct 4 (Sun)", "Oct 4, 2025
   (Sat)", "Aug 2026", "4:00 PM"; Japanese "10月4日(日)", "2025年10月4日(土)", "2026年8月", "午後4:00". */
const WEEKDAYS = {
  ko: ["일", "월", "화", "수", "목", "금", "토"], // i18n-keep: the Korean way of saying a date
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  ja: ["日", "月", "火", "水", "木", "金", "土"],
};
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SAY = {
  ko: { year: y => `${y}년`, month: (y, m) => `${y}년 ${m}월`, day: (y, m, d, w, thisYear) => `${thisYear ? "" : `${y}년 `}${m}월 ${d}일 (${w})`, // i18n-keep: the Korean way of saying a date
    clock: (h, mm) => `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${mm}`, join: (day, clock) => `${day} ${clock}` }, // i18n-keep: the Korean way of saying a date
  en: { year: y => String(y), month: (y, m) => `${MONTHS_EN[m - 1]} ${y}`, day: (y, m, d, w, thisYear) => `${MONTHS_EN[m - 1]} ${d}${thisYear ? "" : `, ${y}`} (${w})`,
    clock: (h, mm) => `${h % 12 || 12}:${mm} ${h < 12 ? "AM" : "PM"}`, join: (day, clock) => `${day} ${clock}` },
  ja: { year: y => `${y}年`, month: (y, m) => `${y}年${m}月`, day: (y, m, d, w, thisYear) => `${thisYear ? "" : `${y}年`}${m}月${d}日(${w})`,
    clock: (h, mm) => `${h < 12 ? "午前" : "午後"}${h % 12 || 12}:${mm}`, join: (day, clock) => `${day} ${clock}` },
};
const known = l => (SAY[l] ? l : "ko");

function parts(value) {
  if (value instanceof Date || /T\d{2}:\d{2}/.test(String(value ?? ""))) {
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), min: d.getMinutes() };
  }
  const n = String(value ?? "").match(/\d+/g);
  if (!n || n[0].length !== 4) return null;
  const [y, m, d, h, min] = n.map(Number);
  if (!m || m > 12) return { y };
  return { y, m, d: d && d <= 31 ? d : null, h: n.length >= 5 ? h : null, min: n.length >= 5 ? min : null };
}

export function formatDate(value, { now = new Date(), time = false, lang = siteLang() } = {}) {
  const p = parts(value);
  if (!p) return "";
  const say = SAY[known(lang)];
  if (!p.m) return say.year(p.y);
  if (!p.d) return say.month(p.y, p.m);
  const weekday = WEEKDAYS[known(lang)][new Date(p.y, p.m - 1, p.d).getDay()];
  const day = say.day(p.y, p.m, p.d, weekday, p.y === now.getFullYear());
  if (!time || p.h == null) return day;
  return say.join(day, say.clock(p.h, String(p.min).padStart(2, "0")));
}

// Japanese sets a weekday beside a date in brackets (11.22 (日)); a lone 日 reads as "day"
const weekdayAside = (l, w) => (l === "ja" ? `(${w})` : w);

/* 좁은 줄의 날짜(DESIGN.md "Numbers, dates, time"): 숫자와 점(11.07), 그 옆에 흐린 요일, 시각이 있으면 시계판의 13:00. 일까지 없으면 null. */
export function dotDate(value, lang = siteLang()) {
  const p = parts(value);
  if (!p?.d) return null;
  const two = n => String(n).padStart(2, "0");
  return { day: `${two(p.m)}.${two(p.d)}`, weekday: weekdayAside(known(lang), WEEKDAYS[known(lang)][new Date(p.y, p.m - 1, p.d).getDay()]), clock: p.h == null ? "" : `${two(p.h)}:${two(p.min)}` };
}

const DAY_MS = 86400000;
/* 그날 0시까지 남은 날(D-day). 일까지 없으면 null. */
export function daysUntil(raw, now = new Date()) {
  const n = String(raw || "").match(/\d+/g);
  if (!n || n.length < 3) return null;
  const day = new Date(+n[0], +n[1] - 1, +n[2]);
  if (Number.isNaN(day.getTime())) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((day - today) / DAY_MS);
}
