import React, { useEffect, useMemo, useState } from "react";
import Fig from "../../components/common/Fig.jsx";
import Empty from "../../components/common/Empty.jsx";
import Loader from "../../components/common/Loader.jsx";
import ErrorNote from "../../components/common/ErrorNote.jsx";
import { Chips, Counter, SpecRow } from "../../components/common/Board.jsx";
import { createBattleReader } from "../../services/battleLog.js";
import { formatWord, isDoubles, runGames } from "../../services/battleService.js";
import { listLiveBoards } from "../../services/battleWatch.js";
import { listNormalizedBracketRuntimes } from "../../services/normalizedCompetitionService.js";
import { freshRead } from "../../services/readCache.js";
import { matchStage } from "../../services/recordsAnalytics.js";
import { gameWords, runTrack } from "../../services/streak.js";
import { Roster, rosterSaid, sceneOf } from "./Stage.jsx";
import { trainerName } from "../../i18n/lang.js";
import { sep, t } from "../../i18n/t.js";

/* 중계 (DESIGN.md "Battle", 중계, 2026-11-07): every battle being played now, on a page of its own beside 방 목록. A match is shown,
   not listed: each is the arena's own frame without its stage, a head (the amber lamp, what it is, the turn) over the two strips,
   the foe's side on top and the first player's under it, each Pokémon on its floor lit as the strips light it (out lit, bench dim,
   not shown yet muted, fainted grey). The official matches come first, then the 연승 도전 games, then friendly battles; the first
   official match leads, across the page. The list is read again every 15 seconds while the page is in view, as 방 목록 is. */
const KINDS = () => [["all", t("전체")], ["official", t("공식")], ["streak", t("도전의 탑")], ["friendly", t("친선")]];
const FORMATS = () => [["all", t("전체")], ["singles", t("싱글")], ["doubles", t("더블")]];
const ORDER = { official: 0, streak: 1, friendly: 2 };
const KIND_WORD = () => ({ official: t("공식 경기"), streak: t("도전의 탑"), friendly: t("친선") });

// [rows, again]: rows null until the first read, false when it failed (a list once read stays through a later failed read)
export function useLiveBoards(wanted = true) {
  const [rows, setRows] = useState(null);
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    if (!wanted) return undefined;
    let on = true;
    const read = () => listLiveBoards().then(r => on && setRows(r), () => on && setRows(r => (Array.isArray(r) ? r : false)));
    read();
    const onVis = () => { if (document.visibilityState === "visible") read(); };
    document.addEventListener("visibilitychange", onVis);
    const t = setInterval(() => { if (document.visibilityState === "visible") read(); }, 15000);
    return () => { on = false; document.removeEventListener("visibilitychange", onVis); clearInterval(t); };
  }, [wanted, asked]);
  return [rows, () => { setRows(null); setAsked(n => n + 1); }];
}

// the two sides as the strips show them, read from the public log (no hidden set reaches it)
export function sidesOf(res, row) {
  const reader = createBattleReader({ text: res.text, moves: res.detail.moves, pokedex: res.detail.pokedex, trainerName, perspective: "p1" });
  for (const line of String(row.spectator_log || "").split("\n")) { try { reader.read(line); } catch { /* a line it cannot read is left out */ } }
  const scene = sceneOf(reader.state);
  const side = id => scene[id].roster.map(m => ({
    species: m.species, status: m.status,
    light: m.fainted ? "off" : m.out ? "lit" : !m.seen ? "mute" : "dim",
    share: m.fainted ? 0 : !m.seen ? null : m.maxhp ? m.hp / m.maxhp : 1,
  }));
  return { p1: side("p1"), p2: side("p2"), turn: scene.turn || row.turn || 0 };
}

/* what each match is, for its head's grey line: an official match's event and round (the bracket as the brackets page reads it), a
   run's game (its place among the run's games, runGames). Read only when such a match is on the list; a read that fails leaves the
   line with the format alone. */
export function useLabels(rows) {
  const [labels, setLabels] = useState({});
  const official = (rows || []).filter(r => r.kind === "official").map(r => r.id).join();
  const streak = (rows || []).filter(r => r.kind === "streak").map(r => r.id).join();
  useEffect(() => {
    let on = true;
    const said = {};
    Promise.all([
      official && freshRead("brackets", listNormalizedBracketRuntimes).then(list => {
        for (const r of rows.filter(x => x.kind === "official")) {
          const b = (list || []).map(x => x.bracket).find(x => x?.eventId === r.event_id);
          const stage = b && matchStage(b, r.source_node_key);
          if (b) said[r.id] = [b.name, stage].filter(Boolean).join(" ");
        }
      }),
      // the month's board names only each account's best run, so a run below it went unnamed: a run is named by its own games
      streak && Promise.all(rows.filter(x => x.kind === "streak" && x.run_id).map(r => runGames(r.run_id).then(games => {
        const game = runTrack(games).find(g => g.id === r.id);
        if (game) said[r.id] = gameWords(game.at);
      }))),
    ].map(p => Promise.resolve(p).catch(() => null))).then(() => { if (on) setLabels(said); });
    return () => { on = false; };
  }, [official, streak]);
  return labels;
}
const context = (row, label) => [label, formatWord(row.format_id)].filter(Boolean).join(sep());

export function LiveCard({ res, row, label, lead = false, onOpen }) {
  const { p1, p2, turn } = useMemo(() => sidesOf(res, row), [res, row]);
  const strip = (name, list, foe) => <div className={"bt-strip" + (foe ? " foe" : " own")}>
    <span className="bt-strip-row"><b className="bt-trainer">{name}</b><Roster list={list} slots={6} label={t("{0}의 파티, {1}", [name, rosterSaid(res, list)])} /></span>
  </div>;
  return <button type="button" className={"bt-arena bt-live" + (lead ? " bt-live-lead" : "")} onClick={() => onOpen(row.id)}
    aria-label={t("{0} {1} 대 {2}, {3}턴, 관전", [KIND_WORD()[row.kind] || "", trainerName(row.p1_name), trainerName(row.p2_name), turn])}>
    <span className="bt-live-head">
      <i className="lamp sig" aria-hidden="true" />
      <span className="bt-live-say"><b>{KIND_WORD()[row.kind] || t("친선")}</b><span>{context(row, label)}</span></span>
      {turn > 0 && <span className="bt-win"><Fig value={String(Math.min(99, turn))} h={32} label={t("{0}턴", [turn])} /><span className="bt-win-unit" aria-hidden="true">{t("턴||turn unit", [turn])}</span></span>}
    </span>
    {strip(trainerName(row.p2_name), p2, true)}
    {strip(trainerName(row.p1_name), p1, false)}
  </button>;
}

export function LiveHall({ res, rows, onOpen, onRetry }) {
  const [kind, setKind] = useState("all");
  const [format, setFormat] = useState("all");
  const all = [...(rows || [])].sort((a, b) => (ORDER[a.kind] ?? 3) - (ORDER[b.kind] ?? 3) || Date.parse(b.updated_at) - Date.parse(a.updated_at));
  const list = all.filter(r => (kind === "all" || r.kind === kind) && (format === "all" || (format === "doubles") === isDoubles(r.format_id)));
  const count = n => (rows ? String(n) : null);
  const labels = useLabels(rows);
  if (rows === false) return <ErrorNote action={t("다시 불러오기")} onRetry={onRetry}>{t("관전할 배틀을 불러오지 못했습니다.")}</ErrorNote>;
  if (rows && !rows.length) return <Empty title={t("지금 진행 중인 배틀이 없습니다.")} />;
  return <>
    <div className="stack bt-hall-counts">
      <Counter label={t("진행 중")} value={count(all.length)} lamp={all.length > 0 ? "sig" : false} />
      <Counter label={t("공식 경기||count label")} value={count(all.filter(r => r.kind === "official").length)} />
    </div>
    <SpecRow label={t("도전의 탑")} value={rows ? String(all.filter(r => r.kind === "streak").length) : "-"} />
    <div className="bt-hall-filters">
      {[[t("종류"), kind, setKind, KINDS()], [t("형식"), format, setFormat, FORMATS()]].map(([label, value, set, options]) =>
        <span key={label} className="bt-hall-filter"><span className="t12 dim" aria-hidden="true">{label}</span><Chips value={value} onChange={set} label={label} options={options} /></span>)}
    </div>
    {!rows ? <Loader />
      : !list.length ? <Empty title={t("조건에 맞는 배틀이 없습니다.")} />
      : <div className="stack bt-live-list">
        {list.map((r, i) => <LiveCard key={r.id} res={res} row={r} label={labels[r.id]} lead={i === 0 && r.kind === "official"} onOpen={onOpen} />)}
      </div>}
  </>;
}
