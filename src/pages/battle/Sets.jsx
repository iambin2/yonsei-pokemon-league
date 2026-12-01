import React, { useState } from "react";
import { Chips, Dock } from "../../components/common/Board.jsx";
import Icon from "../../components/common/Icon.jsx";
import Button from "../../components/common/Button.jsx";
import { onSpriteError, spriteUrl } from "../../services/teamBuilderCore.js";
import { parseHP, toID } from "../../services/battleLog.js";
import { LobbyStage, STATUS, nameOf, typesOf } from "./Stage.jsx";
import { maxPP, moveType } from "./battleWords.js";
import { L } from "../../services/battleLang.js";

/* 파티를 읽는 카드 (DESIGN.md "Battle", The party). 선출 화면과 배틀 중의 파티 정보가 같은 카드를 쓴다.
   내 포켓몬은 엔진이 가져온 그대로(특성, 도구, 네 기술과 남은 PP, 능력치), 상대는 보인 만큼(특성, 도구, 쓴 기술과 쓴 횟수).
   크기의 순서: 포켓몬과 이름이 가장 크고, 다음이 기술, 그 다음이 특성과 도구, 능력치는 가장 작게. */

const STAT_ROW = [["atk", "공격", "Attack"], ["def", "방어", "Defense"], ["spa", "특공", "Sp. Atk"], ["spd", "특방", "Sp. Def"], ["spe", "스피드", "Speed"]];
const STATUS_TYPE = { brn: "fire", par: "electric", psn: "poison", tox: "poison", slp: "normal", frz: "ice" };
// 1st, 2nd, 3rd, 4th: the English order of a pick (a party is six, so never 11th)
const ordinal = n => `${n}${["st", "nd", "rd"][n - 1] || "th"}`;
const hpTone = share => (share <= .2 ? "type-fire" : share <= .5 ? "type-electric" : "type-grass");
const says = (res, table, id) => (id ? res.info?.[table]?.[toID(id)] || "" : "");
const named = (res, table, id) => (id ? res.text[table]?.[toID(id)]?.name || res.detail[table]?.[toID(id)]?.name || id : "");
const Types = ({ res, species }) => <span className="bt-card-types">
  {typesOf(res, species).map(t => <span key={t} className={`tb-type type-${toID(t)}`}>{res.text.types[t] || t}</span>)}
</span>;

/* one Pokémon. moves: [{ id, pp: "12/16" or "2회" or "" }]; known: what the viewer may see (false keeps ability and item unknown);
   pick: { order, onPick, off } when it is chosen from (the team preview); short: the phone's team preview, the picture, the name, the
   types and the item only (its full card opens from its info mark); explain: the ability and the item say what they do, in the
   games' own words (DESIGN.md "Battle", Information at hand). A foe not yet out is its head alone (2026-11-09: a note saying it had
   nothing to show stood six times over) */
export function MonCard({ res, species, hp, share, status, fainted, ability, item, moves, stats, pick, out, unseen, compact, short, explain }) {
  const Box = pick ? "button" : "div";
  const label = L(`${nameOf(res, species)}${fainted ? ", 쓰러짐" : ""}${pick?.order ? `, ${pick.order}번째로 선출` : ""}`, `${nameOf(res, species)}${fainted ? ", fainted" : ""}${pick?.order ? `, picked ${ordinal(pick.order)}` : ""}`);
  return <Box className={"bt-card" + (pick?.order ? " on" : "") + (pick?.off ? " off" : "") + (fainted ? " fnt" : "") + (out ? " out" : "") + (compact ? " compact" : "") + (short ? " short" : "") + (unseen ? " unseen" : "")}
    {...(pick ? { type: "button", onClick: pick.onPick, "aria-pressed": Boolean(pick.order), disabled: pick.locked } : {})} aria-label={pick ? label : undefined}>
    <span className="bt-card-head">
      <span className="bt-card-pic"><img src={spriteUrl(species)} alt="" draggable="false" loading="lazy" onError={onSpriteError()} /></span>
      <span className="bt-card-id">
        <b className="bt-card-name">{nameOf(res, species)}</b>
        <Types res={res} species={species} />
      </span>
      {pick ? pick.order > 0 && <span className="bt-card-order" aria-hidden="true">{pick.order}</span>
        : <span className="bt-card-hp">
          <span className="bt-card-num">{fainted ? L("쓰러짐", "Fainted") : unseen ? "" : hp}</span>
          {status && !fainted && <span className={`bt-st type-${STATUS_TYPE[status] || "normal"}`}>{STATUS[status] || status}</span>}
        </span>}
    </span>
    {share != null && !unseen && <span className={`bt-hp ${hpTone(share)}`} aria-hidden="true"><b style={{ "--f": Math.max(0, Math.min(1, share)) }} /></span>}
    {short ? <span className="bt-card-item">{item ? named(res, "items", item) : ""}</span> : unseen ? null : <>
      <span className="bt-card-facts">
        <span><small>{L("특성", "Ability")}</small><b className={ability ? "" : "unknown"}>{ability ? named(res, "abilities", ability) : L("모름", "Unknown")}</b></span>
        <span><small>{L("도구", "Item")}</small><b className={item ? "" : "unknown"}>{item ? named(res, "items", item) : item === "" ? L("모름", "Unknown") : L("없음", "None")}</b></span>
      </span>
      <span className="bt-card-moves">
        {moves.length ? moves.map(m => {
          const type = m.type || res.detail.moves[toID(m.id)]?.type || "Normal";
          return <span key={m.id} className={`bt-cmove type-${toID(type)}${m.empty ? " empty" : ""}`}>
            <b>{named(res, "moves", m.id)}</b>{m.pp && <i>{m.pp}</i>}
          </span>;
        }) : <span className="bt-card-note">{L("아직 보인 기술이 없습니다.", "No moves seen yet.")}</span>}
      </span>
      {explain && (says(res, "abilities", ability) || says(res, "items", item)) && <span className="bt-card-says">
        {says(res, "abilities", ability) && <span><b>{named(res, "abilities", ability)}</b>{says(res, "abilities", ability)}</span>}
        {says(res, "items", item) && <span><b>{named(res, "items", item)}</b>{says(res, "items", item)}</span>}
      </span>}
      {stats && <span className="bt-card-stats">{STAT_ROW.map(([k, ko, en]) => <span key={k}><small>{L(ko, en)}</small>{stats[k]}</span>)}</span>}
    </>}
  </Box>;
}

/* the team preview as one watching sees it (2026-11-18): the frame the players pick in (TeamPick), the other side's six on its strip
   over the court and the near side's under it, nobody out until the battle begins. Until then both sixes stood as two tables of
   cells over an empty page, the one screen of a battle with no stage */
export function WatchPick({ res, foe, own, foeName, ownName }) {
  const six = (list, name) => <span className="bt-pv-six" role="img" aria-label={L(`${name}의 파티, ${list.map(sp => nameOf(res, sp)).join(", ")}`, `${name}'s team, ${list.map(sp => nameOf(res, sp)).join(", ")}`)}>
    {list.map((sp, i) => <span key={sp + i} className="bt-foe-cell"><img src={spriteUrl(sp)} alt="" draggable="false" onError={onSpriteError()} /></span>)}
  </span>;
  return <div className="bt-preview board watch">
    <div className="bt-pv-stage">
      <div className="bt-pv-strip foe">{six(foe, foeName)}</div>
      <div className="bt-pv-room"><LobbyStage leads={[]} label={L("경기장", "Battlefield")} /></div>
      <div className="bt-pv-strip own">{six(own, ownName)}</div>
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

/* the team preview on the stage (2026-11-18, the owner's draft A): it stands in the stage's frame as the battle will, the foe's six on
   their strip, the court, our strip with the places in order, and under it our six as short cards. No name stands on a strip and no
   number on a place (the user: "나랑 컴퓨터라는 이름이 꼭 필요한가? 어차피 위치로 바로 알 수 있는데", "선출 순서가 곧 나열되는
   순서니까"): the side is where it stands, the order is the line. The court is the battle's (the user: "그냥 정보 없이 배틀 무대로
   하자. 몬스터볼 등장 연출 그대로 활용해서"; a board of what the one looked at was stood there first, then plainer, both too much):
   the lead chosen first (two in doubles) is thrown out of its ball onto our side as in a battle, and a lead that gives its place up is
   called back. A card's whole set is behind its i key. onInfo: the i key's sheet; stake: a run's band over the stage; keeper: a 도전의 탑
   gatekeeper's game, whose gatekeeper's cell inverts */
// the foe's six on the team preview: over the court, or on a short window filling the column beside it (BattlePage)
// keeper: a 도전의 탑 gatekeeper's game, whose gatekeeper's cell is decided wherever the six stand
export function FoeSix({ res, foe, foeName, keeper = false }) {
  return <div className={"bt-pv-strip foe" + (keeper ? " keeper" : "")}>
    <span className="bt-pv-six" role="img" aria-label={L(`${foeName}의 파티, ${foe.map(sp => nameOf(res, sp)).join(", ")}`, `${foeName}'s team, ${foe.map(sp => nameOf(res, sp)).join(", ")}`)}>
      {foe.map((sp, i) => <span key={sp + i} className="bt-foe-cell"><img src={spriteUrl(sp)} alt="" draggable="false" onError={onSpriteError()} /></span>)}
    </span>
  </div>;
}

// aside: the foe's six stand in the column beside the stage (a short window), not over the court
export function TeamPick({ res, foe, foeName, pokemon, count, doubles = false, locked, picks, setPicks, onInfo = null, stake = null, keeper = false, aside = false }) {
  const n = Math.min(count, pokemon.length);
  const toggle = i => setPicks(list => list.includes(i) ? list.filter(x => x !== i) : list.length < n ? [...list, i] : list);
  const cards = ownCards(res, pokemon);
  const leads = picks.slice(0, doubles ? 2 : 1).map(i => cards[i].species);
  return <div className={"bt-preview board" + (keeper ? " keeper" : "")}>
    {stake}
    <div className="bt-pv-stage">
      {!aside && <FoeSix res={res} foe={foe} foeName={foeName} />}
      <div className="bt-pv-room">
        <LobbyStage ball res={res} leads={leads} doubles={doubles} label={leads.length ? L(`경기장, 선두 ${leads.map(sp => nameOf(res, sp)).join(", ")}`, `Battlefield, leading ${leads.map(sp => nameOf(res, sp)).join(", ")}`) : L("경기장", "Battlefield")} />
      </div>
      <div className="bt-pv-strip own">
        <ol className="bt-pv-order" aria-label={L(`선출 순서, ${picks.length} / ${n}`, `Pick order, ${picks.length} / ${n}`)}>
          {Array.from({ length: n }, (_, k) => <li key={k} className={picks[k] != null ? "on" : ""}>
            {picks[k] != null ? <img src={spriteUrl(cards[picks[k]].species)} alt={L(`${k + 1}번째 ${nameOf(res, cards[picks[k]].species)}`, `${ordinal(k + 1)} ${nameOf(res, cards[picks[k]].species)}`)} draggable="false" onError={onSpriteError()} /> : null}
          </li>)}
        </ol>
      </div>
    </div>
    <div className="stack bt-cards">
      {/* out={false}: the engine's preview request marks the first of the party active, but nobody is out before the choice */}
      {cards.map(({ key, ...c }, i) => <div key={key} className="bt-pick" data-info={`pick:${i}`}>
        <MonCard res={res} {...c} hp={null} share={null} out={false} short
          pick={{ order: picks.indexOf(i) + 1, onPick: () => toggle(i), off: picks.length >= n && !picks.includes(i), locked }} />
        {onInfo && <button type="button" className="bt-info-key" onClick={() => onInfo(i)} aria-label={L(`${nameOf(res, c.species)} 세트 보기`, `View ${nameOf(res, c.species)}'s set`)}><b className="bt-i" aria-hidden="true">i</b></button>}
      </div>)}
    </div>
  </div>;
}

/* 선출 확정, docked on a phone and in the column on a desktop (the order stands on our strip, TeamPick) */
export function PickDock({ res, pokemon, count, picks, setPicks, onSend, toast, locked = false }) {
  const [sending, setSending] = useState(false);
  const n = Math.min(count, pokemon.length);
  const species = i => String(pokemon[i].details).split(", ")[0];
  const go = async () => {
    setSending(true);
    const went = await onSend(`team ${picks.map(i => i + 1).join(", ")}`, picks.map(i => nameOf(res, species(i))).join(", "));
    setSending(false);
    if (!went) setPicks([]);
  };
  return <div className="bt-pickdock">
    <Dock toast={toast}>
      <Button variant="main" icon="check" loading={sending || (locked && picks.length === n)} disabled={picks.length !== n || locked} onClick={go}>
        {picks.length === n ? L("선출 확정", "Lock in") : L(`${n - picks.length}마리 더 고르기`, `Pick ${n - picks.length} more`)}
      </Button>
    </Dock>
  </div>;
}

/* a side's party (Showdown's tooltips, laid open): our sets or what the foe has shown, the side out now first, then the rest in order.
   sheet: in the information sheet, the cards that explain; beside the stage, the compact ones */
export function PartyCards({ res, cards, sheet = false }) {
  const list = [...cards].sort((a, b) => Number(b.out) - Number(a.out));
  return <div className={"stack bt-cards " + (sheet ? "sheet-cards" : "one")}>
    {list.map(({ key, ...c }) => <MonCard key={key} res={res} {...c} compact={!sheet} explain={sheet} />)}
  </div>;
}

/* the information column (docs/superpowers/specs/2026-11-30-battle-layout-reform-design.md, 6): the log and both parties, and on a
   phone the menu, behind one row of chips. The same parts on every layout: laid open beside the stage on a wide window, a sheet from
   the head's key on a tall or short one. tabs: [{ key, label, body }] */
export function InfoPanel({ tabs, tab, onTab }) {
  const shown = tabs.find(t => t.key === tab) || tabs[0];
  if (!shown) return null;
  return <section className="bt-info">
    {tabs.length > 1 && <Chips label={L("정보", "Info")} value={shown.key} onChange={onTab} options={tabs.map(t => [t.key, t.label])} />}
    <div className="bt-info-body">{shown.body}</div>
  </section>;
}
