import React, { useEffect, useState } from "react";
import { Row, SectionHead, Status } from "../../components/common/Board.jsx";
import Button from "../../components/common/Button.jsx";
import Icon from "../../components/common/Icon.jsx";
import Empty from "../../components/common/Empty.jsx";
import ErrorNote from "../../components/common/ErrorNote.jsx";
import Loader from "../../components/common/Loader.jsx";
import Pager from "../../components/common/Pager.jsx";
import { battleHref, endedByLine, formatWord, readSeat } from "../../services/battleService.js";
import { battleHistoryIds, forgetBattles, listBattlesById } from "../../services/battleWatch.js";
import { mergeBattles, readMyBattles } from "../../services/accountTeams.js";
import { siteConfirm } from "../../components/common/SiteDialog.jsx";
import { createBattleReader } from "../../services/battleLog.js";
import { formatDate } from "../../services/dateFormat.js";
import { stopIndex } from "../../services/battleReplay.js";
import { L, trainerName } from "../../services/battleLang.js";

/* 리플레이와 다시 찾기 (DESIGN.md "Battle", Replay; Finding a battle again).
   끝난 배틀은 무대 아래의 리플레이 줄로 이전 턴, 재생, 다음 턴을 오가고, 무대의 바닥선을 끌어 원하는 턴으로 간다. */

const stopWord = s => (s.end ? L("끝", "End") : s.turn === 0 ? L("선출", "Team preview") : L(`${s.turn}턴`, `Turn ${s.turn}`));

// the replay's controls stand back under the stage: small keys with their signs under the stage's foot, which is the track
const KEY = { sound: "M4 9h4l5-4v14l-5-4H4zM16 8.5a5 5 0 0 1 0 7l-1.4-1.4a3 3 0 0 0 0-4.2zM18.4 6a8.5 8.5 0 0 1 0 12L17 16.6a6.5 6.5 0 0 0 0-9.2z", mute: "M4 9h4l5-4v14l-5-4H4zM15.3 9.4l1.4-1.4 2.1 2.1 2.1-2.1 1.4 1.4-2.1 2.1 2.1 2.1-1.4 1.4-2.1-2.1-2.1 2.1-1.4-1.4 2.1-2.1z", prev: "M16 6l-9 6 9 6z", play: "M8 5l11 7-11 7z", pause: "M8 5h3v14H8zM13 5h3v14h-3z", next: "M8 6l9 6-9 6z",
  full: "M4 4h6v2H6v4H4zM14 4h6v6h-2V6h-4zM4 14h2v4h4v2H4zM18 14h2v6h-6v-2h4z", unfull: "M8 4h2v6H4V8h4zM14 4h2v4h4v2h-6zM4 14h6v6H8v-4H4zM14 14h6v2h-4v4h-2z" };
// each key names its keyboard key too (replayKey below), as Showdown's replays answer to theirs
const Key = ({ d, label, keys, hint, ...rest }) => <button type="button" className="bt-rkey" aria-label={label} title={`${label} (${hint})`} aria-keyshortcuts={keys} {...rest}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg></button>;
/* live: a battle still being played (중계), true while the stage follows it: its last key is 실시간, lit with the amber lamp while it
   stands there and the main key once the watcher went back, to come back. The track is the replay's own, nothing added to it */
export function ReplayBar({ stops, at, playing, onJump, onStep, onPlay, sound, awake, onSound, live, onLive, full, onFull }) {
  const i = stopIndex(stops, at);
  const last = stops.length - 1;
  const following = live === true;
  const prev = at > stops[i].at ? i : Math.max(0, i - 1);
  const turn = stops[i].turn, turns = Math.max(...stops.map(s => s.turn || 0));
  return (
    <div className="bt-replay" role="group" aria-label={L("리플레이", "Replay")}>
      {/* where the replay stands is the stage's own foot (2026-11-24, the owner's draft C: the timeline of ticks, faint squares, Mega
          diamonds and a numbered handle was too much to read): its hairline lit as far as the replay has played, dragged to any turn
          (the range input lies over it unseen) */}
      <span className="bt-replay-track" style={{ "--p": last ? i / last : 1 }}>
        <span className="bt-replay-rail" aria-hidden="true"><i /></span>
        <input type="range" min="0" max={last} step="1" value={following ? last : i} onChange={e => { const k = Number(e.target.value); if (live !== undefined && k >= last) onLive(); else onJump(stops[k].at); }}
          aria-label={L("리플레이 위치", "Replay position")} aria-valuetext={stopWord(stops[i])} />
      </span>
      {/* the keys under it: 이전 턴, 재생, 다음 턴 (처음 and 끝 answer Home and End), the turn as words, the sound and the full screen
          quiet at the end */}
      <div className="bt-replay-keys">
        <Key d={KEY.prev} label={L("이전 턴", "Previous turn")} keys="ArrowLeft" hint="←" onClick={() => onJump(stops[prev].at)} disabled={at <= stops[0].at} />
        <Key d={playing ? KEY.pause : KEY.play} label={playing ? L("일시정지", "Pause") : live !== undefined ? L("재생", "Play") : i >= last ? L("처음부터 재생", "Play from the start") : L("재생", "Play")} keys="Space" hint="Space" aria-pressed={playing} onClick={onPlay}
          disabled={following} className={"bt-rkey main" + (playing ? " on" : "")} />
        <Key d={KEY.next} label={L("다음 턴", "Next turn")} keys="ArrowRight" hint="→" onClick={onStep} disabled={following || i >= last} />
        {live !== undefined && <button type="button" className={"bt-rkey bt-rlive" + (following ? " on-air" : " main")} onClick={following ? undefined : onLive} aria-pressed={following} title={L("실시간 (End)", "Live (End)")}>
          {following && <i className="lamp sig" aria-hidden="true" />}{L("실시간", "Live")}</button>}
        <span className="bt-replay-turn" aria-hidden="true">{turn > 0 ? L(<><b>{turn}</b>{` / ${turns}턴`}</>, <>Turn <b>{turn}</b>{` / ${turns}`}</>) : <b>{L("선출", "Team preview")}</b>}</span>
        {/* the sound, as Showdown's replays keep it with the playback: lit while the page is still silent and waits for a press */}
        <Key d={sound && awake ? KEY.sound : KEY.mute} label={sound && awake ? L("소리 끄기", "Sound off") : L("소리 켜기", "Sound on")} keys="M" hint="m"
          onClick={onSound} className={"bt-rkey bt-rsound" + (sound && !awake ? " main" : "")} />
        {/* 전체화면 (2026-11-21, the user: "유튜브에서 배틀 영상을 보듯이"): the last key, as a video player keeps it */}
        {onFull && <Key d={full ? KEY.unfull : KEY.full} label={full ? L("전체화면 끝내기", "Exit full screen") : L("전체화면", "Full screen")} keys="F" hint="f" aria-pressed={full} onClick={onFull} />}
      </div>
    </div>
  );
}

/* the replay's keyboard, after Showdown's replays (k, j, l, Shift for first and last, < > for speed, m for sound) with the arrows,
   Home and End beside them. A key typed into a field, with a modifier, or a space on a focused key is left to the page */
const REPLAY_KEYS = { " ": "play", k: "play", ArrowLeft: "prev", j: "prev", ArrowRight: "next", l: "next", Home: "first", J: "first", End: "last", L: "last", "<": "slower", ">": "faster", m: "sound", f: "full" };
export function replayKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return null;
  const t = e.target;
  if (t?.closest?.("input, textarea, select, [contenteditable], dialog, [role=dialog]")) return null;
  if (e.key === " " && t?.closest?.("button, summary, a, [role=button]")) return null;
  return REPLAY_KEYS[e.key] || null;
}

// the replay as a text file: the game's own words turn by turn, then Showdown's protocol, which any Showdown reader can play
export function downloadReplay({ row, log, res, perspective, names }) {
  const reader = createBattleReader({ text: res.text, moves: res.detail.moves, pokedex: res.detail.pokedex, trainerName, perspective });
  const out = [
    L(`${names.p1} 대 ${names.p2}`, `${names.p1} vs ${names.p2}`),
    L(`${row.kind === "official" ? "공식" : row.kind === "cpu" ? "컴퓨터와의" : "친선"} 배틀`, `${row.kind === "official" ? "Official" : row.kind === "cpu" ? "Computer" : "Friendly"} battle`) + `, ${formatWord(row.format_id)}, ${formatDate(row.created_at)}`,
    row.winner === "tie" ? L("무승부", "Draw") : row.winner ? L(`${names[row.winner]} 승리`, `${names[row.winner]} wins`) : "",
    // a battle with the computer has no page of its own to link to
    row.kind === "cpu" ? "" : new URL(battleHref(row.id), window.location.href).href,
  ];
  for (const line of String(log).split("\n")) {
    const { lines, event } = reader.read(line);
    if (event?.verb === "turn") out.push("", L(`${event.turn}턴`, `Turn ${event.turn}`));
    out.push(...lines);
  }
  out.push("", L("쇼다운 기록", "Showdown log"), String(log));
  const url = URL.createObjectURL(new Blob([out.join("\n")], { type: "text/plain;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `ypl-battle-${row.id}.txt` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------- finding a battle again: the ones being played now, and the ones this device played or watched ---------- */
const kindLine = b => [b.kind === "official" ? L("공식", "Official") : L("친선", "Friendly"), formatWord(b.format_id), formatDate(b.updated_at), b.turn ? L(`${b.turn}턴`, `${b.turn} turns`) : ""].filter(Boolean).join(", ");
const endedBy = b => L(endedByLine(b), ({ forfeit: "Forfeit", timeout: "Timeout", void: "Void" })[b?.ended_by] || "");
const vs = b => L(`${b.p1_name} 대 ${b.p2_name || "상대 대기"}`, `${b.p1_name} vs ${trainerName(b.p2_name) || "Waiting for opponent"}`);
function result(b) {
  if (b.status === "waiting") return <span className="t12 dim">{L("대기", "Waiting")}</span>;
  if (b.status === "active") return <Status live>{L("진행 중", "Live")}</Status>;
  // my_side: the account's seat (my_battles), for a battle this device holds no seat of
  const side = b.my_side || readSeat(b.id)?.side;
  if (!side || b.winner === "tie") return <span className="t12 dim">{b.winner === "tie" ? L("무승부", "Draw") : L("종료", "Ended")}</span>;
  const won = b.winner === side;
  return <span className={"rc-place t12" + (won ? " inv" : " dim")}>{won ? L("승리", "Win") : L("패배", "Loss")}</span>;
}
function BattleRows({ rows, onOpen }) {
  return <div className="stack">
    {rows.map(b => <Row key={b.id} title={vs(b)}
      line={[kindLine(b), endedBy(b)].filter(Boolean).join(", ")}
      value={result(b)} onClick={() => onOpen(b.id)}
      label={`${vs(b)}, ${b.status === "active" ? L("관전", "Watch") : b.status === "ended" ? L("리플레이 보기", "Watch replay") : L("열기", "Open")}`} />)}
  </div>;
}
/* the battle page's 기록 tab (2026-11-10: the list stood under 배틀 열기's form and grew without end): twelve battles a page, the
   newest first, with the pager under them; a device with none says so on a panel. Signed in with Google once
   docs/db/account_teams.sql has run, the account's battles join this device's (2026-11-16, 시안 5의 A) as 내 배틀; until then, or
   signed out, the list is this device's alone, as before. Only this device's can be deleted from it */
const PAGE = 12;
export function BattleLists({ onOpen, onCleared }) {
  const [mine, setMine] = useState(null);
  const [account, setAccount] = useState(false);
  const [page, setPage] = useState(1);
  // a failed read of this device's battles stands as the error with 다시 불러오기 (false), never as an empty list
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    let on = true;
    setMine(null);
    Promise.all([listBattlesById(battleHistoryIds()).catch(() => false), readMyBattles().catch(() => null)])
      .then(([device, account]) => { if (!on) return; setAccount(Boolean(account)); setMine(device === false ? false : account ? mergeBattles(device, account) : device); });
    return () => { on = false; };
  }, [asked]);
  /* 기록 삭제 picks before it deletes (2026-11-06): the link turns the rows into checks (a 20 square leading each), 취소 leaves. Only
     a battle that is over can be picked: one still waiting or being played keeps its seat, so it stands muted without a check. Under
     the list 전체 선택 and the delete key join on the seam at 1 to 1.618, and the delete asks once. */
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState(() => new Set());
  const open = b => b.status === "waiting" || b.status === "active";
  // deletable: a battle over that this device alone keeps (the account's stay with the account)
  const here = new Set(battleHistoryIds());
  const mayForget = b => !open(b) && here.has(b.id) && !b.my_side;
  if (mine === null) return <Loader />;
  if (mine === false) return <ErrorNote action={L("다시 불러오기", "Reload")} onRetry={() => setAsked(n => n + 1)}>{L("배틀 기록을 불러오지 못했습니다.", "Couldn't load your battles.")}</ErrorNote>;
  if (!mine.length) return <Empty title={account ? L("아직 한 배틀이 없습니다.", "No battles yet.") : L("이 기기에서 한 배틀이 없습니다.", "No battles on this device yet.")} />;
  const done = mine.filter(mayForget);
  const pages = Math.ceil(mine.length / PAGE), cur = Math.min(page, pages);
  const shown = mine.slice((cur - 1) * PAGE, cur * PAGE);
  const toggle = id => setPicked(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const all = done.length > 0 && done.every(b => picked.has(b.id));
  const leave = () => { setPicking(false); setPicked(new Set()); };
  const remove = async () => {
    const ids = done.filter(b => picked.has(b.id)).map(b => b.id);
    if (!ids.length) return;
    if (!(await siteConfirm({ title: L(`배틀 기록 ${ids.length}개를 지울까요?`, `Delete ${ids.length} battle ${ids.length === 1 ? "record" : "records"}?`), body: L("이 기기의 목록에서만 지웁니다. 서버의 리플레이는 남습니다.", "They leave this device's list only. The replays stay on the server."), confirmLabel: L("삭제", "Delete"), danger: true }))) return;
    forgetBattles(ids);
    const gone = new Set(ids);
    setMine(list => list.filter(b => !gone.has(b.id)));
    leave();
    onCleared?.();
  };
  return <>
    {mine.length > 0 && <section className="bt-list" aria-labelledby="bt-mine-h">
      <SectionHead id="bt-mine-h" title={account ? L("내 배틀", "My battles") : L("이 기기의 배틀", "Battles on this device")} link={picking ? L("취소", "Cancel") : done.length ? L("기록 삭제", "Delete records") : undefined} onLink={picking ? leave : () => setPicking(true)} />
      {picking ? <>
        <div className="stack" role="group" aria-label={L("지울 배틀", "Battles to delete")}>
          {shown.map(b => {
            const can = mayForget(b), on = picked.has(b.id);
            return <Row key={b.id} className={"bt-pickrow" + (can ? "" : " off")} title={vs(b)}
              line={[kindLine(b), endedBy(b)].filter(Boolean).join(", ")}
              lead={can ? <span className={"box" + (on ? " on" : "")} aria-hidden="true">{on && <Icon n="check" size={16} />}</span> : <span className="box box--none" aria-hidden="true" />}
              value={result(b)} onClick={can ? () => toggle(b.id) : undefined}
              label={can ? `${vs(b)}, ${on ? L("선택됨", "selected") : L("선택 안 됨", "not selected")}` : undefined} />;
          })}
        </div>
        <div className="bt-pickkeys">
          <Button onClick={() => setPicked(all ? new Set() : new Set(done.map(b => b.id)))}>{all ? L("선택 해제", "Deselect all") : L("전체 선택", "Select all")}</Button>
          <Button onClick={remove} disabled={!picked.size}>{picked.size ? L(`${picked.size}개 삭제`, `Delete ${picked.size}`) : L("삭제", "Delete")}</Button>
        </div>
      </> : <BattleRows rows={shown} onOpen={onOpen} />}
      <div><Pager page={cur} pages={pages} onGo={setPage} /></div>
    </section>}
  </>;
}
