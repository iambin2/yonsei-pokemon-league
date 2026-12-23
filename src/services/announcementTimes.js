import { isEventLinked } from "./eventName.js";

/* The times a notice's application must state (2026-11-03): when applications close (form.closesAt, a datetime) and, for a notice
   linked to an event, when it starts (eventDraft.startTime, or qualifierStartTime and finalStartTime for the champions series, as
   "HH:MM"). They live in the notice's data only; the event's held_on stays a date. */

const dayOf = s => {
  const n = String(s || "").match(/\d+/g);
  return n?.length >= 3 ? new Date(+n[0], +n[1] - 1, +n[2]) : null;
};

/* the labels of what an editor still has to fill before saving. A notice whose event is over edits freely. */
export function missingAnnouncementTimes(form, now = new Date()) {
  if (!form?.enabled) return [];
  const d = form.eventDraft || {};
  const champions = d.eventType === "champions";
  const last = dayOf(champions ? d.finalHeldOn || d.qualifierHeldOn || d.heldOn : d.heldOn);
  if (last && last < new Date(now.getFullYear(), now.getMonth(), now.getDate())) return [];
  const out = [];
  if (!form.closesAt) out.push("신청 마감 시각"); // i18n-keep: 관리자만 봄 (the notice editor)
  if (isEventLinked(form)) {
    if (champions) {
      if (!d.qualifierStartTime) out.push("선발전 시작 시각"); // i18n-keep: 관리자만 봄 (the notice editor)
      if (!d.finalStartTime) out.push("본선 시작 시각"); // i18n-keep: 관리자만 봄 (the notice editor)
    } else if (!d.startTime) out.push("시작 시각"); // i18n-keep: 관리자만 봄 (the notice editor)
  }
  return out;
}

/* party submission closes when the event starts (2026-11-03): the deadline is the event day with its start time, "YYYY-MM-DDTHH:MM" in
   Korean wall time like closesAt, or null while the start time is not written. The champions series has one for each of its two days. */
export const startAt = (day, time) => /^\d{4}-\d{2}-\d{2}/.test(String(day || "")) && /^\d{1,2}:\d{2}$/.test(String(time || ""))
  ? `${String(day).slice(0, 10)}T${String(time).padStart(5, "0")}` : null;
/* 예약 게시 (2026-11-22): publishAt(한국 시각, closesAt 과 같은 꼴)이 아직 오지 않은 공지는 방문자에게 보이지 않는다.
   시각이 되면 docs/db/handover_features.sql 의 10분 작업이 알림을 보낸다. */
export function isPublished(notice, now = new Date()) {
  if (!notice?.publishAt) return true;
  const at = new Date(notice.publishAt);
  return Number.isNaN(at.getTime()) || at <= now;
}

export function partyDeadlines(d = {}) {
  return d.eventType === "champions"
    ? [startAt(d.qualifierHeldOn ?? d.heldOn, d.qualifierStartTime), startAt(d.finalHeldOn, d.finalStartTime)]
    : [startAt(d.heldOn, d.startTime)];
}

/* whether a notice's form takes applications right now: on, and its closing time still ahead. A form with no closing time (written
   before the field existed) is not called open, so the board never lights an amber lamp it cannot end. */
export function applicationsOpen(form, now = new Date()) {
  if (!form?.enabled || !form.closesAt) return false;
  const at = new Date(form.closesAt);
  return !Number.isNaN(at.getTime()) && at > now;
}

/* the event a notice announces is over: the day after its last day has come (a series ends with its final) */
export function eventOver(form, now = new Date()) {
  const d = form?.eventDraft;
  const last = d && dayOf(d.eventType === "champions" ? d.finalHeldOn || d.qualifierHeldOn || d.heldOn : d.heldOn);
  return Boolean(last) && last < new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/* a notice's application has closed: its closing time has passed, or, for a notice written before that field existed, the event it
   announces is over (2026-12-23: 37회 파이컵 and 7회 라이트 still opened a form weeks after they were played) */
export function applicationsClosed(form, now = new Date()) {
  if (!form) return false;
  const at = form.closesAt ? new Date(form.closesAt) : null;
  return at && !Number.isNaN(at.getTime()) ? at <= now : eventOver(form, now);
}
