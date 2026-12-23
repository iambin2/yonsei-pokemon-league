/* 대회마다의 우승자와 그 파티: 대진표 목록, 공지, 기록의 대회 탭이 함께 쓴다. 기록 사본(buildNormalizedRecordsProjection)의
   archives 를 읽기만 하므로, 파티는 그 사본이 이미 거른 대로(공개된 대회만) 온다. 팀전은 팀원마다 첫 포켓몬 하나다.
   parties 는 개인전에서 파티를 낸 모두의 여섯(이름 → 파티)이다: 경기 시트가 두 사람의 여섯을 보인다. */
export function eventWinners(archives) {
  const out = new Map();
  for (const a of archives || []) {
    if (!a?.win) continue;
    const pick = roster => (roster?.spriteNames || []).map((sprite, i) => ({ name: roster.pokemon?.[i] || "", sprite })).filter(m => m.sprite);
    const party = a.team
      ? (a.teamParticipants || []).filter(p => p.placement === "win").map(p => pick(p.roster)[0]).filter(Boolean)
      : pick(a.partyPreviews?.win?.[0]);
    const parties = new Map(a.team ? [] : (a.rosters || []).map(r => [r.owner, pick(r).slice(0, 6)]).filter(([owner, six]) => owner && six.length));
    out.set(a.eventId || a.id, { name: a.win, team: Boolean(a.team), date: a.date || "", event: a.eventName || a.name || "", division: a.division || "", round: a.round || "", party: party.slice(0, 6), parties });
  }
  return out;
}

/* 한 공지가 함께 받은 리그들(같은 날, 같은 회차)의 결과. 마스터가 앞이다 */
export function eventGroup(won, eventId) {
  const own = won?.get(eventId);
  if (!own) return [];
  return [...won].filter(([, w]) => w === own || (own.division && w.division && w.date === own.date && w.round === own.round))
    .map(([id, w]) => ({ eventId: id, ...w })).sort((a, b) => (b.division === "master") - (a.division === "master"));
}
/* 가장 최근에 끝난 대회의 한 묶음 */
export const lastGroup = won => {
  const latest = [...(won || [])].reduce((a, b) => (!a || b[1].date > a[1].date ? b : a), null);
  return latest ? eventGroup(won, latest[0]) : [];
};
/* 대회 이름에서 묶음이 함께 부를 이름과 나머지: 39회 파이컵 마스터 리그 리전 더블배틀 → [39회 파이컵, 리전 더블배틀] */
export function eventTitle(name) {
  const bare = String(name || "").replace(/\s*(마스터|루키) ?리그/, ""); // i18n-keep: 저장된 대회 이름의 낱말
  const m = bare.match(/^(\d+회 파이컵(?: 라이트)?)\s*(.*)$/); // i18n-keep: 저장된 대회 이름의 낱말
  return m ? [m[1], m[2]] : [bare, ""];
}

/* 이맘때: 지난 해 같은 달에 우승한 이들 가운데 오늘의 한 사람. 날마다 다음 사람으로 넘어가고, 그런 기록이 없는 달은 null */
export const winDates = won => [...(won || new Map()).values()].filter(w => !w.team && w.date).map(w => ({ date: w.date, name: w.name }));
export function thisMonthBefore(list, now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth() + 1;
  const past = (list || []).map(w => ({ name: w.name, year: +w.date.slice(0, 4), month: +w.date.slice(5, 7) }))
    .filter(w => w.name && w.month === m && w.year && w.year < y).sort((a, b) => a.year - b.year || a.name.localeCompare(b.name));
  return past.length ? past[(now.getDate() - 1) % past.length] : null;
}
