import React, { useEffect, useMemo, useState } from "react";
import ShareHere from "../components/ShareHere.jsx";
import { Dropdown, Empty, ErrorNote, FoldOut, FormError, Icon, ListSearch, Loader, Modal, Pager, StandTable, siteConfirm, sitePrompt } from "../components/index.js";
import { BackLink, Bar, Chips, Counter, Mon, Row, SectionHead, Six, TabsLine, TypeMark, useArrival } from "../components/common/Board.jsx";
import TeamSheet, { rosterSheet, useTeamDisplay } from "../components/common/TeamSheet.jsx";
import { buildRecordsSnapshot, displayRecordMeta, displayTeamName, myMatchRecord } from "../services/recordsAnalytics.js";
import { formatDate } from "../services/dateFormat.js";
import { replaceQueryParams, useQueryTab } from "../components/common/useQueryState.js";
import { useStood } from "../components/common/useStood.js";
import { uid } from "../services/textId.js";
import { buildNormalizedRecordsProjection } from "../services/normalizedRecordsProjection.js";
import { ALIGNMENTS, STAT_KEYS, STAT_LABELS, TYPE_KO, abilityName, dexRecord, itemName, moveName, natureName, spriteUrl } from "../services/teamBuilderCore.js";
import { findRecordsPokemon, loadRecordsPokemonDirectory } from "../services/recordsPokemon.js";
import { buildHallOfFameArtworkLookup, championOfLabel, generationWord, legacyPokemonNamer, resolveHallOfFameArtwork } from "../services/hallOfFamePresentation.js";
import { freshRead, peekRead } from "../services/readCache.js";
import { buildIndividualPartyPreviewRows, buildTeamPartyPreviewRows, pokemonSamples, sampleUsage, trainerLeague } from "../services/recordsPresentation.js";
import {
  fetchNormalizedRecordsSnapshot,
  normalizedRecordsReadEnabled,
} from "../services/normalizedRecordsService.js";
import { syncTournamentRounds } from "../services/recordSync.js";
import { leagueName, leagueTitle, recordRoundTitle } from "../services/eventName.js";
import { getIndividualPlacementPointPolicy } from "../services/bracketRankingAwardSnapshot.js";
import { displaySeasonLabel, generationNumberFromLegacyLabel, generationText } from "../services/seasonLabel.js";
import { TrainerTitles } from "../components/TitleFaces.jsx";
import Button from "../components/common/Button.jsx";
import LinkRequests from "../components/LinkRequests.jsx";
import { popHandlers } from "../components/layout/history.js";
import Fig from "../components/common/Fig.jsx";
import { battleHref, endedByLine, handoverReady, listOfficialBattleLogs, listPlayerBattles } from "../services/battleService.js";
import { mergePlayers, renameInSiteData, renamePlayer } from "../services/playerRename.js";
import { db as normalizedDb, listPublicMatchPicks } from "../services/normalizedCompetitionService.js";
import Field from "../components/common/Field.jsx";
import { addPickUsage, battleUsage, toID as battleId } from "../services/battleLog.js";
import { GoogleMark } from "../components/layout/SiteHeader.jsx";
import { VISITOR_EVENT, accountsKnown, accountsReady, myPlayerLink, requestPlayerLink, signInWithGoogle, takePendingLink, visitorSignedIn } from "../services/visitorAuth.js";
import { useItemTitle } from "../components/layout/title.js";
import { useMe } from "../components/common/useMe.js";
import AccountKeys from "../components/AccountKeys.jsx";
import { liveRow, rich, sep, t } from "../i18n/t.js";
import { useLang } from "../i18n/useLang.js";

/* 사이트 배틀로 치른 공식 경기(DESIGN.md "Battle"): 트레이너의 배틀 이력과 포켓몬의 실제 선출, 선봉, 승률.
   게임으로 치른 경기는 운영진이 남긴 선출(match_picks)로 선출과 승률에 더한다. 둘 다 한 번만 읽어 둔다. */
let officialUsage = null;
const loadOfficialUsage = () => (officialUsage ||= Promise.all([
  listOfficialBattleLogs().then(battleUsage, () => new Map()),
  listPublicMatchPicks().catch(() => ({ picks: [], winners: new Map() })),
]).then(([usage, { picks, winners }]) => addPickUsage(usage, picks, winners)));

function TrainerBattles({ playerIds, go }) {
  const [rows, setRows] = useState(null);
  const key = playerIds.join(",");
  useEffect(() => { let on = true; listPlayerBattles(playerIds).then(list => { if (on) setRows(list); }); return () => { on = false; }; }, [key]);
  if (!rows?.length) return null;
  return <section className="rc-sec" aria-labelledby="rc-battle-h">
    <SectionHead id="rc-battle-h" title={t("공식 배틀 {0}판", [rows.length])} />
    <div className="stack">
      {rows.map(b => {
        const mine = playerIds.includes(b.p1_player_id) ? "p1" : "p2";
        const won = b.winner === mine;
        const result = b.winner === "tie" ? t("무승부") : won ? t("승리") : t("패배");
        return <Row key={b.id} title={t("상대 {0}", [mine === "p1" ? b.p2_name : b.p1_name])}
          line={[formatDate(b.updated_at), t("{0}턴||turns", [b.turn]), endedByLine(b)].filter(Boolean).join(sep())}
          value={<span className={"rc-place t12" + (won ? " inv" : " dim")}>{result}</span>}
          label={t("상대 {0}, {1}, 리플레이 보기", [mine === "p1" ? b.p2_name : b.p1_name, result])}
          onClick={() => { if (go) go("battle", { battle: b.id }); else window.location.search = battleHref(b.id); }} />;
      })}
    </div>
  </section>;
}

// a Pokémon's official battles: counted under the form it is sent out as, so a Mega counts with its base form
function useBattleUsage(dex) {
  const [usage, setUsage] = useState(null);
  useEffect(() => { let on = true; loadOfficialUsage().then(map => { if (on) setUsage(map); }); return () => { on = false; }; }, []);
  if (!usage || !dex) return null;
  const ids = [battleId(dex.name), dex.baseSpecies && /mega/i.test(dex.forme || "") ? battleId(dex.baseSpecies) : null].filter(Boolean);
  return ids.map(id => usage.get(id)).find(Boolean) || null;
}

/* uid imported from ../services/textId.js */

const placementLabel = (p, team = false) => {
  if (p === "win") return team ? t("팀 우승") : t("우승");
  if (p === "ru") return team ? t("팀 준우승") : t("준우승");
  if (p === "sf") return team ? t("팀 4강") : t("4강");
  return t("참가||Entered");
};

const compareHistoryRecency = (a, b) => {
  const aApplied = String(a?.recordAppliedAt || "");
  const bApplied = String(b?.recordAppliedAt || "");

  // recordAppliedAt is authoritative for normalized records. Legacy rows do
  // not have that field, so compare them by their display date instead of
  // permanently pushing them below every normalized result.
  if (
    a?.source === "normalized" &&
    b?.source === "normalized" &&
    aApplied &&
    bApplied &&
    aApplied !== bApplied
  ) {
    return aApplied < bApplied ? 1 : -1;
  }

  const aDate = String(a?.date || "");
  const bDate = String(b?.date || "");
  if (aDate !== bDate) return aDate < bDate ? 1 : -1;

  const roundDelta = Number(b?.round || 0) - Number(a?.round || 0);
  if (roundDelta) return roundDelta;

  return String(a?.id || "").localeCompare(String(b?.id || ""));
};

const RECORD_TABS = [liveRow("trainer", () => t("트레이너||Trainers")), liveRow("tour", () => t("대회||events tab")), liveRow("pokemon", () => t("포켓몬")), liveRow("rank", () => t("랭킹"))];
// 옛 기록은 포켓몬을 한글 이름으로만 안다. 전당과 같은 사전으로 그림을 찾는다.
let artwork = new Map();
const pictureOf = (name, spriteName) => spriteName ? spriteUrl(spriteName) : resolveHallOfFameArtwork({ name }, artwork);
const rosterParty = (roster) => (roster.pokemon || []).map((name, i) => ({ name, img: pictureOf(name, roster.spriteNames?.[i]) }));
const rosterTitle = (roster) => roster.championSeries ? t("챔피언스 시리즈") : roster.eventName || recordRoundTitle(roster.tournamentName, roster.round);
const hasSets = (roster) => (roster.sets || []).some((set) => set?.move_1_id);

/* 파티 또는 샘플 한 벌: 공식 제출본을 팀 시트로 되살린다. 세부 값이 없는 옛 파티는 포켓몬 이름까지만 있다. */
function PartySheet({ open, onClose, onTrainer }) {
  const { roster, set } = open;
  const detailed = hasSets(roster);
  const display = useTeamDisplay(detailed);
  const sheet = rosterSheet(roster, display, set);
  return (
    // a party is six and takes the content's width; a sample is one case, which keeps the sheet's own 576 instead of leaving the right empty
    <Modal title={set ? t("{0}의 샘플", [roster.owner]) : t("{0}의 파티", [roster.owner])} hint={[rosterTitle(roster), formatDate(roster.date)].filter(Boolean).join(sep())} record className={"rc-sheet" + (set ? "" : " wide")} onClose={onClose}>
      {!detailed && <>
        <div className="rc-six">{rosterParty(roster).map((m, i) => <span className="pn stand rc-cell" key={i}><Mon src={m.img} /><span className="floor rc-band t12">{m.name}</span></span>)}</div>
        <p className="t12 dim reg rc-lead-note">{t("이 파티는 포켓몬 구성만 기록되어 있습니다.")}</p>
      </>}
      {detailed && display === "error" && <ErrorNote>{t("배틀 데이터를 불러오지 못해 세부 샘플을 보여 줄 수 없습니다.")}</ErrorNote>}
      {detailed && !display && <Loader small />}
      {detailed && sheet.length > 0 && <TeamSheet sheet={sheet} />}
      <div className="modal-actions"><Button variant="main" onClick={() => onTrainer(roster.owner)}>{t("{0} 기록 보기", [roster.owner])}</Button></div>
    </Modal>
  );
}

/* ============================== RECORDS ============================== */
// The Pokémon directory comes from files that only change with a deploy, so one load serves the visit.
let directorySeen = null;
export default function RecordsPage({ data, admin, setModal, save, go }) {
  const [tab, setTab, setTabState] = useQueryTab("tab", RECORD_TABS.map(([key]) => key), "trainer");
  // 파티 시트도 페이지 하나가 연다. 대회, 트레이너, 포켓몬이 같은 시트를 쓴다.
  const [party, setParty] = useState(null);
  // 트레이너 시트는 페이지 하나가 연다. 목록, 랭킹 표, 그리고 다른 페이지에서 온 ?trainer=<이름> 링크가 같은 시트를 쓴다.
  const [sheet, setSheet] = useState(() => {
    const name = new URLSearchParams(window.location.search).get("trainer");
    return name ? { key: name, from: null } : null;
  });
  // 내 기록 찾기 (?me=1, the top bar's account key): the trainer list opens on finding oneself, and a sheet opened from it leads with the link
  const [finding, setFinding] = useState(() => new URLSearchParams(window.location.search).has("me"));
  // the address can change under a page that stays (the account key pressed on this page, back and forward): it is read again
  useEffect(() => {
    const sync = () => {
      const p = new URLSearchParams(window.location.search);
      if (p.get("view") !== "records") return;
      const asked = p.get("tab");
      if (RECORD_TABS.some(([key]) => key === asked)) setTabState(asked);
      setFinding(p.has("me"));
      setSheet(p.get("trainer") ? { key: p.get("trainer"), from: null } : null);
      setPokemonName(p.get("pokemon"));
      setPrevSheets([]);
    };
    popHandlers.add(sync);
    return () => { popHandlers.delete(sync); };
  }, []);
  // 포켓몬 시트도 페이지 하나가 연다. 포켓몬 목록, 트레이너의 자주 쓴 포켓몬, 함께 등록된 포켓몬이 같은 시트를 쓴다.
  const [pokemonName, setPokemonName] = useState(() => new URLSearchParams(window.location.search).get("pokemon"));
  const [prevSheets, setPrevSheets] = useState([]);
  const restorePrev = () => { const top = prevSheets[prevSheets.length - 1]; if (!top) return false; setPrevSheets(cur => cur.slice(0, -1)); if (top.kind === "pokemon") { setParam("trainer"); setSheet(null); setParam("pokemon", top.name); setPokemonName(top.name); } else { setParam("pokemon"); setPokemonName(null); setParam("trainer", top.key); setSheet({ key: top.key, from: top.from }); } return true; };
  const closeTrainer = () => { if (!restorePrev()) { setParam("trainer"); setSheet(null); } };
  const closePokemon = () => { if (!restorePrev()) { setParam("pokemon"); setPokemonName(null); } };
  const openTrainer = (key, from = null) => { if (pokemonName) setPrevSheets(cur => [...cur, { kind: "pokemon", name: pokemonName }]); else if (sheet && sheet.key !== key) setPrevSheets(cur => [...cur, { kind: "trainer", key: sheet.key, from: sheet.from }]); setParam("pokemon"); setPokemonName(null); setParam("trainer", key); setSheet({ key, from }); };
  const openPokemon = (name) => { if (sheet) setPrevSheets(cur => [...cur, { kind: "trainer", key: sheet.key, from: sheet.from }]); else if (pokemonName && pokemonName !== name) setPrevSheets(cur => [...cur, { kind: "pokemon", name: pokemonName }]); setParam("trainer"); setSheet(null); setParam("pokemon", name); setPokemonName(name); };
  const normalizedEnabled = normalizedRecordsReadEnabled();
  // 다시 들어오면 지난 조회 결과로 바로 그리고, 새 조회가 끝나면 바뀐 경우에만 다시 그린다(관리자는 늘 새 결과만).
  const [normalizedRead, setNormalizedRead] = useState(() => {
    const seen = normalizedEnabled && !admin ? peekRead("records") : undefined;
    return { loading: normalizedEnabled && !seen, data: seen || null, error: null };
  });
  const [pokemonDirectory, setPokemonDirectory] = useState(directorySeen);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!normalizedEnabled) {
      setNormalizedRead({ loading: false, data: null, error: null });
      return () => { cancelled = true; };
    }

    setNormalizedRead((current) => current.data && !current.error ? current : { ...current, loading: true, error: null });
    freshRead("records", fetchNormalizedRecordsSnapshot, admin ? 0 : 60000)
      .then((next) => {
        if (!cancelled) setNormalizedRead((current) => current.data === next && !current.loading && !current.error ? current : { loading: false, data: next, error: null });
      })
      .catch((error) => {
        console.error("normalized Records read failed", error);
        if (!cancelled) setNormalizedRead({ loading: false, data: null, error });
      });
    return () => { cancelled = true; };
  }, [normalizedEnabled, reloadKey]);

  useEffect(() => {
    if (!normalizedEnabled || directorySeen) return undefined;
    let cancelled = false;
    loadRecordsPokemonDirectory()
      .then((directory) => {
        directorySeen = directory;
        artwork = buildHallOfFameArtworkLookup(directory);
        if (!cancelled) setPokemonDirectory(directory);
      })
      .catch((error) => console.warn("Records Pokémon localization unavailable", error));
    return () => { cancelled = true; };
  }, [normalizedEnabled]);

  const language = useLang();
  const snapshot = useMemo(
    () => normalizedRead.data
      ? buildNormalizedRecordsProjection(data, normalizedRead.data, pokemonDirectory)
      : buildRecordsSnapshot(data, legacyPokemonNamer(pokemonDirectory)),
    [data, normalizedRead.data, pokemonDirectory, language]
  );
  // pokemonName is the name as it was asked for, in whatever language the address was shared in; the sheet stands on the row it finds
  const pokemonOf = (name) => findRecordsPokemon(snapshot.pokemon, name, pokemonDirectory);
  const openMon = useMemo(() => pokemonOf(pokemonName), [snapshot, pokemonName, pokemonDirectory]);
  // the tab names the trainer or the Pokémon open (a trainer's key may be an id: its name is read from the record)
  useItemTitle(sheet ? profileOf(snapshot, sheet.key)?.name : openMon?.name);

  const arrived = useArrival(!normalizedRead.loading);
  return (
    <section className="rc">
      <header className="rc-head"><h1 className="page-title">{t("기록||Records")}</h1></header>
      {normalizedRead.error && (
        <ErrorNote onRetry={() => setReloadKey((value) => value + 1)}>{t("공식 기록을 읽지 못해 아래에는 기존 기록만 표시됩니다. 다시 시도해 주세요.")}</ErrorNote>
      )}
      <div className="rc-tabs"><TabsLine value={tab} onChange={setTab} label={t("기록 보기")} options={RECORD_TABS} /></div>

      <div className="rc-body" key={tab} ref={arrived}>
        {normalizedRead.loading ? <Loader small /> : <>
        {tab === "trainer" && admin && <LinkRequests id="rc-linkreq-h" hint={(name) => { const p = profileOf(snapshot, name); return p ? trainerHint(p) : null; }} />}
        {tab === "trainer" && <TrainerView snapshot={snapshot} onOpen={openTrainer} finding={finding} />}
        {tab === "tour" && <TournamentArchiveView snapshot={snapshot} data={data} admin={admin} setModal={setModal} onParty={setParty} onName={openTrainer} />}
        {tab === "pokemon" && <PokemonView snapshot={snapshot} onOpen={openPokemon} />}
        {tab === "rank" && <RankingHub snapshot={snapshot} data={data} admin={admin} setModal={setModal} save={save} onName={openTrainer} />}
        </>}
      </div>
      {sheet && (() => {
        const profile = profileOf(snapshot, sheet.key);
        const topPrev = prevSheets[prevSheets.length - 1] || null;
        const backLabel = topPrev ? (topPrev.kind === "pokemon" ? pokemonOf(topPrev.name)?.name || topPrev.name : (profileOf(snapshot, topPrev.key)?.name || topPrev.key)) : "";
        return profile ? (
          <Modal title={profile.name} hint={trainerHint(profile, false)} record action={<ShareHere title={profile.name} />} className="rc-sheet wide" onClose={closeTrainer}>
            {backLabel && <BackLink to={backLabel} onClick={closeTrainer} />}
            <TrainerProfile key={profile.key || profile.name} snapshot={snapshot} profile={profile} onParty={setParty} onPokemon={openPokemon} go={go} finding={finding} />
            {admin && <TrainerAdmin snapshot={snapshot} profile={profile} data={data} save={save}
              onDone={(name) => { setReloadKey(v => v + 1); if (name) openTrainer(name); }} />}
          </Modal>
        ) : null;
      })()}
      {(() => {
        const topPrev = prevSheets[prevSheets.length - 1] || null;
        const backLabel = topPrev ? (topPrev.kind === "pokemon" ? pokemonOf(topPrev.name)?.name || topPrev.name : (profileOf(snapshot, topPrev.key)?.name || topPrev.key)) : "";
        return openMon ? <PokemonSheet key={pokemonName} snapshot={snapshot} pokemon={openMon} rank={pokemonRank(snapshot, openMon)} backLabel={backLabel} onBack={closePokemon} onClose={closePokemon} onParty={setParty} onTrainer={openTrainer} onPokemon={openPokemon} /> : null;
      })()}
      {party && <PartySheet open={party} onClose={() => setParty(null)} onTrainer={(name) => { setParty(null); openTrainer(name); }} />}
    </section>
  );
}

/* 트레이너의 한 줄: 리그, 참가 횟수, 가진 챔피언 세대. 참가 횟수를 제 줄로 세우는 시트(games: false)에서는 뺀다 */
function trainerHint(profile, games = true) {
  return [trainerLeague(profile) === "master" ? t("마스터") : t("루키"), ...(games ? [t("참가 {0}회", [profile.history.length])] : []), ...profile.champions.map((c) => championOfLabel(c.gen))].join(sep());
}

/* 주소의 한 칸을 쓰거나 지운다. 지금 기록 항목을 바꿀 뿐 새 항목을 쌓지 않는다. */
function setParam(key, value) {
  replaceQueryParams({ [key]: value || null });
}

/* 이름이나 키로 트레이너 기록을 찾는다. 다른 페이지의 링크는 이름만 알고 있다. */
function profileOf(snapshot, key) {
  const profiles = snapshot.profiles || {};
  return profiles[key] || Object.values(profiles).find((p) => p.name === key) || null;
}

/* ============================== TRAINERS ==============================
   N3: 트레이너 목록에서 한 사람을 누르면 그 사람의 기록이 시트로 올라온다(폰 바텀시트, 데스크톱 가운데 창).
   주소는 바뀌지 않는다. */
const LIST_SHOWN = 20;

function TrainerView({ snapshot, onOpen, finding = false }) {
  const me = useMe();
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  /* 정렬과 시즌 (2026-11-22, the owner's draft A): chips under the search, a season under them. A season counts only that season's
     results; 출전순 counts events entered. The first three stand as the podium only in the medal order, the records' own ranking. */
  const [order, setOrder] = useState("points");
  const [season, setSeason] = useState("");
  const seasons = useMemo(() => [...new Set(Object.values(snapshot.profiles || {}).flatMap(p => (p.participations || []).map(x => x.season)).filter(Boolean))]
    .sort((a, b) => b.localeCompare(a, "ko", { numeric: true })), [snapshot]);
  const ranked = useMemo(() => {
    /* 포인트순 (2026-11-24, the owner: "우승순이 아니라 포인트 순"): points and medals come from the ranking ledger (RankingAward and its
       baselines), the 랭킹 tab's own source, so 루키 리그, which awards no points, counts for nothing here. A season
       reads that season's ledger, which the 챔피언스 points stay out of; every season sums each series' ledger. */
    const ledger = snapshot.ranking ? (season ? (snapshot.ranking.seasons || []).filter(s => s.name === season) : snapshot.ranking.series || []) : null;
    const byId = new Map(), byName = new Map();
    for (const row of (ledger || []).flatMap(s => s.rows || [])) {
      const map = row.playerId ? byId : byName, key = row.playerId || row.name;
      const sum = map.get(key) || { points: 0, wins: 0, runnerUps: 0, top4: 0 };
      map.set(key, { points: sum.points + (row.points || 0), wins: sum.wins + (row.win || 0), runnerUps: sum.runnerUps + (row.ru || 0), top4: sum.top4 + (row.top4 || 0) });
    }
    const zero = { points: 0, wins: 0, runnerUps: 0, top4: 0 };
    const count = (t) => {
      const p = profileOf(snapshot, t.key || t.name);
      const games = (p?.participations || []).filter(x => !season || x.season === season).length;
      return { ...t, ...(ledger ? (t.playerId && byId.get(t.playerId)) || byName.get(t.name) || zero : { points: 0 }), games };
    };
    const list = snapshot.trainers.map(count).filter(t => !season || t.games > 0);
    const byPoints = (a, b) => b.points - a.points || b.wins - a.wins || b.runnerUps - a.runnerUps || b.top4 - a.top4 || a.name.localeCompare(b.name, "ko");
    return list.sort(order === "name" ? (a, b) => a.name.localeCompare(b.name, "ko") : order === "games" ? (a, b) => b.games - a.games || byPoints(a, b) : byPoints);
  }, [snapshot, order, season]);

  const visible = ranked.filter((t) => t.name.includes(query.trim()));
  if (!snapshot.trainers.length && !finding) return <Empty title={t("트레이너 기록이 없습니다.")} />;
  // the first three stand as the podium over the rest, and 20 rows follow it; a search or another order shows every match as a row
  const podium = !query.trim() && order === "points";
  const rows = all || query.trim() ? visible : visible.slice(0, LIST_SHOWN + (podium ? 3 : 0));
  const exact = snapshot.trainers.some((t) => t.name === query.trim());
  const tops = podium ? rows.slice(0, 3) : [];
  const rest = rows.slice(tops.length);
  const tagsOf = (trainer) => {
    // 리그는 화면에 서지 않고 읽어 주는 말에만 남는다 (trainerLeague, 트레이너 시트의 머리가 같은 기준으로 말한다)
    const master = trainerLeague(profileOf(snapshot, trainer.key || trainer.name)) === "master";
    const mine = Boolean(me && (trainer.playerId ? trainer.playerId === me.playerId : trainer.name === me.name));
    return { league: master ? t("마스터") : t("루키"), mine };
  };
  // 로그인한 트레이너의 자기 줄: 이름 뒤에 작게 나
  const mineTag = (tag) => tag.mine ? <span className="t12 dim rc-me">{t("나")}</span> : null;
  const say = (trainer, tag, place) => `${t("{0}위 {1}", [place, trainer.name])}${tag.mine ? `, ${t("나")}` : ""}, ${t("{0}, {1}점, 우승 {2}, 준우승 {3}, 4강 {4}", [tag.league, trainer.points, trainer.wins, trainer.runnerUps, trainer.top4])}`;
  const open = (trainer) => (e) => onOpen(trainer.key || trainer.name, e.currentTarget.querySelector(".rc-name"));
  const n = (v) => <span className={"rc-n" + (v ? "" : " mute")}>{v || 0}</span>;

  return (
    <div className="rc-list">
      <FindMe query={query} exact={exact} onOpen={onOpen} shown={finding} />
      {/* one control row on one line (2026-11-24): the search, the order and the season */}
      <div className="ctl-row rc-ctl">
        <ListSearch q={query} setQ={setQuery} placeholder={finding ? t("내 트레이너 이름") : t("트레이너 검색")} count={visible.length} />
        {!finding && <Chips value={order} onChange={setOrder} options={[["points", t("포인트순")], ["games", t("출전순")], ["name", t("이름순")]]} label={t("정렬")} />}
        {!finding && seasons.length > 1 && <Dropdown value={season} onChange={setSeason} ariaLabel={t("시즌")} options={[{ value: "", label: t("모든 시즌") }, ...seasons.map(s => ({ value: s, label: displaySeasonLabel(s) }))]} />}
      </div>
      {finding && <FindMe query={query} exact={exact} onOpen={onOpen} part="name" />}
      {visible.length ? (<>
        {/* the almanac's podium (2026-11-24): the first three as thin large rank numerals, the name and the record line under each */}
        {tops.length > 0 && <div className="rc-podium">
          {tops.map((trainer) => {
            const tag = tagsOf(trainer), place = ranked.indexOf(trainer) + 1;
            const used = profileOf(snapshot, trainer.key || trainer.name)?.rosters || [], most = favoritesOf(season ? used.filter((r) => r.season === season) : used)[0];
            const mon = most && pictureOf(most.name, snapshot.pokemon.find((p) => p.name === most.name)?.spriteName);
            return <button type="button" key={trainer.key || trainer.name} className="rc-pod" onClick={open(trainer)} aria-label={say(trainer, tag, place)}>
              <Fig value={String(place)} h={150} className="rc-pod-rank" label={t("{0}위", [place])} />
              {mon && <span className="stand rc-pod-mon" aria-hidden="true"><Mon src={mon} /></span>}
              <b className="rc-pod-name rc-name">{trainer.name}{mineTag(tag)}</b>
              <span className="rc-pod-line" aria-hidden="true">{rich(t("{0}점, 우승 {1}, 준우승 {2}, 4강 {3}"), [<b key="p">{trainer.points}</b>, <b key="w">{trainer.wins}</b>, <b key="r">{trainer.runnerUps}</b>, <b key="s">{trainer.top4}</b>])}</span>
            </button>;
          })}
        </div>}
        {rest.length > 0 && <div className={"rc-table" + (tops.length ? " under" : "")}>
          <div className="rc-th t12 dim" aria-hidden="true"><span>{t("순위")}</span><span>{t("트레이너")}</span><span>{t("점수")}</span><span>{t("우승||Wins")}</span><span>{t("준우승||Runner-up count")}</span><span>{t("4강")}</span></div>
          {rest.map((trainer) => {
            const tag = tagsOf(trainer), place = ranked.indexOf(trainer) + 1;
            return <button type="button" key={trainer.key || trainer.name} className="pn rc-tr" onClick={open(trainer)} aria-label={say(trainer, tag, place)}>
              <span className="rc-tr-place">{place}</span>
              <b className="t15 rc-name">{trainer.name}{mineTag(tag)}</b>
              {n(trainer.points)}{n(trainer.wins)}{n(trainer.runnerUps)}{n(trainer.top4)}
            </button>;
          })}
        </div>}
      </>) : finding ? (query.trim() ? <Empty title={t("일치하는 기존 기록이 없습니다.")} desc={t("오타가 없는지 확인하거나 위에서 새 이름으로 시작해 주세요.")} /> : null) : <Empty title={t("검색 결과가 없습니다.")} />}
      {!all && !query.trim() && visible.length > rows.length && (
        <div className="rc-more"><Button variant="second" line onClick={() => setAll(true)}>{t("{0}명 전체 보기", [visible.length])}</Button></div>
      )}
    </div>
  );
}

/* 내 전적 (2026-11-22, the owner's draft C): on the trainer's own sheet only (their Google account linked to this record), the official
   matches won and lost, the rate, and the three opponents met most. Win rates stay off everyone else's sheet, as they were. */
function MyRecord({ snapshot, profile }) {
  const me = useMe();
  if (!me?.playerId || me.playerId !== profile.playerId) return null;
  const rec = myMatchRecord(profile, id => snapshot.profiles?.[`player:${id}`]?.name || "");
  if (!rec.total) return null;
  return (
    <section className="rc-sec" aria-labelledby="rc-mine-h">
      <SectionHead id="rc-mine-h" title={t("내 전적")} />
      {/* one grey line under the title says it (Composing a screen 22; 2026-11-23 audit, H-03) */}
      <p className="t12 dim reg rc-mine-note">{t("나에게만 보입니다.")}</p>
      <div className="stack rc-mine-counts">
        <Counter label={t("승률")} value={rec.rate} unit="%" h={52} />
        <Row title={t("전적")} value={<span className="t15">{t("{0}승 {1}패", [rec.wins, rec.losses])}</span>} />
      </div>
      {rec.rivals.length > 0 && <>
        <p className="t12 dim rc-mine-label">{t("자주 만난 상대")}</p>
        <div className="stack rc-mine-rivals">{rec.rivals.map(r => <Row key={r.name} title={r.name} line={r.scored ? t("게임 {0}:{1}", [r.gamesWon, r.gamesLost]) : undefined} value={<span className="t15">{t("{0}승 {1}패", [r.wins, r.losses])}</span>} />)}</div>
      </>}
    </section>
  );
}

/* 운영 (2026-11-22, the owner's draft 2 A): at the foot of a trainer's sheet, for operators only. 이름 바꾸기 renames the player and the
   same name in the older records, titles and rankings; 같은 사람 합치기 moves another trainer's records onto this one (handover_features.sql
   moves every reference, then deletes the other) and its name in the older records with them. Until that SQL has run, nothing shows. */
function TrainerAdmin({ snapshot, profile, data, save, onDone }) {
  const [ready, setReady] = useState(false);
  const [name, setName] = useState(profile.name);
  const [other, setOther] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  useEffect(() => { let on = true; handoverReady().then(ok => on && setReady(ok)); return () => { on = false; }; }, []);
  if (!ready || !profile.playerId) return null;
  const others = Object.values(snapshot.profiles || {}).filter(p => p.playerId && p.playerId !== profile.playerId).sort((a, b) => a.name.localeCompare(b.name, "ko"));
  const drop = others.find(p => p.playerId === other) || null;
  const run = async (fn) => { setBusy(true); setNote(""); try { await fn(); } catch (e) { setNote(e?.message || "잠시 뒤 다시 시도해 주세요."); } finally { setBusy(false); } }; // i18n-keep: 관리자만 봄
  const rename = () => run(async () => {
    const next = name.trim();
    if (!next || next === profile.name) return;
    await renamePlayer(normalizedDb(), profile.playerId, next);
    if (!(await save(renameInSiteData(data, profile.name, next), "이름을 바꿨습니다."))) setNote("공식 기록의 이름은 바꿨지만 옛 기록과 칭호의 이름은 저장하지 못했습니다. 다시 눌러 주세요."); // i18n-keep: 관리자만 봄
    onDone(next);
  });
  const merge = () => run(async () => {
    if (!drop) return;
    if (!(await siteConfirm({ title: "같은 사람 합치기", body: `${drop.name}의 기록을 모두 ${profile.name}에게 옮기고 ${drop.name}을 지웁니다. 되돌릴 수 없습니다.`, confirmLabel: "합치기", danger: true }))) return; // i18n-keep: 관리자만 봄
    await mergePlayers(normalizedDb(), profile.playerId, drop.playerId);
    if (!(await save(renameInSiteData(data, drop.name, profile.name), "합쳤습니다."))) setNote("공식 기록은 합쳤지만 옛 기록과 칭호의 이름은 저장하지 못했습니다."); // i18n-keep: 관리자만 봄
    setOther("");
    onDone(null);
  });
  return <section className="rc-sec ad-block" aria-labelledby="rc-admin-h">
    <SectionHead id="rc-admin-h" title="운영" />{/* // i18n-keep: 관리자만 봄 */}
    {/* the two acts side by side across the sheet, each its field with its key joined under it (2026-11-24, the owner: two short fields
        in under half the width stood unnaturally) */}
    <div className="rc-admin-acts">
    <div className="rc-admin-pair">
      <Field label="이름 바꾸기"><input value={name} onChange={e => setName(e.target.value)} maxLength={30} /></Field>{/* // i18n-keep: 관리자만 봄 */}
      <Button variant="second" disabled={busy || !name.trim() || name.trim() === profile.name} onClick={rename}>이름 저장</Button>{/* // i18n-keep: 관리자만 봄 */}
    </div>
    <div className="rc-admin-pair">
      <Field label="같은 사람 합치기"><Dropdown value={other} onChange={setOther} placeholder="합칠 트레이너" ariaLabel="합칠 트레이너" // i18n-keep: 관리자만 봄
        options={others.map(p => ({ value: p.playerId, label: p.name }))} /></Field>
      <Button variant="second" disabled={busy || !drop} onClick={merge}>합치기</Button>{/* // i18n-keep: 관리자만 봄 */}
    </div>
    </div>
    {drop && <div className="stack"><Row title={`${drop.name}의 기록이 옮겨집니다.`} // i18n-keep: 관리자만 봄
      line={`대회 ${(drop.participations || []).length}개, 경기 ${(drop.matches || []).length}개, 칭호 ${(drop.titles || []).length}개`} /></div>}{/* // i18n-keep: 관리자만 봄 */}
    {note && <FormError>{note}</FormError>}
  </section>;
}

/* the Pokémon of a trainer's parties, the most used first: on their sheet, and the first beside their place on the podium */
function favoritesOf(rosters) {
  const count = new Map();
  // a tie goes to the one that comes first in the records, never to the name, which reads otherwise in each language
  for (const roster of rosters) for (const name of new Set(roster.pokemon || [])) { const c = count.get(name) || { entries: 0, first: count.size }; c.entries += 1; count.set(name, c); }
  return [...count].map(([name, c]) => ({ name, ...c })).sort((a, b) => b.entries - a.entries || a.first - b.first);
}

/* a record sheet's opening: its one figure under its name, and its facts as rows, the name of each dim and its value bold */
const SheetFig = ({ label, value, unit }) => <div className="rc-fig" role="group" aria-label={`${label} ${value}${unit}`}>
  <span className="t12 dim">{label}</span><span className="rc-fig-n"><Fig value={String(value)} h={136} label={`${value}${unit}`} /><span className="t20">{unit}</span></span>
</div>;
const Facts = ({ rows }) => <dl className="rc-facts">{rows.map(([label, value]) => <div key={label}><dt className="t15 dim">{label}</dt><dd className="t15">{value}</dd></div>)}</dl>;

function TrainerProfile({ snapshot, profile, onParty, onPokemon, go, finding = false }) {
  const [season, setSeason] = useState("");
  const [histPage, setHistPage] = useState(1);
  const [allParties, setAllParties] = useState(false);
  const [subTab, setSubTab] = useState("overview");

  const seasonMatch = (value) => !season || value === season;
  const placements = profile.placements.filter((p) => seasonMatch(p.season));
  const history = profile.history.filter((p) => seasonMatch(p.season));
  const HIST_PER_PAGE = 12;
  const histPages = Math.max(1, Math.ceil(history.length / HIST_PER_PAGE));
  const histCur = Math.min(histPage, histPages);
  const rosters = profile.rosters.filter((r) => seasonMatch(r.season));

  const countablePlacements = placements.filter((p) => p.team !== true);
  const championships = countablePlacements.filter((p) => p.placement === "win").length;
  const runnerUps = countablePlacements.filter((p) => p.placement === "ru").length;
  const top4 = countablePlacements.filter((p) => p.placement === "sf").length;
  const favorites = favoritesOf(rosters);

  /* 챔피언 칩과 칭호 목록이 같은 항목을 각각 그리고 있었다.
     (예: "초대 챔피언"이 champions 에서 한 번, titles 에서 또 한 번)
     챔피언 칩이 이미 덮는 이름은 칭호 목록에서 뺀다.
     c.gen 이 레거시는 "초대", 정규화 행은 "6대 챔피언"으로 들어와
     그대로 붙이면 "6대 챔피언 챔피언"이 된다. 접미사를 한 번만 붙인다. */
  const genLabel = (g) => `${generationText(g)} 챔피언`; // i18n-keep: 칭호 이름(데이터)과 비교한다
  const shownTitles = new Set(profile.champions.map((c) => genLabel(c.gen)));
  const restTitles = profile.titles.filter((t) => !shownTitles.has(t.name) && !(/챔피언\s*$/.test(t.name) && shownTitles.has(genLabel(t.name))));
  const historyRows = history.slice().sort(compareHistoryRecency).slice((histCur - 1) * HIST_PER_PAGE, histCur * HIST_PER_PAGE);
  // a list across two years or more writes the year on every row, not only on the past year's (2026-11-23 audit, Q-14): the date service
  // leaves out only the year of `now`, so a `now` of no record's year keeps it
  const yearly = new Set(history.map((event) => String(event.date || "").slice(0, 4)).filter(Boolean)).size > 1;
  const parties = rosters.slice().sort(compareHistoryRecency);
  const rosterOf = (event) => rosters.find((roster) => event.eventId && roster.eventId === event.eventId);

  return (
    <div className="rc-profile">
      {/* the wins as the sheet's one figure and the rest as rows beside it, closed by one lit rule (2026-12-24) */}
      <div className="rc-stat">
        <SheetFig label={t("우승||Wins")} value={championships} unit={t("회")} />
        <Facts rows={[[t("준우승||Runner-up count"), t("{0}회", [runnerUps])], [t("4강"), t("{0}회", [top4])], [t("참가||Entries"), t("{0}회", [history.length])]]} />
      </div>
      {/* found from 내 기록 찾기: right under what the record holds, the key that makes it the visitor's own */}
      {finding && <TrainerLink profile={profile} lead />}
      <MyRecord snapshot={snapshot} profile={profile} />
      {/* what is shown and of which season stand on one line; the season governs the figures over it too */}
      <div className="rc-sheet-ctl"><TabsLine value={subTab} onChange={setSubTab} label={t("트레이너 정보")} options={[["overview", t("요약")], ["parties", t("파티와 포켓몬")]]} />
        {snapshot.seasons.length > 0 && <Dropdown ariaLabel={t("시즌")} value={season} onChange={(value) => { setSeason(value); setHistPage(1); }}
          options={[{ value: "", label: t("전체 기록") }, ...snapshot.seasons.map((name) => ({ value: name, label: displaySeasonLabel(name) }))]} />}</div>
      {subTab === "overview" && <>
      <section className="rc-sec" aria-labelledby="rc-title-h">
        <SectionHead id="rc-title-h" title={t("칭호 {0}개", [profile.champions.length + restTitles.length])} />
        <TrainerTitles champions={profile.champions.map((c) => ({ gen: generationNumberFromLegacyLabel(generationText(c.gen)), season: c.season })).filter((c) => c.gen)} titles={restTitles} />
      </section>

      <section className="rc-sec" aria-labelledby="rc-hist-h">
        <SectionHead id="rc-hist-h" title={t("최근 대회")} />
        {history.length ? (
          <div className="stack">
            {historyRows.map((event) => {
              const teamName = displayTeamName(event.teamName);
              const rule = displayRecordMeta(event.rule);
              const label = event.resultLabel || placementLabel(event.placement, event.team);
              const meta = [formatDate(event.date, yearly ? { now: new Date(0) } : undefined), displaySeasonLabel(event.season), teamName, rule].filter(Boolean).join(sep());
              const roster = rosterOf(event);
              return <Row key={`${event.id}:${event.playerId || profile.playerId || profile.key}:${event.placement}`}
                title={event.championSeries ? t("챔피언스 시리즈") : event.eventName || recordRoundTitle(event.tournamentName, event.round)}
                line={meta || undefined}
                value={<span className="rc-place-val"><span className={"rc-place t12" + (event.placement === "win" ? " inv" : " dim")}>{label}</span>{roster && <Icon n="chevr" size={16} />}</span>}
                onClick={roster ? () => onParty({ roster }) : undefined} />;
            })}
          </div>
        ) : <Empty title={t("확인 가능한 대회 기록이 없습니다.")} />}
        <div className="rc-pager"><Pager page={histCur} pages={histPages} onGo={setHistPage} /></div>
      </section>
      </>}
      {subTab === "parties" && <>

      <TrainerBattles go={go} playerIds={[...new Set([profile.playerId, ...profile.history.map(event => event.playerId)].filter(Boolean))]} />

      {parties.length > 0 && <section className="rc-sec" aria-labelledby="rc-party-h">
        <SectionHead id="rc-party-h" title={t("사용한 파티 {0}개", [parties.length])} />
        <div className="stack">
          {(allParties ? parties : parties.slice(0, 4)).map((roster) => (
            <button type="button" key={roster.id || roster.snapshotId} className="pn rc-party-row" onClick={() => onParty({ roster })} aria-label={t("{0} 파티 보기, {1}", [rosterTitle(roster), (roster.pokemon || []).join(sep())])}>
              <span className="rc-party-who"><b className="t15">{rosterTitle(roster)}</b><span className="t12 dim">{[formatDate(roster.date), roster.team && displayTeamName(roster.teamName)].filter(Boolean).join(sep())}</span></span>
              <span className="rc-party-six" aria-hidden="true">{rosterParty(roster).map((m, k) => <span className="stand rc-party-mon" key={k}><i className="floor" /><Mon src={m.img} small /></span>)}</span>
            </button>
          ))}
        </div>
        {!allParties && parties.length > 4 && <div className="rc-more"><Button variant="second" line onClick={() => setAllParties(true)}>{t("{0}개 전체 보기", [parties.length])}</Button></div>}
      </section>}

      <section className="rc-sec" aria-labelledby="rc-fav-h">
        <SectionHead id="rc-fav-h" title={t("자주 쓴 포켓몬")} />
        {favorites.length ? (
          <CountList items={favorites.slice(0, 6)} sprites={snapshot.pokemon} onOpen={onPokemon} />
        ) : (
          <Empty title={t("등록한 파티가 없습니다.")} />
        )}
      </section>
      </>}
      {/* the account's link to this record is used once: it stands last, over the share key (Composing a screen 28) */}
      {!finding ? <TrainerLink profile={profile} /> : <TrainerLink profile={profile} linkedOnly />}
    </div>
  );
}

/* ---- 내 기록 연결 (docs/db/player_accounts.sql): 구글 계정으로 이 기록을 내 기록으로 연결해 달라고 요청한다. 운영진이 승인해야
   이어지고, 그 SQL이 실행되기 전에는 아무것도 보이지 않는다. 승인된 계정은 공지의 신청서에서 이름 없이 신청하고, 그 이름은 그 계정만
   쓴다. 파티 제출과 배틀은 지금처럼 이름과 비밀번호로 된다. ---- */
const linkState = (status) => ({ pending: t("운영진 확인을 기다리는 중입니다."), approved: t("내 기록으로 연결되었습니다."), rejected: t("연결 요청이 거절되었습니다.") })[status];
// what a link gives, said once where it is asked for: the application form needs no name, and the name takes no one else's application
const findBack = (trainer = "") => `${window.location.origin}${window.location.pathname}?view=records&tab=trainer&me=1${trainer ? `&trainer=${encodeURIComponent(trainer)}` : ""}`;

/* the visitor's account as it stands: whether accounts are on (player_accounts.sql run), signed in, and the account's link.
   take: a name asked for before the trip to Google, sent now that the visitor is back */
function useAccount(take) {
  const [ready, setReady] = useState(accountsKnown);
  const [signedIn, setSignedIn] = useState(visitorSignedIn);
  const [link, setLink] = useState(undefined);
  const [note, setNote] = useState("");
  useEffect(() => { const sync = () => { setSignedIn(visitorSignedIn()); setLink(undefined); }; window.addEventListener(VISITOR_EVENT, sync); return () => window.removeEventListener(VISITOR_EVENT, sync); }, []);
  useEffect(() => { let on = true; accountsReady().then((ok) => { if (on) setReady(ok); }); return () => { on = false; }; }, []);
  useEffect(() => {
    if (!ready || !signedIn || link !== undefined) return undefined;
    let on = true;
    (async () => {
      try {
        const asked = take?.();
        if (asked) await requestPlayerLink(asked);
        const mine = await myPlayerLink();
        if (on) setLink(mine);
      } catch (error) {
        if (!on) return;
        if (error.signedOut) setSignedIn(false);
        setNote(error.message); setLink(null);
      }
    })();
    return () => { on = false; };
  }, [ready, signedIn, link]);
  const ask = async (name) => {
    setNote("");
    try { await requestPlayerLink(name); setLink(await myPlayerLink()); } catch (error) { setNote(error.message); }
  };
  return { ready, signedIn, link, note, ask };
}

/* the link on a trainer's sheet. lead: the sheet was opened from 내 기록 찾기, so the link stands right under the record's numbers as
   the sheet's main action; otherwise it is a section near the sheet's foot */
function TrainerLink({ profile, lead = false, linkedOnly = false }) {
  const [busy, setBusy] = useState(false);
  const { ready, signedIn, link, note, ask } = useAccount(() => (takePendingLink() === profile.name ? profile.name : ""));
  if (!ready || !profile.playerId) return null;
  const go = async () => { setBusy(true); await ask(profile.name); setBusy(false); };
  const mine = Boolean(link && link.player_id === profile.playerId);
  const askedHere = Boolean(link && link.requested_name === profile.name);
  if (signedIn && link?.status === "approved" && !mine && !askedHere) return null;
  // a pending request can be moved to this record; a rejected or a new one simply asks
  const moving = link?.status === "pending" && !askedHere;
  // the visitor's own sheet, already theirs, opens on its record: the link's state stands at the sheet's foot (2026-11-23 audit, H-02)
  const linkedMine = signedIn && mine && link?.status === "approved";
  if (lead && linkedMine) return null;
  if (linkedOnly && !linkedMine) return null;
  if (lead) {
    const known = signedIn && link && (mine || askedHere);
    const asking = !signedIn || link === null || (link && !known);
    return (
      <section className="stack rc-claim" aria-label={t("내 기록 연결")}>
        <div className={"rc-claim-head " + (known && link.status === "approved" ? "inv" : "pn")}>
          <b className="t15">{known ? linkState(link.status) || "" : asking ? t("{0} 님의 기록이라면", [profile.name]) : t("연결 상태를 확인하는 중입니다.")}</b>
          {known && link.status !== "approved" && <span className="t12">{link.status === "pending" ? t("운영진이 확인하면 이 기록이 내 계정과 이어집니다.") : t("다른 이름으로 다시 요청해 주세요.")}</span>}
        </div>
        {asking && (signedIn
          ? <Button variant="main" icon="check" loading={busy} onClick={go}>{moving ? t("{0} 대신 이 기록으로 요청", [link.requested_name]) : t("내 기록으로 연결")}</Button>
          : <Button variant="main" onClick={() => signInWithGoogle(profile.name, findBack(profile.name))}><GoogleMark />{t("구글로 내 기록 연결")}</Button>)}
        {note && <FormError>{note}</FormError>}
        {signedIn && <AccountKeys link={link && link.status !== "rejected" ? link : null} />}
      </section>
    );
  }
  return (
    <section className="rc-sec" aria-labelledby="rc-link-h">
      <SectionHead id="rc-link-h" title={t("내 기록 연결")} />
      <div className="stack">
        {!signedIn
          ? <Row title={t("구글 계정으로 연결")} value={<Button variant="second" size="sm" onClick={() => signInWithGoogle(profile.name, findBack(profile.name))}><GoogleMark />{t("구글 로그인")}</Button>} />
          : link === undefined ? <Row title={t("연결 상태를 확인하는 중입니다.")} />
          : mine ? null /* the account card below says it: its address and 기록 연결됨 */
          : <Row title={t("내 기록으로 연결 요청")} line={moving ? t("지금은 {0} 기록에 요청되어 있습니다.", [link.requested_name]) : t("운영진이 확인한 뒤 연결됩니다.")}
              value={<Button variant="second" size="sm" loading={busy} onClick={go}>{t("요청")}</Button>} />}
      </div>
      {note && <FormError>{note}</FormError>}
      {signedIn && <AccountKeys link={link && link.status !== "rejected" ? link : null} />}
    </section>
  );
}

/* 내 기록 찾기 (?view=records&tab=trainer&me=1): where the top bar's account key leads, instead of straight to Google. The visitor
   looks for their own name in the list they already know, and tapping it opens their sheet with the link right under its numbers:
   what an account is for is seen on their own record, not read in a dialog. A name the records do not have yet starts as the
   account's own name (approved at once). Signed in, the head says where the account stands, and the sign-out is here. */
function FindMe({ query, exact, onOpen, part = "head", shown = true }) {
  const [busy, setBusy] = useState(false);
  // a sheet open in the address takes its own pending name (TrainerLink); this list takes only a new name's
  const { ready, signedIn, link, note, ask } = useAccount(() => (new URLSearchParams(window.location.search).has("trainer") ? "" : takePendingLink()));
  // signed in, the account stands at the head of the trainer list on every visit, not only through the bar's G (2026-11-24)
  if (!ready || (part === "head" && !shown && !signedIn)) return null;
  const name = query.trim();
  const holds = Boolean(signedIn && link && link.status !== "rejected");
  const line = !signedIn ? t("목록에서 내 이름을 누르면 그 기록이 구글 계정과 연결됩니다.")
    : link === undefined ? t("연결 상태를 확인하는 중입니다.")
    : !link ? t("목록에서 내 이름을 누르거나, 기록이 아직 없으면 새 이름으로 시작합니다.")
    : link.status === "approved" ? t("내 계정과 연결된 이름입니다.")
    : link.status === "pending" ? t("운영진이 확인하면 이 기록이 내 계정과 이어집니다.")
    : t("연결 요청이 거절되었습니다. 다른 이름으로 다시 요청해 주세요.");
  const start = async () => {
    if (!signedIn) { signInWithGoogle(name, findBack()); return; }
    setBusy(true); await ask(name); setBusy(false);
  };
  // part "name", under the search: a name the records do not have yet can start as the account's own (approved at once)
  if (part === "name") return name && !exact && !holds ? <div className="stack rc-newname">
    <Row title={t("{0} 이름으로 시작", [name])} line={t("기록이 아직 없는 이름입니다.")}
      value={<Button variant="second" size="sm" loading={busy} onClick={start}>{signedIn ? t("시작||Start") : <><GoogleMark />{t("구글 로그인")}</>}</Button>} />
    {note && <FormError>{note}</FormError>}
  </div> : null;
  return (
    <div className="stack rc-find">
      <div className={"rc-find-head " + (holds && link.status === "approved" && !signedIn ? "inv" : "pn")}>
        <b className="t20">{holds ? link.requested_name : t("내 기록 찾기")}</b>
        <span className="t12">{line}</span>
      </div>
      {holds && link.player_id && <Row title={t("내 기록 보기")} onClick={() => onOpen(link.requested_name)} value={<Icon n="chevr" size={20} />} />}
      {/* while the account is read, its row's place stands switched off, so the list under it does not move when it answers (R-08) */}
      {signedIn && link === undefined && <Loader small />}
      {note && <FormError>{note}</FormError>}
      {/* a refused request holds no link to undo (R-15) */}
      {signedIn && <AccountKeys link={link && link.status !== "rejected" ? link : null} />}
    </div>
  );
}

/* 운영진: 기록 연결 요청(docs/db/player_accounts.sql). 요청 하나가 판 하나와 그 아래 두 칸의 결정으로 선다: 판에는 요청한 이름(20)과
   그 이름에 무엇이 있는지(기록 있음은 반전), 본인 확인에 쓸 기록의 요약, 구글 계정, 요청한 날. 결정은 확인창과 같은 배치로
   거절과 승인이 1 대 1.618, 둘 다 52, 승인이 나아가는 쪽이다. 어느 쪽이든 한 번 더 묻는다. 요청이 없으면 아무것도 보이지 않는다. */
/* ---- shared pieces of the records views ---- */

/* 포켓몬의 횟수: 그림이 있으면 바닥 띠 위에 선 여섯 칸, 없으면 줄 */
function CountList({ items, sprites, onOpen }) {
  const sprite = (name) => pictureOf(name, sprites.find((p) => p.name === name)?.spriteName);
  // a cell is a door to its Pokémon's sheet
  const Box = onOpen ? "button" : "span";
  return (
    <div className="rc-six">
      {items.map((item) => <Box {...(onOpen ? { type: "button", onClick: () => onOpen(item.name), "aria-label": t("{0}, {1}회, 포켓몬 기록 보기", [item.name, item.entries]) } : {})} className="pn stand rc-cell" key={item.name}><Mon src={sprite(item.name)} /><span className="floor rc-band"><b className="t12">{item.name}</b><span className="t12 dim num">{t("{0}회||times", [item.entries])}</span></span></Box>)}
    </div>
  );
}

/* ============================== TOURNAMENT ARCHIVE ============================== */

function TournamentArchiveView({ snapshot, data, admin, setModal, onParty, onName }) {
  const stood = useStood();
  const legacyTours = data.tournaments || [];
  const archiveKeys = [...new Set((snapshot.archives || []).map((row) => row.tournamentKey).filter(Boolean))];
  const keys = [
    ...legacyTours.map((tour) => tour.key).filter((key) => archiveKeys.includes(key)),
    ...archiveKeys.filter((key) => !legacyTours.some((tour) => tour.key === key)),
  ];
  const tours = keys.map((key) => {
    const legacy = legacyTours.find((tour) => tour.key === key);
    const first = (snapshot.archives || []).find((row) => row.tournamentKey === key);
    return {
      key,
      label: legacy?.label || first?.tournamentName || first?.eventName || key,
      rounds: (snapshot.archives || []).filter((row) => row.tournamentKey === key),
      legacy,
    };
  });
  const rank = (t) => {
    const label = t.label || "";
    return label.includes("마스터") ? 0 : label.includes("루키") ? 1 : label.includes("라이트") ? 2 : label.includes("클래식") ? 3 : 4; // i18n-keep: 리그 이름(데이터)으로 줄을 세운다
  };
  const otours = [...tours].sort((a, b) => rank(a) - rank(b));
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [season, setSeason] = useState("");
  const seasons = [...new Set((snapshot.archives || []).map((row) => row.season).filter(Boolean))].sort((a, b) => b.localeCompare(a, "ko", { numeric: true }));
  // 대회는 여러 개를 함께 펼쳐 비교할 수 있다. 하나를 연다고 다른 것이 닫히지 않는다.
  const [openRounds, setOpenRounds] = useState(() => new Set());
  const selectedTour = category === "all" ? null : tours.find((x) => x.key === category) || otours[0];
  const split = (value) => String(value || "").split("/").map((x) => x.trim()).filter(Boolean);

  const sortRounds = (rounds) => [...(rounds || [])].sort((a, b) => {
    if ((a.date || "") !== (b.date || "")) return (a.date || "") < (b.date || "") ? 1 : -1;
    const ca = a.champ ? 1 : 0;
    const cb = b.champ ? 1 : 0;
    if (ca !== cb) return cb - ca;
    return (parseInt(b.round) || 0) - (parseInt(a.round) || 0);
  });

  const roundMatches = (tour, round) => {
    if (season && round.season !== season) return false;
    const normalized = query.trim().toLowerCase();
    if (!normalized) return true;
    return [
      tour.label,
      round.eventName,
      round.date,
      round.round,
      round.season,
      round.rule,
      round.win,
      round.ru,
      ...(round.winMembers || []),
      ...(round.ruMembers || []),
      ...(round.sf || []),
      ...((round.sfMembers || []).flat ? (round.sfMembers || []).flat() : []),
      ...(round.rosters || []).flatMap((roster) => roster.pokemon || []),
    ].join(" ").toLowerCase().includes(normalized);
  };

  const openRoundEditor = () => {
    if (!selectedTour?.legacy) return;
    setModal({
      type: "rounds",
      title: selectedTour.label,
      rounds: selectedTour.legacy.rounds,
      seasons: (data.seasons || []).map((season) => season.name),
      build: (rounds) => syncTournamentRounds(data, selectedTour.key, rounds),
    });
  };

  const renderRound = (tour, r, key) => {
    const championSeries = Boolean(r.championSeries || r.champ);
    const runnerUps = Array.isArray(r.ru) ? r.ru : split(r.ru);
    const rule = displayRecordMeta(r.rule);
    const partyRows = r.team ? buildTeamPartyPreviewRows(r) : buildIndividualPartyPreviewRows(r);
    const toggleable = r.source === "normalized" && partyRows.length > 0;
    const won = !r.team && partyRows.find((row) => row.placement === "win" && row.roster?.pokemon?.length);
    const expanded = openRounds.has(key);
    const toggle = () => setOpenRounds((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
    const championshipEmphasis = championSeries && r.championshipPhase !== "qualifier";
    // 대회 이름은 다른 화면과 같은 조립 이름("37회 파이컵 팀전 리전 워즈")을 쓴다. 이름이 이미 말한 것은 회색 줄에서 뺀다.
    // 시즌은 장의 머리가 말하므로 줄마다 다시 쓰지 않는다. 챔피언스 시리즈는 회차를 쓰지 않는다(트레이너 이력과 같은 규칙). 예전 기록은 회차와 리그로 이름을 짓는다.
    const rl = championSeries ? "" : r.round || "";
    const title = championSeries ? t("챔피언스 시리즈") : r.eventName || (!rl ? leagueTitle(tour.label) : /^\d+$/.test(String(rl)) ? t("{0}회 {1}", [rl, leagueTitle(tour.label)]) : `${rl} ${leagueTitle(tour.label)}`);
    const meta = [formatDate(r.date), championshipEmphasis && t("챔피언스 시리즈"), r.team && t("팀전"), rule]
      .filter((part, i, all) => part && !title.includes(part) && all.indexOf(part) === i).join(sep());
    const head = <span className="r2-head"><span className="r2-title">{title}</span>{meta && <span className="r2-meta">{meta}</span>}</span>;
    /* 순위마다 한 줄: 왼쪽은 순위의 말(작게, 흐리게), 오른쪽은 이름(우승은 20). 팀전은 팀마다 줄을 나눈다. */
    const resultLines = (lines) => (
      <div className="r2-res">
        {lines.map(([placement, label, entries]) => entries.map((entry, k) => (
          <div className={"r2-line " + placement} key={`${placement}:${k}`}>
            <span className="r2-rk">{k === 0 ? label : ""}</span>
            <span className="r2-names">
              {entry.names.map((name, n) => {
                const cls = "r2-name" + (placement === "win" ? " win" : "");
                // a trainer's name is a door to the trainer's sheet; a team's name is not a trainer
                return entry.trainers && onName && profileOf(snapshot, name)
                  ? <button type="button" key={`${name}:${n}`} className={cls + " rc-name-link"} onClick={() => onName(name)}>{name}</button>
                  : <span key={`${name}:${n}`} className={cls}>{name}</span>;
              })}
              {/* a team's members always take the line under its name, as a grey line with commas, so no strip wraps differently */}
              {entry.members?.length > 0 && <span className="r2-mems">{entry.members.join(sep())}</span>}
            </span>
          </div>
        )))}
      </div>
    );
    const individualResults = () => resultLines([
      ["win", t("우승"), partyRows.filter((row) => row.placement === "win")],
      ["ru", t("준우승"), partyRows.filter((row) => row.placement === "ru")],
      ["sf", t("4강"), partyRows.filter((row) => row.placement === "sf")],
    ].filter(([, , rows]) => rows.length > 0).map(([placement, label, rows]) => [placement, label, [{ names: rows.map((row) => row.name), trainers: true }]]));
    const teamResults = () => resultLines([
      ["win", t("우승"), [{ names: r.win ? [displayTeamName(r.win)] : [], members: r.winMembers }]],
      ["ru", t("준우승"), (runnerUps.length > 0 || r.ruMembers?.length > 0) ? [{ names: runnerUps[0] ? [displayTeamName(runnerUps[0])] : [], members: r.ruMembers }] : []],
      ["sf", t("4강"), (r.sf || []).map((nm, k) => ({ names: nm ? [displayTeamName(nm)] : [], members: (r.sfMembers || [])[k] }))],
    ]);
    return (
      <li className={"pn round2" + (championshipEmphasis ? " champ" : "") + (won ? " with-six" : "")} key={key}>
        <div className="r2-main">
          {head}
          {!r.team && individualResults()}
          {r.team && teamResults()}
          {won && <button type="button" className="r2-six" onClick={() => onParty({ roster: won.roster })} aria-label={t("{0} 파티 보기, {1}||person", [won.name, won.roster.pokemon.join(sep())])}><Six party={rosterParty(won.roster)} /></button>}
          {/* one way to open the parties for every event: a line that names what it opens */}
          {toggleable && (
            <button type="button" className="records-round-toggle" aria-expanded={expanded} onClick={toggle}>
              <span className="records-round-summary">{r.team ? t("팀원별 공식 파티") : t("입상자별 공식 파티")}</span>
              <span className="records-round-chevron" aria-hidden="true"><Icon n="chev" size={16} /></span>
            </button>
          )}
          {toggleable && expanded && (
            <FoldOut as="ul" className="records-round-detail stack">
              {partyRows.map((row, index) => {
                const roster = row.roster?.pokemon?.length ? row.roster : null;
                const line = [row.label, row.teamName && displayTeamName(row.teamName), !roster && t("파티 미제출")].filter(Boolean).join(sep());
                // 파티는 이름 대신 여섯 마리의 그림으로 읽는다. 이름은 읽는 사람을 위해 라벨에 남긴다.
                const Box = roster ? "button" : "div";
                return <li key={`${row.placement}:${row.name}:${index}`}>
                  <Box {...(roster ? { type: "button", onClick: () => onParty({ roster }), "aria-label": t("{0} 파티 보기, {1}||person", [row.name, (roster.pokemon || []).join(sep())]) } : {})} className="pn rc-party-row">
                    <span className="rc-party-who"><b className="t15">{row.name}</b><span className="t12 dim">{line}</span></span>
                    {roster && <span className="rc-party-six" aria-hidden="true">{rosterParty(roster).map((m, k) => <span className="stand rc-party-mon" key={k}><i className="floor" /><Mon src={m.img} small /></span>)}</span>}
                  </Box>
                </li>;
              })}
            </FoldOut>
          )}
        </div>
      </li>
    );
  };

  const allRows = otours.flatMap((tour) =>
    sortRounds(tour.rounds)
      .filter((round) => roundMatches(tour, round))
      .map((round, index) => ({ tour, round, key: `${tour.key}:${round.id || index}` }))
  ).sort((a, b) => {
    if ((a.round.date || "") !== (b.round.date || "")) return (a.round.date || "") < (b.round.date || "") ? 1 : -1;
    return (parseInt(b.round.round) || 0) - (parseInt(a.round.round) || 0);
  });

  if (!otours.length) return <Empty title={t("대회 기록이 없습니다.")} />;
  // the newest 20 first, then N개 전체 보기 as the trainers' list does; a search shows all it finds (2026-11-23 audit, Q-14)
  const allShown = showAll || season !== "" || query.trim() !== "";
  const shownRows = allShown ? allRows : allRows.slice(0, stood ? LIST_SHOWN : 4);

  /* 59개 대회가 같은 블록으로 이어지지 않도록 시즌마다 장을 나눈다: 굵은 줄 위에 시즌 이름 32와 그 시즌의 대회 수를 가는 큰 숫자로.
     시즌이 없는 옛 기록은 연도로 묶는다. items 는 이미 최신순이다. */
  const chapterOf = (round) => {
    const year = String(round.date || "").match(/\d{4}/)?.[0];
    return displaySeasonLabel(round.season) || (year ? t("{0}년", [year]) : "");
  };
  const withChapters = (items, roundOf, render, countFrom = items) => {
    const counts = new Map();
    countFrom.forEach((item) => { const c = chapterOf(roundOf(item)); counts.set(c, (counts.get(c) || 0) + 1); });
    let last = null;
    return items.flatMap((item, i) => {
      const c = chapterOf(roundOf(item));
      const head = c && c !== last ? [<li className="rc-chapter" data-rise key={`chapter:${c}:${i}`}>
        <h3 className="t32 chapter">{c}</h3>
        <span className="rc-chapter-n"><Fig value={String(counts.get(c))} h={52} label={t("{0}회||events", [counts.get(c)])} /><span className="t15">{t("회||events", [counts.get(c)])}</span></span>
      </li>] : [];
      last = c;
      return [...head, render(item)];
    });
  };

  return (<>
    {/* the search, the kinds and the season in the order the trainers' tab has them (2026-12-23) */}
    <div className="ctl-row rc-tour-tools">
      {/* the search always keeps its place, so picking a kind never moves the chips (2026-11-24, the owner: the search went and the
          chips jumped left). It searches every event: typing goes back to 전체, and picking a kind clears what was typed */}
      <ListSearch q={query} setQ={setQuery} placeholder={t("대회명, 시즌, 룰, 입상자, 포켓몬 검색")} count={selectedTour ? sortRounds(selectedTour.rounds).filter((r) => roundMatches(selectedTour, r)).length : allRows.length} />
      <Chips value={selectedTour ? selectedTour.key : "all"} onChange={setCategory} label={t("대회 종류")}
        options={[["all", t("전체 {0}", [(snapshot.archives || []).length])], ...otours.map((tour) => [tour.key, `${leagueName(tour.label)} ${(tour.rounds || []).length}`])]} />
      {seasons.length > 1 && <Dropdown value={season} onChange={setSeason} ariaLabel={t("시즌")} options={[{ value: "", label: t("모든 시즌") }, ...seasons.map((s) => ({ value: s, label: displaySeasonLabel(s) }))]} />}
    </div>

    {selectedTour ? (() => {
      const tourRounds = sortRounds(selectedTour.rounds).filter((r) => roundMatches(selectedTour, r));
      return <div key={category}>
        {admin && selectedTour.legacy && <div className="rc-admin rc-admin-links"><Button variant="link" onClick={openRoundEditor}>회차 편집</Button></div>} {/* // i18n-keep: 관리자만 봄 */}
        {tourRounds.length ? <ul className="stack rc-rounds">
          {withChapters(tourRounds.map((r, i) => [r, r.id || i]), ([r]) => r, ([r, key]) => renderRound(selectedTour, r, key))}
        </ul> : <Empty title={t("검색 결과가 없습니다.")} />}
      </div>;
    })() : (
      <>
        {allRows.length ? (
          <>
            <ul className="stack rc-rounds">
              {withChapters(shownRows, (row) => row.round, ({ tour, round, key }) => renderRound(tour, round, key), allRows)}
            </ul>
            {!allShown && allRows.length > LIST_SHOWN && <div className="rc-more"><Button variant="second" line onClick={() => setShowAll(true)}>{t("{0}개 전체 보기", [allRows.length])}</Button></div>}
          </>
        ) : <Empty title={t("검색 결과가 없습니다.")} />}
      </>
    )}
  </>);
}

/* ============================== POKEMON ============================== */
/* 포켓몬은 도감처럼 카드로 고른다. 카드를 누르면 많이 쓴 구성과, 누가 어느 대회에서 어떤 샘플을 썼는지가 열린다. */
const pokemonRank = (snapshot, pokemon) => snapshot.pokemon.findIndex((p) => p.entries === pokemon.entries) + 1;
function PokemonView({ snapshot, onOpen }) {
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const normalized = query.trim().toLowerCase();

  const visible = snapshot.pokemon.filter((p) => p.name.toLowerCase().includes(normalized));
  const rankOf = (pokemon) => pokemonRank(snapshot, pokemon);

  if (!snapshot.pokemon.length) {
    return <Empty title={t("기록에 연결된 파티 엔트리가 없습니다.")} />;
  }
  /* the grid is three across on a phone and six on a desktop: the first screenful is a whole number of both rows, so its last line
     never stands with empty cells (2026-11-10: 20 left two of three, and two of six) */
  const GRID_SHOWN = 24;
  const rows = all || normalized ? visible : visible.slice(0, GRID_SHOWN);

  return (
    <div className="rc-list">
      <ListSearch q={query} setQ={setQuery} placeholder={t("포켓몬 검색")} count={visible.length} />
      {visible.length ? (
        <div className="rc-mons">
          {rows.map((pokemon) => (
            <button type="button" className="pn stand rc-mon" key={pokemon.name} onClick={() => onOpen(pokemon.name)} aria-label={t("{0}, {1}위, {2}회 등록", [pokemon.name, rankOf(pokemon), pokemon.entries])}>
              <span className="rc-mon-rank">{rankOf(pokemon)}</span>
              <Mon src={pictureOf(pokemon.name, pokemon.spriteName)} />
              <span className="floor rc-band"><b className="t15">{pokemon.name}</b><span className="t12 dim num">{t("{0}회||times", [pokemon.entries])}</span></span>
            </button>
          ))}
        </div>
      ) : <Empty title={t("검색 결과가 없습니다.")} />}
      {!all && !normalized && visible.length > GRID_SHOWN && (
        <div className="rc-more"><Button variant="second" line onClick={() => setAll(true)}>{t("{0}종 전체 보기", [visible.length])}</Button></div>
      )}
    </div>
  );
}

/* A figure read as a bar on its track, the calculator's bar (DESIGN.md "Records"): the name (a move's type tag before it), the bar, the
   figure. share is 0 to 1. In a ranking the sole leader inverts, as the record holder does. */
function BarRow({ name, tag, note, share, value, top = false, keyed = false, onClick }) {
  const Box = onClick ? "button" : "div";
  return (
    <Box {...(onClick ? { type: "button", onClick } : {})} className={(top ? "inv" : "pn") + " rc-bar" + (keyed ? " keyed" : "")}>
      <span className="rc-bar-name">{tag}<b className="t15">{name}</b>{note && <span className="t12 dim reg">{note}</span>}</span>
      <Bar value={share} />
      <b className="t15 num rc-bar-fig">{value}</b>
    </Box>
  );
}
const typeTag = (type) => type ? <TypeMark id={type.toLowerCase()} label={TYPE_KO[type] || type} /> : null;
/* a ranking as bars: its label, then the rows ([{ key, name, tag, note, count, rate }], most first); columns runs them down two columns */
function BarGroup({ label, rows, total, unit = "%", columns = 1 }) {
  const lead = rows.length > 1 && rows[0].count > rows[1].count;
  return (
    <div className="rc-group">
      <div className="tb-subhead"><span className="t12 dim">{label}</span></div>
      <div className={"stack rc-bars" + (columns > 1 ? " two" : "")} style={{ "--rows": Math.ceil(rows.length / columns) }}>
        {rows.map((row, i) => <BarRow key={row.key} name={row.name} tag={row.tag} note={row.note} share={row.count / total}
          value={unit === "%" ? `${row.rate}%` : `${row.count}${unit}`} top={lead && i === 0} onClick={row.onClick} />)}
      </div>
    </div>
  );
}

/* The Pokémon sheet (2026-11-04; its head redrawn 2026-12-24): the rank's figure, the facts and the Pokémon stand on one lit rule across
   the sheet; on a phone the figure and the Pokémon share it and the facts follow. Then its statistics as bars: its base stats, the points
   the samples gave it, and the moves, items, abilities and natures they chose. The samples and parties follow as doors. */
function PokemonSheet({ snapshot, pokemon, rank, backLabel = "", onBack = null, onClose, onParty, onTrainer, onPokemon }) {
  const samples = useMemo(() => pokemonSamples(snapshot.rosters, pokemon.name), [snapshot.rosters, pokemon.name]);
  const usage = useMemo(() => sampleUsage(samples), [samples]);
  const display = useTeamDisplay(true);
  const detail = display && display !== "error" ? display.detailData : null;
  const dex = detail && pokemon.spriteName ? dexRecord(detail, { name: pokemon.spriteName }) : null;
  // the points each sample gave, averaged per stat (the party sheet's model, so a mega or a form reads as it was saved)
  const spread = useMemo(() => {
    if (!detail || !samples.length) return null;
    const rows = samples.map(({ roster, set }) => rosterSheet(roster, display, set)[0]).filter(Boolean);
    return rows.length ? { n: rows.length, avg: STAT_KEYS.map((key, k) => rows.reduce((sum, row) => sum + row.stats[k].sp, 0) / rows.length) } : null;
  }, [samples, display]);
  const named = (rows, read) => rows.map((row) => ({ ...row, key: row.id, ...read(row.id) }));
  const effect = (a) => a?.plus ? `${STAT_LABELS[a.plus]}↑ ${STAT_LABELS[a.minus]}↓` : t("보정 없음");
  const [more, setMore] = useState(false);
  const [subTab, setSubTab] = useState("overview");
  const total = dex ? STAT_KEYS.reduce((sum, key) => sum + (dex.baseStats?.[key] || 0), 0) : 0;
  const door = (name) => onTrainer && profileOf(snapshot, name) ? () => onTrainer(name) : undefined;
  const trainers = pokemon.trainers.slice(0, 8).map((t) => ({ key: t.name, name: t.name, count: t.entries, onClick: door(t.name) }));
  const battle = useBattleUsage(dex);
  return (
    <Modal title={pokemon.name} hint={dex ? t("{0}, 전국도감 {1}", [dex.name, String(dex.num).padStart(4, "0")]) : undefined} record action={<ShareHere title={pokemon.name} />} className="rc-sheet wide" onClose={onClose}>
      <div className="rc-profile">
        {backLabel && onBack && <BackLink to={backLabel} onClick={onBack} />}
        <div className="rc-pk-top">
          <SheetFig label={t("채용 순위")} value={rank} unit={t("위")} />
          <Facts rows={[
            ...(dex ? [[t("타입"), <span className="rc-pk-types">{dex.types.map((type) => <React.Fragment key={type}>{typeTag(type)}</React.Fragment>)}</span>]] : []),
            [t("채용률"), `${Math.round(pokemon.entryRate)}%`], [t("등록 엔트리"), `${pokemon.entries}${t("회")}`],
            [t("사용 트레이너"), `${pokemon.trainerCount}${t("명")}`], [t("우승 엔트리"), `${pokemon.wins}${t("회")}`],
          ]} />
          <span className="stand"><Mon src={pictureOf(pokemon.name, pokemon.spriteName)} /></span>
        </div>
        <div className="rc-subtabs"><TabsLine value={subTab} onChange={setSubTab} label={t("포켓몬 정보")} options={[["overview", t("개요")], ["builds", t("구성")], ["trainers", t("트레이너")]]} /></div>
        {subTab === "overview" && <>
        <p className="t12 dim reg rc-lead-note">
          {t("채용률 {0}%는 저장된 파티 엔트리 {1}개를 기준으로 계산합니다.", [pokemon.entryRate.toFixed(1), snapshot.rosters.length])}
          {battle ? t(" 아래의 선출과 승률은 사이트 배틀과 운영진이 남긴 경기의 선출을, 선봉은 사이트 배틀만 셉니다.") : t(" 이 포켓몬의 공식 경기 선출 기록은 아직 없습니다.")}
        </p>

        {battle && <section className="rc-sec" aria-labelledby="rc-pk-bt-h">
          <SectionHead id="rc-pk-bt-h" title={t("공식 경기")} />
          <div className="stack">
            <Counter label={t("승률")} value={Math.round(battle.wins / battle.picked * 100)} unit="%" h={52} />
            <Row title={t("선출||Picked")} value={<span className="t15 tnum">{battle.picked}{t("판")}</span>} />
            <Row title={t("선봉")} value={<span className="t15 tnum">{battle.leads}{t("판")}</span>} />
          </div>
        </section>}

        {dex && <section className="rc-sec" aria-labelledby="rc-pk-st-h">
          <SectionHead id="rc-pk-st-h" title={t("능력치")} />
          <div className="rc-pk-cols" style={{ "--n": spread ? 2 : 1 }}>
            <div className="rc-group">
              <div className="tb-subhead"><span className="t12 dim">{t("종족값")}</span><b className="t12">{t("합계 {0}", [total])}</b></div>
              <div className="stack">{STAT_KEYS.map((key) => <BarRow key={key} keyed name={STAT_LABELS[key]} share={(dex.baseStats?.[key] || 0) / 200} value={dex.baseStats?.[key] ?? ""} />)}</div>
            </div>
            {spread && <div className="rc-group">
              <div className="tb-subhead"><span className="t12 dim">{t("평균 능력 포인트 (샘플 {0}개)", [spread.n])}</span><b className="t12">{t("한 능력 최대 32")}</b></div>
              <div className="stack">{STAT_KEYS.map((key, k) => <BarRow key={key} keyed name={STAT_LABELS[key]} share={spread.avg[k] / 32} value={Math.round(spread.avg[k] * 10) / 10} />)}</div>
            </div>}
          </div>
        </section>}

        </>}
        {subTab === "builds" && <>
        {samples.length > 0 && <section className="rc-sec" aria-labelledby="rc-pk-use-h">
          <SectionHead id="rc-pk-use-h" title={t("많이 쓴 구성 (샘플 {0}개 기준)", [samples.length])} />
          {detail ? <div className="rc-pk-use">
            <BarGroup label={t("기술")} columns={2} total={usage.total} rows={named(usage.moves.slice(0, 8), (id) => ({ name: moveName(detail, id), tag: typeTag(detail.moves?.[id]?.type) }))} />
            <div className="rc-pk-cols" style={{ "--n": 3 }}>
              <BarGroup label={t("도구||Items")} total={usage.total} rows={named(usage.items.slice(0, 3), (id) => ({ name: itemName(detail, id) }))} />
              <BarGroup label={t("특성||Abilities")} total={usage.total} rows={named(usage.abilities.slice(0, 3), (id) => ({ name: abilityName(id) }))} />
              <BarGroup label={t("성격")} total={usage.total} rows={named(usage.natures.slice(0, 3), (id) => {
                const a = ALIGNMENTS.find((x) => x.id === id);
                return { name: natureName(a), note: effect(a) };
              })} />
            </div>
          </div> : display === "error" ? <ErrorNote>{t("배틀 데이터를 불러오지 못해 구성을 보여 줄 수 없습니다.")}</ErrorNote> : <Loader small />}
        </section>}

        {samples.length > 0 && <section className="rc-sec" aria-labelledby="rc-pk-sm-h">
          <SectionHead id="rc-pk-sm-h" title={t("사용한 샘플")} />
          <div className="stack">
            {(more ? samples : samples.slice(0, 8)).map(({ roster, set }) => (
              <Row key={roster.id} title={roster.owner} line={[formatDate(roster.date), rosterTitle(roster), ...(detail ? [set.item_id && itemName(detail, set.item_id), set.ability_id && abilityName(set.ability_id)] : [])].filter(Boolean).join(sep())} onClick={() => onParty({ roster, set })} />
            ))}
          </div>
          {!more && samples.length > 8 && <div className="rc-more"><Button variant="second" line onClick={() => setMore(true)}>{t("{0}개 전체 보기", [samples.length])}</Button></div>}
        </section>}
        {samples.length === 0 && <Empty title={t("등록된 샘플이 없습니다.")} />}</>}
        {subTab === "trainers" && <>
        <section className="rc-sec" aria-labelledby="rc-pk-tr-h">
          <SectionHead id="rc-pk-tr-h" title={t("많이 등록한 트레이너")} />
          <BarGroup label={t("등록 엔트리 {0}회 중", [pokemon.entries])} unit={t("회")} total={pokemon.entries} rows={trainers} />
        </section>
        <section className="rc-sec" aria-labelledby="rc-pk-pt-h">
          <SectionHead id="rc-pk-pt-h" title={t("함께 많이 등록된 포켓몬")} />
          {pokemon.partners.length
            ? <CountList items={pokemon.partners.slice(0, 6)} sprites={snapshot.pokemon} onOpen={onPokemon} />
            : <Empty title={t("동반 엔트리 기록이 없습니다.")} />}
        </section>

        {pokemon.champions.length > 0 && (
          <section className="rc-sec" aria-labelledby="rc-pk-ch-h">
            <SectionHead id="rc-pk-ch-h" title={t("역대 챔피언 엔트리")} />
            <div className="stack">
              {pokemon.champions.map((item, index) => <Row key={`${item.gen}:${index}`} title={`${generationWord(item.gen)} ${item.name}`} line={item.season} onClick={door(item.name)} />)}
            </div>
          </section>
        )}
        </>}
      </div>
    </Modal>
  );
}

/* ============================== RANKING HUB ==============================
   컨트롤은 하나: [현재 시즌 | 누적 랭킹] 과 지난 기록 목록(지난 시즌, 클래식 누적).
   처음에는 현재 시즌을 보여 준다. 시즌 중인 회원이 궁금한 것은 이번 시즌 순위다. */
function RankingHub({ snapshot, data, admin, setModal, save, onName }) {
  const seasons = snapshot.ranking?.seasons || data.seasons || [];
  const eras = snapshot.ranking?.series || data.rankings || [];
  const normalizedMode = seasons.some((row) => row.source === "normalized") || eras.some((row) => row.source === "normalized");
  // 정규화 기록은 최신 시즌이 맨 앞, 예전 기록은 맨 뒤에 있다.
  const seasonOrder = (normalizedMode ? seasons.map((x, i) => i) : seasons.map((x, i) => i).reverse());
  const current = seasonOrder[0];
  const views = [
    ...seasonOrder.map((i) => ({ id: `s:${i}`, label: displaySeasonLabel(seasons[i].name), season: seasons[i] })),
    ...eras.map((era, i) => ({ id: `e:${era.key}`, label: i === 0 ? t("누적 랭킹") : t("{0} 누적", [displaySeasonLabel(era.label)]), era })),
  ];
  const primary = [views.find((v) => v.id === `s:${current}`), views.find((v) => v.era)].filter(Boolean);
  const [sel, setSel] = useState(null);
  const view = views.find((v) => v.id === sel) || primary[0];

  // the legacy standings editor of the view shown (an era's ranking or a season's results), moved up from RankView and SeasonView
  const editStandings = !admin || !view ? null
    : view.era ? (view.era.source !== "normalized" ? { label: "이 시기 랭킹 수정", open: () => setModal({ // i18n-keep: 관리자만 봄
      type: "standings", title: view.era.label + " 랭킹", rows: view.era.rows, // i18n-keep: 관리자만 봄
      build: (rows) => ({ ...data, rankings: (data.rankings || []).map((x) => x.key === view.era.key ? { ...x, rows } : x) }),
    }) } : null)
    : view.season.source !== "normalized" ? { label: `${view.season.name} 성적 수정`, open: () => setModal({ // i18n-keep: 관리자만 봄
      type: "standings", title: view.season.name, rows: view.season.rows,
      build: (rows) => ({ ...data, seasons: (data.seasons || []).map((x) => x.name === view.season.name ? { ...x, rows } : x) }),
    }) } : null;
  const addEra = async () => {
    const name = (await sitePrompt({ title: "누적 탭 추가", label: "탭 이름", placeholder: "예: 클래식", confirmLabel: "추가" })) || ""; // i18n-keep: 관리자만 봄
    if (!name) return;
    const key = "r_" + uid();
    save({ ...data, rankings: [...(data.rankings || []), { key, label: name, rows: [] }] });
    setSel(`e:${key}`);
  };
  const addSeason = async () => {
    const name = (await sitePrompt({ title: "시즌 추가", label: "시즌 이름", placeholder: "예: YPL 시즌 3", confirmLabel: "추가" })) || ""; // i18n-keep: 관리자만 봄
    if (!name) return;
    save({ ...data, seasons: [...(data.seasons || []), { name, rows: [] }] });
    setSel(`s:${seasons.length}`);
  };

  return (
    <div className="rc-ranking">
      <div>
      <div className="rc-season">
        <div className="ctl-row">
          {primary.length >= 2 && <Chips value={view?.id || ""} onChange={setSel} label={t("기본 랭킹")} options={primary.map((v) => [v.id, v.label])} />}
          {views.length > primary.length && <Dropdown value={primary.some((v) => v.id === view?.id) ? "" : (view?.id || "")} placeholder={t("지난 시즌")} ariaLabel={t("시즌")} onChange={setSel} options={views.filter((v) => !primary.some((p) => p.id === v.id)).map((v) => ({ value: v.id, label: v.label }))} />}
        </div>
        {/* the operators' keys are links at the season line's end (Composing a screen 27, 28); the standings editor is this view's */}
        {admin && (!normalizedMode || editStandings) && <div className="rc-admin-links">
          {editStandings && <Button variant="link" onClick={editStandings.open}>{editStandings.label}</Button>}
          {!normalizedMode && <Button variant="link" onClick={addSeason}>시즌 추가</Button>}{/* // i18n-keep: 관리자만 봄 */}
          {!normalizedMode && <Button variant="link" onClick={addEra}>누적 탭 추가</Button>}{/* // i18n-keep: 관리자만 봄 */}
        </div>}
      </div>
      {!view ? <Empty title={t("랭킹 기록이 없습니다.")} />
        : view.era ? <RankView era={view.era} onName={onName} />
        : <SeasonView s={view.season} onName={onName} />}
      </div>
      {view && <PointRule />}
    </div>
  );
}

/* what a place is worth (2026-12-24, the owner's draft A), beside the ranking on a desktop and under it on a phone. The numbers are the
   policy the awards are written by, so what an operator changes on 운영 is said here too */
function PointRule() {
  const { points } = getIndividualPlacementPointPolicy({ event_type: "pokecup", division: "master" });
  return (
    <section className="rc-points" aria-labelledby="rc-points-h">
      <SectionHead id="rc-points-h" title={t("포인트")} />
      <div className="stack opens">
        {[[t("우승"), points.win], [t("준우승"), points.ru], [t("4강"), points.sf]].map(([place, n]) => (
          <Row key={place} title={place} value={<span className="rc-point"><Fig value={String(n)} h={40} /><span className="t12 dim">{t("점")}</span></span>} />
        ))}
      </div>
      <div className="rc-points-say t12 dim reg">
        <p>{t("팀전은 이 점수를 팀원 수로 나누고, 진행자가 깔끔한 점수로 조정합니다.")}</p>
        <p>{t("챔피언스 시리즈의 점수는 누적 랭킹에만 들어갑니다.")}</p>
        <p>{t("루키 리그와 파이컵 라이트는 점수가 없습니다.")}</p>
      </div>
    </section>
  );
}

function RankView({ era, onName }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rc-rank">
      <StandTable rows={era.rows} total={era.rows.length} onName={onName} open={open} onMore={() => setOpen(true)} />
    </div>
  );
}

function SeasonView({ s, onName }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rc-rank">
      {s.rows.length ? <StandTable rows={s.rows} total={s.rows.length} onName={onName} open={open} onMore={() => setOpen(true)} />
        : <Empty title={t("{0} 성적은 아직 없습니다.", [s.name])} />}
    </div>
  );
}
