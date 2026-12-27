import React, { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Chips, Dock, TypeMark } from "../../components/common/Board.jsx";
import Fig from "../../components/common/Fig.jsx";
import { Busy } from "../../components/common/Loader.jsx";
import Button from "../../components/common/Button.jsx";
import { passOn } from "../../components/common/motion.js";
import { onSpriteError, spriteUrl } from "../../services/teamBuilderCore.js";
import { parseHP, toID } from "../../services/battleLog.js";
import { Gauge, Hp, LobbyStage, MoveRow, STATUS, STATUS_TYPE, nameOf, typesOf } from "./Stage.jsx";
import { maxPP, moveType } from "./battleWords.js";
import { sep, t } from "../../i18n/t.js";

/* 파티를 읽는 카드 (DESIGN.md "Battle", The party). 선출 화면과 배틀 중의 파티 정보가 같은 카드를 쓴다.
   내 포켓몬은 엔진이 가져온 그대로(특성, 도구, 네 기술과 남은 PP, 능력치), 상대는 보인 만큼(특성, 도구, 쓴 기술과 쓴 횟수).
   크기의 순서: 포켓몬과 이름이 가장 크고, 다음이 기술, 그 다음이 특성과 도구, 능력치는 가장 작게. */

const STAT_ROW = [["atk", () => t("공격")], ["def", () => t("방어")], ["spa", () => t("특공")], ["spd", () => t("특방")], ["spe", () => t("스피드")]];
const hpTone = share => (share <= .2 ? "type-fire" : share <= .5 ? "type-electric" : "type-grass");
const says = (res, table, id) => (id ? res.info?.[table]?.[toID(id)] || "" : "");
const named = (res, table, id) => (id ? res.text[table]?.[toID(id)]?.name || res.detail[table]?.[toID(id)]?.name || id : "");
const Types = ({ res, species }) => <span className="bt-card-types">
  {typesOf(res, species).map(t => <TypeMark key={t} id={toID(t)} label={res.text.types[t] || t} />)}
</span>;

/* one Pokémon. moves: [{ id, pp: "12/16" or "2회" or "" }]; known: what the viewer may see (false keeps ability and item unknown);
   pick: { order, onPick, off } when it is chosen from (a 도전의 탑 draft; the team preview has its own card, PickCard); explain: the ability and the item say what they do, in the
   games' own words (DESIGN.md "Battle", Information at hand). A foe not yet out is its head alone (2026-11-09: a note saying it had
   nothing to show stood six times over) */
export function MonCard({ res, species, hp, share, status, fainted, ability, item, moves, stats, pick, out, unseen, compact, explain }) {
  const Box = pick ? "button" : "div";
  const label = nameOf(res, species) + (fainted ? t(", 쓰러짐") : "") + (pick?.order ? t(", {0}번째로 선출", [pick.order]) : "");
  return <Box className={"bt-card" + (pick?.order ? " on" : "") + (pick?.off ? " off" : "") + (fainted ? " fnt" : "") + (out ? " out" : "") + (compact ? " compact" : "") + (unseen ? " unseen" : "")}
    {...(pick ? { type: "button", onClick: pick.onPick, "aria-pressed": Boolean(pick.order), disabled: pick.locked } : {})} aria-label={pick ? label : undefined}>
    <span className="bt-card-head">
      <span className="bt-card-pic"><img src={spriteUrl(species)} alt="" draggable="false" loading="lazy" onError={onSpriteError()} /></span>
      <span className="bt-card-id">
        <b className="bt-card-name">{nameOf(res, species)}</b>
        <Types res={res} species={species} />
      </span>
      {pick ? pick.order > 0 && <span className="bt-card-order" aria-hidden="true">{pick.order}</span>
        : <span className="bt-card-hp">
          <span className="bt-card-num">{fainted ? t("쓰러짐") : unseen ? "" : <Hp of={hp} />}</span>
          {status && !fainted && <span className={`bt-st type-${STATUS_TYPE[status] || "normal"}`}>{STATUS[status] || status}</span>}
        </span>}
    </span>
    {share != null && !unseen && <span className={`bt-hp ${hpTone(share)}`} aria-hidden="true"><b style={{ "--f": Math.max(0, Math.min(1, share)) }} /></span>}
    {unseen ? null : <>
      <span className="bt-card-facts">
        <span><small>{t("특성")}</small><b className={ability ? "" : "unknown"}>{ability ? named(res, "abilities", ability) : t("모름")}</b></span>
        <span><small>{t("도구")}</small><b className={item ? "" : "unknown"}>{item ? named(res, "items", item) : item === "" ? t("모름") : t("없음")}</b></span>
      </span>
      <span className="bt-card-moves">
        {moves.length ? moves.map(m => {
          const type = m.type || res.detail.moves[toID(m.id)]?.type || "Normal";
          return <MoveRow key={m.id} res={res} type={type} name={named(res, "moves", m.id)} pp={m.pp} empty={m.empty} />;
        }) : <span className="bt-card-note">{t("아직 보인 기술이 없습니다.")}</span>}
      </span>
      {explain && (says(res, "abilities", ability) || says(res, "items", item)) && <span className="bt-card-says">
        {says(res, "abilities", ability) && <span><b>{named(res, "abilities", ability)}</b>{says(res, "abilities", ability)}</span>}
        {says(res, "items", item) && <span><b>{named(res, "items", item)}</b>{says(res, "items", item)}</span>}
      </span>}
      {stats && <span className="bt-card-stats">{STAT_ROW.map(([k, word]) => <span key={k}><small>{word()}</small>{stats[k]}</span>)}</span>}
    </>}
  </Box>;
}

/* the team preview as one watching sees it (2026-11-18): the frame the players pick in (TeamPick), the other side's six on its strip
   over the court and the near side's under it, nobody out until the battle begins. Until then both sixes stood as two tables of
   cells over an empty page, the one screen of a battle with no stage */
export function WatchPick({ res, foe, own, foeName, ownName }) {
  return <div className="bt-preview board watch">
    <div className="bt-pv-stage">
      <FoeSix res={res} foe={foe} foeName={foeName} />
      <div className="bt-pv-room"><LobbyStage leads={[]} label={t("경기장||Battlefield")} /></div>
      <FoeSix res={res} foe={own} foeName={ownName} side="own" />
    </div>
  </div>;
}

// our brought Pokémon as cards, from the request: the whole set, with PP when it is known
/* the type each move goes out as for this Pokémon (its ability, its form, the weather and terrain now: battleWords.js moveType), as
   the move keys show it (feedback 2026-11-07: the party kept 하이퍼보이스 Normal under Pixilate) */
const asType = (res, id, mon, field) => moveType(id, res.detail.moves[toID(id)]?.type || "Normal", { species: mon.species, ability: mon.ability, item: mon.item, types: typesOf(res, mon.species) }, field);

export function ownCards(res, pokemon, { active = [], used = {}, maxpp = {}, field = {} } = {}) {
  return pokemon.map((mon, i) => {
    const species = String(mon.details).split(", ")[0];
    const { hp, maxhp, status } = parseHP(mon.condition);
    const slot = mon.active ? active[i] : null;
    const name = String(mon.ident).split(": ")[1] || species;
    const moves = (mon.moves || []).map(id => {
      const live = slot?.moves?.find(m => m.id === id);
      const max = live?.maxpp ?? maxpp[id];
      const left = live?.pp ?? (max != null ? max - (used[name]?.[id] || 0) : null);
      return { id, pp: left != null && max != null ? `${Math.max(0, left)}/${max}` : "", type: asType(res, id, { species, ability: mon.ability || mon.baseAbility, item: mon.item }, field) };
    });
    return { key: mon.ident + i, species, hp: `${hp}/${maxhp}`, share: maxhp ? hp / maxhp : 0, status: status === "fnt" ? "" : status, fainted: status === "fnt",
      ability: mon.ability || mon.baseAbility, item: mon.item || null, moves, stats: mon.stats, out: Boolean(mon.active) };
  });
}

// a side's Pokémon as cards, from what the log has shown: HP in percent, the ability and item once seen, the moves used and how often
export function seenCards(res, roster, field = {}) {
  return roster.map((m, i) => ({
    key: m.species + i, species: m.species, unseen: !m.seen && !m.fainted,
    hp: `${Math.max(m.hp > 0 ? 1 : 0, Math.round((m.hp / (m.maxhp || 1)) * 100))}%`, share: m.maxhp ? m.hp / m.maxhp : 0,
    status: m.status, fainted: m.fainted, ability: m.ability, item: m.item, out: m.out,
    // what it has left, as Showdown counts the foe's: the full PP less what it was seen to spend
    moves: m.moves.map(name => { const max = maxPP(res, name), used = m.ppUsed[toID(name)] || 0; return { id: toID(name), pp: max ? `${Math.max(0, max - used)}/${max}` : "", type: asType(res, name, m, field) }; }),
  }));
}

/* a side's whole party as it was sent to the engine (the input log's ">player p2 {…team}" line, Showdown's packed form:
   nickname|species|item|ability|moves|…, one Pokémon each between ]). An ability left blank is the species' first, 1 its second, H its
   hidden one. Only a battle with the computer has its log on the device; null when the line is not there */
export function packedCards(res, inputLog, side) {
  const line = String(inputLog || "").split("\n").find(l => l.startsWith(`>player ${side} `));
  let team;
  try { team = JSON.parse(line.slice(`>player ${side} `.length)).team; } catch { return null; }
  if (typeof team !== "string" || !team) return null;
  // the ones brought, in the order the team preview sent them (">p1 team 3, 1, 2"); all six when there was no preview
  const sent = String(inputLog).split("\n").filter(l => l.startsWith(`>${side} team `)).pop()?.slice(`>${side} team `.length).match(/\d/g)?.map(n => Number(n) - 1);
  const six = team.split("]");
  return (sent?.length ? sent.map(i => six[i]).filter(Boolean) : six).map((packed, i) => {
    const f = packed.split("|");
    const species = f[1] || f[0];
    const abilities = Object.values(res.detail.pokedex?.[toID(species)]?.abilities || {});
    const ability = !f[3] ? abilities[0] : f[3] === "1" ? abilities[1] : f[3] === "H" ? abilities[abilities.length - 1] : f[3];
    return { key: species + i, species, ability: ability || "", item: f[2] || null,
      moves: (f[4] || "").split(",").filter(Boolean).map(id => ({ id, pp: "", type: asType(res, id, { species, ability, item: f[2] }, {}) })) };
  });
}

/* the team preview on the stage (2026-11-18, the owner's draft A; 2026-12-24, the owner's pick of draft A for the battle's screens): it
   stands in the stage's frame as the battle will, the foe's six with their names and types, the court, and under it our six as cards.
   The ones chosen are thrown out of their balls onto our side in the order they were chosen (LobbyStage line), and each card says its
   place as a figure; 1 goes out first. A card's whole set is behind its i key, on a wide window in the column beside the stage.
   onInfo: the i key's; stake: a run's band over the stage */
// the foe's six on the team preview: over the court, or on a short window filling the column beside it (BattlePage)
export function FoeSix({ res, foe, foeName, side = "foe" }) {
  return <div className={`bt-pv-strip ${side}`} role="list" aria-label={t("{0}의 파티", [foeName])}>
    {foe.map((sp, i) => <span key={sp + i} className="bt-foe-cell" role="listitem"><img src={spriteUrl(sp)} alt="" draggable="false" onError={onSpriteError()} />
      <b>{nameOf(res, sp)}</b><Types res={res} species={sp} /></span>)}
  </div>;
}

/* which go and in what order. When every one of them goes there is only the order to choose: they stand in it already and a tap sends
   one to the front (월드 토너먼트: six of six were six taps each game) */
export const pickToggle = (list, i, n, all) => (all ? [i, ...list.filter(x => x !== i)] : list.includes(i) ? list.filter(x => x !== i) : list.length < n ? [...list, i] : list);

// aside: the foe's six stand in the column beside the stage (a short window), not over the court
export function TeamPick({ res, foe, foeName, pokemon, count, doubles = false, locked, picks, setPicks, onInfo = null, onLook = null, stake = null, aside = false, figH = 40 }) {
  const n = Math.min(count, pokemon.length), all = n === pokemon.length;
  const cards = ownCards(res, pokemon);
  const line = picks.map(i => cards[i].species);
  return <div className="bt-preview board">
    {stake}
    <div className="bt-pv-stage">
      {!aside && <FoeSix res={res} foe={foe} foeName={foeName} />}
      <div className="bt-pv-room">
        <LobbyStage ball res={res} leads={line} line={n} doubles={doubles} label={line.length ? t("경기장, {0}", [line.map((sp, i) => t("{0}번째 {1}", [i + 1, nameOf(res, sp)])).join(sep())]) : t("경기장||Battlefield")} />
      </div>
    </div>
    <div className="stack bt-cards">
      {cards.map((c, i) => {
        const order = picks.indexOf(i) + 1, name = nameOf(res, c.species);
        return <div key={c.key} className="bt-pick" data-info={`pick:${i}`} onPointerEnter={onLook ? () => onLook(i) : undefined} onFocus={onLook ? () => onLook(i) : undefined}>
          <button type="button" className={"bt-card bt-pickcard" + (order ? " on" : "") + (!order && picks.length >= n ? " off" : "")} aria-pressed={order > 0} disabled={locked}
            aria-label={name + (order ? t(", {0}번째로 선출", [order]) : "")} onClick={() => setPicks(list => pickToggle(list, i, n, all))}>
            <span className="bt-pickcard-top"><img src={spriteUrl(c.species)} alt="" draggable="false" onError={onSpriteError()} />{order > 0 && <Fig value={String(order)} h={figH} label="" />}</span>
            <b className="bt-card-name">{name}</b>
            <Types res={res} species={c.species} />
            <span className="bt-card-item">{c.item ? named(res, "items", c.item) : t("도구 없음")}</span>
          </button>
          {onInfo && <button type="button" className="bt-info-key" onClick={() => onInfo(i)} aria-label={t("{0} 세트 보기", [name])}><b className="bt-i" aria-hidden="true">i</b></button>}
        </div>;
      })}
    </div>
  </div>;
}

/* the key that sends the pick, right under the cards on every window, the lead's name beside it where there is room. Sent, its place
   says whose choice is awaited while the ones chosen stand on the court (2026-12-24: the key stood as a white block with a line) */
export function PickDock({ res, pokemon, count, picks, setPicks, onSend, toast, locked = false }) {
  const [sending, setSending] = useState(false);
  const n = Math.min(count, pokemon.length), full = picks.length === n;
  const name = i => nameOf(res, String(pokemon[i].details).split(", ")[0]);
  const go = async () => {
    setSending(true);
    const went = await onSend(`team ${picks.map(i => i + 1).join(", ")}`, picks.map(name).join(sep()));
    setSending(false);
    if (!went && n < pokemon.length) setPicks([]);
  };
  return <div className="bt-pickdock">
    <span className="bt-pickdock-lead">{picks.length > 0 && <><small>{t("선두")}</small><b>{name(picks[0])}</b></>}</span>
    {locked && full ? <div className="bt-waiting" role="status"><Busy h={32} /><span className="t15">{t("상대가 고르는 중입니다.")}</span></div>
      : <Dock toast={toast}>
        <Button variant="main" loading={sending} disabled={!full || locked} onClick={go}>
          {!full ? t("{0}마리 더 고르기", [n - picks.length]) : n === 3 ? t("이 셋으로 시작") : n === 4 ? t("이 넷으로 시작") : t("시작||start the battle")}
        </Button>
      </Dock>}
  </div>;
}

/* the end's deck (2026-12-24, the owner's pick of draft A): both sides' brought Pokémon with the HP they stand at where the replay is,
   the near side first; one that never came out is a ? for the side whose party is not known. A row opens that side's party */
export function EndSides({ res, sides, onOpen }) {
  return <div className="bt-endsides">{sides.map(s => {
    const said = m => (!m.species ? t("나오지 않음") : m.fainted ? t("쓰러짐") : m.hp);
    return <button key={s.key} type="button" className="bt-endside" data-n={s.mons.length} onClick={() => onOpen(s.key)} style={{ "--c": s.mons.length > 4 ? 3 : s.mons.length }}
      aria-label={t("{0}의 파티, {1}", [s.name, s.mons.map(m => `${m.species ? nameOf(res, m.species) : "?"} ${said(m)}`).join(sep())])}>
      <small>{s.name}</small>
      {s.mons.map((m, i) => <span key={i} className={"bt-em" + (m.fainted ? " ko" : "") + (m.out ? " out" : "")}>
        {m.species ? <img src={spriteUrl(m.species)} alt="" draggable="false" onError={onSpriteError()} /> : <b className="bt-rm-q">?</b>}
        <span><b>{m.species ? nameOf(res, m.species) : "?"}</b><i>{String(said(m)).split("/").map((x, k) => (k ? <React.Fragment key={k}>/<wbr />{x}</React.Fragment> : x))}</i></span>
        <Gauge share={m.fainted || !m.species ? 0 : m.share} />
      </span>)}
    </button>;
  })}</div>;
}

/* a side's party (Showdown's tooltips, laid open): our sets or what the foe has shown. In the sheet they keep the party's own order, as
   its row on the screen has them; beside the stage the ones out now come first.
   sheet: in the information sheet, the cards that explain; beside the stage, the compact ones */
export function PartyCards({ res, cards, sheet = false }) {
  const list = sheet ? cards : [...cards].sort((a, b) => Number(b.out) - Number(a.out) || Number(a.unseen) - Number(b.unseen));
  return <div className={"stack bt-cards " + (sheet ? "sheet-cards" : "one")}>
    {list.map(({ key, ...c }) => <MonCard key={key} res={res} {...c} compact={!sheet} explain={sheet} />)}
  </div>;
}

/* the information column (docs/superpowers/specs/2026-11-30-battle-layout-reform-design.md, 6): the log and both parties, and on a
   phone the menu, behind one row of chips. The same parts on every layout: laid open beside the stage on a wide window, a sheet from
   the head's key on a tall or short one. tabs: [{ key, label, body }] */
export function InfoPanel({ tabs, tab, onTab }) {
  const shown = tabs.find(t => t.key === tab) || tabs[0];
  const ref = useRef(null);
  if (!shown) return null;
  // the body goes and comes as one thing (data-rise): lit part by part, a set's coloured moves stood there before their words
  const turn = key => { if (key !== shown.key) passOn(ref.current, () => { flushSync(() => onTab(key)); const box = ref.current?.closest(".modal"); if (box) box.scrollTop = 0; }); };
  return <section className="bt-info">
    {tabs.length > 1 && <Chips label={t("정보")} value={shown.key} onChange={turn} options={tabs.map(t => [t.key, t.label])} />}
    <div className="bt-info-body" ref={ref} data-rise="">{shown.body}</div>
  </section>;
}
