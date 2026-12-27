import React, { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createPortal } from "react-dom";
import { desktop, light, passOn, place } from "../../components/common/motion.js";
import Button from "../../components/common/Button.jsx";
import Icon from "../../components/common/Icon.jsx";
import { Dock, TypeMark, TypeMarks } from "../../components/common/Board.jsx";
import { onSpriteError, spriteUrl } from "../../services/teamBuilderCore.js";
import { fourMoves, parseHP, revives, slotPasses, toID } from "../../services/battleLog.js";
import { Gauge, Hp, STATUS, STATUS_TYPE, effLabel, effectiveness, nameOf } from "./Stage.jsx";
import { SPEED_POWER, currentTypes, movePower, moveType, shownHits } from "./battleWords.js";
import { estimate, weaker } from "../../services/battleDamage.js";
import { isInverse } from "../../services/battleService.js";
import { MonCard } from "./Sets.jsx";
import { sep, t } from "../../i18n/t.js";

export function tipFor(key, { res, own, picks, foeCards = () => [], foeAt = () => t("상대||Opponent"), beaten = () => [], against = () => [] }) {
  const [kind, ...rest] = String(key).split(":");
  if (kind === "swap") {
    const [side, species, why] = rest;
    // one of theirs held back says only why: what would be received stays unseen (2026-11-18)
    if (side === "foe") return why ? <div className="bt-tip"><p className="bt-tip-say">{why}</p></div> : null;
    /* a Pokémon that changed its form in the game (a Mega) stands in the cards under its new name: it is still the one the row names
       (2026-11-10: its i opened a sheet with nothing in it) */
    const same = c => {
      if (c.species === species || toID(c.species) === toID(species)) return true;
      const baseA = res?.detail?.pokedex?.[toID(c.species)]?.baseSpecies;
      const baseB = res?.detail?.pokedex?.[toID(species)]?.baseSpecies;
      return Boolean((baseA && toID(baseA) === toID(species)) || (baseB && toID(baseB) === toID(c.species)));
    };
    const card = (side === "own" ? own() : [...beaten(), ...foeCards()]).find(same);
    return card ? <div className="bt-tip">{why && <p className="bt-tip-say">{why}</p>}<MonCard res={res} {...card} key={card.key} explain /></div> : null;
  }
  if (kind === "own" || kind === "pick") {
    const card = (kind === "own" ? own() : picks())[Number(rest[0])];
    if (!card) return null;
    // the foe's shown attacks against this one, by name, on every screen: a phone's cell has room for the type's symbol alone
    const hits = kind === "own" && !card.fainted ? against(card) : [];
    return <div className="bt-tip"><MonCard res={res} {...card} key={card.key} explain />
      {hits.length > 0 && <div className="bt-tip-fact"><small>{t("상대가 보인 기술")}</small>
        <span className="bt-tip-hits">{hits.map((h, i) => <span key={h.id + i} className={h.mult > 1 ? "hard" : ""}><TypeMark id={toID(h.type)} label={res.text.types[h.type] || h.type} />{res.text.moves[h.id]?.name || h.id}<b>{h.mult === 0 ? t("효과 없음") : effLabel(h.mult)}</b></span>)}</span></div>}
    </div>;
  }
  if (kind === "move") {
    const [id, type, power, pp, hits = ""] = rest;
    /* the damage, right under the move's name so a phone's card shows it unscrolled (2026-11-16, the owner's draft 1-C in B): its range in percent of the foe's whole HP as
       numbers beside the foe it is for, and what it is sure to take as one bar on a track of that HP, as the key's gauge is (2026-12-26), the
       hit mark at the right; in doubles one for each foe */
    const ranges = hits.split(",").filter(Boolean).map(s => s.split("~").map(Number));
    const markWord = (n, sure) => (n >= 4 ? t("4타 이상") : n > 0 ? (sure ? t("확정 {0}타", [n]) : t("난수 {0}타", [n])) : "");
    const pct = v => `${Math.max(0, Math.min(100, v))}%`;
    const data = res.detail.moves[id] || {};
    const cells = [[t("분류"), CATEGORY()[data.category] || ""], data.category !== "Status" && Number(power || data.basePower) > 0 && [t("위력"), power || String(data.basePower)],
      [t("명중"), data.accuracy === true ? t("필중") : String(data.accuracy || "")], data.priority ? [t("우선도"), `${data.priority > 0 ? "+" : ""}${data.priority}`] : null,
      pp ? ["PP", pp] : null].filter(Boolean);
    return <div className="bt-tip">
      <div className="bt-tip-head"><b className="bt-tip-name">{res.text.moves[id]?.name || data.name || id}</b><TypeMark id={toID(type || data.type || "Normal")} label={res.text.types[type || data.type] || type} /></div>
      {ranges.map(([slot, lo, hi, cur, n, sure]) => <div key={slot} className="bt-dmg">
        <div className="bt-dmg-top">
          <span><b>{t("{0}~{1}%||range", [lo, hi])}</b><small>{`${foeAt(slot)} HP ${cur}%`}</small></span>
          {n > 0 && <b>{markWord(n, sure === 1)}</b>}
        </div>
        <div className="bt-dmg-track" aria-hidden="true"><i style={{ width: pct(lo) }} /></div>
      </div>)}
      <div className="stack bt-tip-cells">{cells.map(([k, v]) => <span key={k} className="pn2"><small>{k}</small><b>{v}</b></span>)}</div>
      {res.info?.moves?.[id] && <p className="bt-tip-say">{res.info.moves[id]}</p>}
      {ranges.length > 0 && <p className="bt-tip-key">{t("기술 칸 아래 막대는 상대의 남은 HP에서 이 기술이 확실히 깎는 몫입니다. 끝까지 차면 한 번에 쓰러뜨립니다.")}</p>}
    </div>;
  }
  if (kind === "mega") {
    const [species, item, why] = rest;
    const form = Object.values(res.detail.pokedex || {}).find(p => /^Mega/.test(p.forme) && toID(p.requiredItem) === toID(item));
    const ability = form?.abilities?.[0];
    return <div className="bt-tip">
      <div className="bt-tip-head"><b className="bt-tip-name">{t("{0} 메가진화", [nameOf(res, species)])}</b>{form && <TypeMarks types={form.types.map(tp => ({ id: toID(tp), label: res.text.types[tp] || tp }))} />}</div>
      {why && <p className="bt-tip-say">{why}</p>}
      {ability && <div className="pn2 bt-tip-fact"><small>{t("특성")}</small><b>{res.text.abilities[toID(ability)]?.name || ability}</b>{res.info?.abilities?.[toID(ability)] && <span>{res.info.abilities[toID(ability)]}</span>}</div>}
    </div>;
  }
  return null;
}

/* ---------- choices: built from the request alone, as the engine asks ---------- */
const NEEDS_TARGET = { normal: "any", any: "any", adjacentFoe: "foe", adjacentAlly: "ally", adjacentAllyOrSelf: "allyOrSelf" };
const CATEGORY = () => ({ Physical: t("물리"), Special: t("특수"), Status: t("변화") });
// on a move key the English words are cut to fit the two Korean letters' width (a phone's key held "Physical 1…")
const KEY_CATEGORY = () => ({ Physical: t("물리||Phys."), Special: t("특수||Spec."), Status: t("변화") });
const EFF_WORD = () => ({ 4: t("효과 매우 굉장 ×4"), 2: t("효과 굉장 ×2"), .5: t("효과 별로 ×½"), .25: t("효과 매우 별로 ×¼"), 0: t("효과 없음") });
const effClass = m => "bt-eff" + (m > 1 ? " hard" : m === 0 ? " none" : "");
// the hit mark's light: a sure one-hit inverted, a chance of one lit, two and three plain, four and more dim
const koClass = ko => "bt-ko" + (ko.n === 1 ? (ko.sure ? " sure" : " one") : ko.n >= 4 ? " far" : "");

// the Mega forme a stone makes (Gardevoirite → Gardevoir-Mega), its ability and typing
const megaFormOf = (detail, item) => Object.values(detail?.pokedex || {}).find(p => /^Mega/.test(p.forme) && p.requiredItem && toID(p.requiredItem) === toID(item)) || null;

/* locked: the keys of a request already answered, standing where they were while the turn plays, the one chosen lit and the rest dimmed
   (chosen: { parts: what was sent for each place, idents: who it sent in }). party: ours in the order brought (BattlePage partyNow); tail:
   the place at the message window's end where 메가진화 and 다시 고르기 stand; onParty opens our party */
export function Choices({ request, locked = false, fresh = false, chosen = null, party = [], tail = null, onParty = null, doubles, res, foes, typesAt, nameAt, monAt, field, perspective, onSend, setAsk, onAsked, onAim, toast, narrow = false, screensAt = () => [], formatId = "", tournamentMode = false }) {
  const root = useRef(null);
  const side = request.side;
  const foeSide = side.id === "p1" ? "p2" : "p1";
  const inverse = isInverse(formatId);
  const [picks, setPicks] = useState([]);
  const [mega, setMega] = useState(false);
  // 4대 기믹 통합 토글 상태: "mega" | "zmove" | "dynamax" | "terastallize" | ""
  const [gimmick, setGimmick] = useState("");
  const [sending, setSending] = useState(false);
  const aimGen = useRef(0);
  const [aiming, setAiming] = useState(null);
  // Escape lets a move waiting for its target go, as tapping it again does
  useEffect(() => {
    if (aiming == null) return undefined;
    const off = e => { if (e.key === "Escape") back(); };
    window.addEventListener("keydown", off);
    return () => window.removeEventListener("keydown", off);
  }, [aiming]);
  // a new request mounts a new Choices (keyed by the turn and the request: the engine sets no rqid, a switch after a faint keeps the turn,
  // and a locked move can ask the very same thing two turns running), so nothing chosen for the last one carries over
  useEffect(() => () => { setAsk(""); onAsked?.(null); }, []);
  /* a desktop plays from the keys as a game's pad does: 1 to 4 the moves (or the places of a target), 5 and 6 the bench, M Mega
     Evolution (DESIGN.md "Battle", Information at hand); a key's title names its key */
  useEffect(() => {
    if (locked || narrow) return undefined;
    const onKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target.closest?.("input, textarea, select, [contenteditable]")) return;
      const el = root.current?.closest(".bt-match")?.querySelector(`[data-key="${e.key.toLowerCase()}"]`);
      if (el && !el.disabled && el.getAttribute("aria-disabled") !== "true") { e.preventDefault(); el.click(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [locked, narrow]);
  const species = details => String(details).split(", ")[0];
  const name = details => nameOf(res, species(details));
  const moveName = id => res.text.moves[id]?.name || res.detail.moves[id]?.name || id;
  const send = async (choice, said) => { setSending(true); const went = await onSend(choice, said); setSending(false); if (!went) setPicks([]); };
  const slots = side.pokemon.slice(0, request.active?.length || request.forceSwitch?.length || 1);
  const forced = request.forceSwitch;
  // a slot that has nothing to choose passes: a fainted one, one not asked to switch, or one asked when the bench has run out
  const passes = i => slotPasses(request, i);
  const at = (() => { let i = picks.length; while (i < slots.length && passes(i)) i += 1; return i; })();
  const complete = at >= slots.length;
  // the question stands in the message box, as the game puts it there
  const aimed = aiming != null && request.active?.[at]?.moves?.[aiming];
  // Revival Blessing: this place names a fainted Pokémon to bring back, not one to send in
  const reviving = !complete && revives(request, at);
  const question = request.teamPreview || complete ? ""
    : reviving ? t("누구를 되살릴까?")
    : forced ? t("{0} 대신 누구를 내보낼까?", [name(slots[at].details)])
    : aimed ? t("{0}의 {1}, 누구에게 쓸까?", [name(slots[at].details), moveName(aimed.id)])
    : mega ? t("메가진화하고 무엇을 할까?")
    : t("{0:topic} 무엇을 할까?", [name(slots[at].details)]);
  useEffect(() => { if (!locked) setAsk(question); }, [question, locked]);
  useEffect(() => { if (!locked) onAsked?.(complete ? null : at); }, [at, complete, locked]);

  // the team preview is chosen on its own screen (TeamPick, battle/Sets.jsx)
  if (request.teamPreview) return null;

  const add = (text, said) => {
    aimGen.current += 1;
    const next = [...picks];
    while (next.length < at) next.push("pass");
    next[at] = text;
    next.said = [...(picks.said || []), said];
    setPicks(next);
    setAiming(null); setMega(false); setGimmick("");
    // the last Pokémon's choice sends the turn at once; the ones before it wait for it
    let i = next.length; while (i < slots.length && passes(i)) i += 1;
    if (i >= slots.length) send(slots.map((_, k) => next[k] || "pass").join(", "), next.said.filter(Boolean).join(sep()));
  };
  const reset = () => { aimGen.current += 1; setPicks([]); setMega(false); setGimmick(""); setAiming(null); };
  // the moves and the party under them give their place to the target picker, and it gives it back, each as one thing (motion.js passOn)
  const turnTo = next => {
    const g = aimGen.current, parts = () => [...(root.current?.querySelectorAll(":scope > :is(.bt-moves, .bt-party, .bt-targets, .btn)") || [])];
    return passOn(parts(), () => { if (aimGen.current === g) flushSync(() => setAiming(next)); }, parts);
  };
  function back() { turnTo(null); }
  const switchedIn = new Set(picks.filter(p => p?.startsWith?.("switch")).map(p => Number(p.split(" ")[1]) - 1));

  /* sent (or on its way) or locked: the same keys stay where they stood, every one off, and the message box says what was chosen
     (feedback 2026-11-06: the keys gave way to a line of words and back each turn, so the spaces under them never held) */
  const frozen = locked || complete;
  // answered, the keys stay those of the last one asked: in doubles they went back to the first one's as the turn was sent
  const k = frozen ? (() => { let i = slots.length - 1; while (i > 0 && passes(i)) i -= 1; return i; })() : at;
  const answer = (locked ? chosen?.parts?.[k] : complete ? picks[k] : "") || "";
  const chosenMove = Number(/^move (\d+)/.exec(answer)?.[1] || 0) - 1;
  const sentIn = mon => (locked ? Boolean(chosen?.idents?.includes(mon.ident)) : switchedIn.has(mon.i));
  const active = request.active?.[k];
  const who = name(slots[k].details);
  const trapped = !forced && active?.trapped;
  const megaTaken = picks.some(p => / mega$/.test(p || ""));
  const zTaken = picks.some(p => / zmove$/.test(p || ""));
  const dmaxTaken = picks.some(p => / dynamax$/.test(p || ""));
  const teraTaken = picks.some(p => / terastallize$/.test(p || ""));
  const hasZ = Boolean(active?.canZMove?.some(Boolean));
  const hasDmax = Boolean(active?.canDynamax);
  const isDynamaxed = Boolean(active?.maxMoves && !active?.canDynamax);
  const hasTera = Boolean(active?.canTerastallize);
  const teraType = typeof active?.canTerastallize === "string" ? active.canTerastallize : "";
  const extraGimmicks = hasZ || hasDmax || hasTera;
  const activeGimmick = mega ? "mega" : gimmick;
  const toggleGimmick = g => {
    if (frozen) return;
    if (g === "mega") { setMega(!mega); setGimmick(""); }
    else { setMega(false); setGimmick(cur => (cur === g ? "" : g)); }
  };
  // our party under the moves, the ones brought in the order they were brought: a tap sends one in
  const goFor = c => {
    if (frozen) return null;
    const mon = side.pokemon[c.i];
    if (!mon || mon.active || switchedIn.has(c.i)) return null;
    const fainted = mon.condition.endsWith(" fnt");
    if (reviving) return fainted ? () => add(`switch ${c.i + 1}`, t("{0:object} 되살린다", [name(mon.details)])) : null;
    return trapped || fainted ? null : () => add(`switch ${c.i + 1}`, t("{0} 대신 {1}", [who, name(mon.details)]));
  };
  const standing = foes.filter(Boolean).map(f => monAt(foeSide, f.slot));
  const own = <Party cells={party} res={res} pick={goFor} onOpen={onParty} lit={sentIn} narrow={narrow} grow={Boolean(forced || reviving)} now={forced || frozen || complete ? null : k}
    hits={c => shownHits(res, standing, c, field, inverse)} />;
  /* the four keys, always four and always one size (a locked move, a recharge or Struggle asks one alone: the rest stand off beside it);
     off: all locked. Nothing else ever stands in their grid (2026-12-24, the owner: "사용하고 나면 버튼이 사라지면서 기술 선택 칸의 크기가 바로
     재조정되는 문제가 있어") */
  const moveKeys = (entry, off) => <div key="moves" className="stack bt-moves" data-gimmick={activeGimmick || ""}>
      {fourMoves(entry, slots[k]?.moves).map(({ move, i }, n) => {
        const zInfo = activeGimmick === "zmove" ? entry?.canZMove?.[i] : null;
        const maxInfo = (activeGimmick === "dynamax" || isDynamaxed) ? entry?.maxMoves?.maxMoves?.[i] : null;
        const displayMoveId = zInfo ? toID(zInfo.move) : maxInfo ? toID(maxInfo.move) : move.id;
        const zDisabled = activeGimmick === "zmove" && !zInfo;
        const data = res.detail.moves[move.id] || {};
        const displayData = res.detail.moves[displayMoveId] || data;
        const moveCat = (maxInfo || zInfo) && data.category && data.category !== "Status"
          ? data.category
          : (displayData.category || data.category);
        const type = displayMoveId === "maxguard" ? "Normal" : typeOf(move);
        // every foe now out, in the order they stand; shown only when one of them is not ×1
        const marks = moveCat && moveCat !== "Status" ? foes.filter(Boolean).map(f => ({ f, m: effectiveness(type, f.types, move.id, inverse) })) : [];
        const shown = marks.some(x => x.m !== 1) ? marks : [];
        // the key says one mark, the best it does: ×1 says nothing, and in doubles whose it is is asked with the target
        const best = marks.length ? Math.max(...marks.map(x => x.m)) : 1;
        /* how many hits it takes (battleDamage.js), one mark at the line's right end: the lower of the two foes in doubles; the range
           itself waits in the held card */
        const calcMove = res.detail.moves[displayMoveId] ? { ...move, id: displayMoveId } : move;
        const hits = moveCat && moveCat !== "Status" ? foes.filter(Boolean).map(f => ({ slot: f.slot, e: hitsOn(calcMove, foeSide, f.slot) })).filter(x => x.e) : [];
        const ko = hits.reduce((m, x) => weaker(m, x.e.mark), null);
        /* the gauge on the key's foot (2026-11-18, the owner's KO draft A without its word; the user: "\"난수 1타\" 와 같은 배틀 도우미가
           너무 붕 떠 보여"): the foe's HP left now is the key's width, and one bar is what the move is sure to take, its lowest roll, for
           the foe the mark is for (the lower of two in doubles). What luck adds stood after it as a second, dimmer bar until 2026-12-26
           (the owner: "게이지 표시 줄이 두개야. 뭐가 뭔지 모르겠어"); the range is in the held card, the word in the key's name for assistive
           technology too */
        const at = hits.find(x => x.e.mark === ko)?.e;
        const sure = at && at.cur > 0 && !move.disabled && !zDisabled ? Math.min(1, at.lo / at.cur) : null, pct = sure == null ? "" : `${Math.floor(sure * 100)}%`;
        const range = hits.map(x => [x.slot, Math.floor(x.e.lo * 10) / 10, Math.floor(x.e.hi * 10) / 10, x.e.cur, x.e.mark?.n || 0, x.e.mark?.sure ? 1 : 0].join("~")).join(",");
        // every move alike, as a game's move key: its type's symbol stands by two lines, the name and how it lands over its category, power and PP
        const basePow = powerOf(move);
        const power = zInfo ? (zInfo.basePower || basePow) : maxInfo ? (maxInfo.basePower || basePow) : basePow;
        const moved = Boolean(zInfo || maxInfo) || power !== (data.basePower || 0);
        // each fact in words and, where the key is too narrow for them (battle.css bt-key), as its sign: nothing drops out with the width
        const foot = [moveCat !== "Status" && data.accuracy !== true && data.accuracy < 100 && !zInfo && !maxInfo && [t("명중 {0}", [data.accuracy]), `${data.accuracy}%`],
          data.priority ? [t("우선도 {0}{1}", [data.priority > 0 ? "+" : "", data.priority]), `${data.priority > 0 ? "+" : ""}${data.priority}`] : null,
          SPEED_POWER.has(move.id) && [t("스피드에 따라"), t("속도")]].filter(Boolean);
        const infoMoveId = res.detail.moves[displayMoveId] ? displayMoveId : move.id;
        const info = `move:${infoMoveId}:${type}:${power > 0 ? power : ""}:${move.pp != null ? `${move.pp}/${move.maxpp}` : ""}:${range}`;
        const shownName = zInfo ? (res.text.moves[displayMoveId]?.name || (zInfo.move?.startsWith("Z-") ? `Z-${moveName(move.id)}` : zInfo.move)) : maxInfo ? (res.text.moves[displayMoveId]?.name || maxInfo.move) : moveName(move.id);
        return <button key={move.id} type="button" className={`bt-move type-${toID(type)}${aiming === i || (frozen && chosenMove === i) ? " on" : ""}${move.disabled || zDisabled ? " off" : ""}${best === 0 ? " none" : ""}${(zInfo || maxInfo) ? " wtp-powered" : ""}`} disabled={off || move.disabled || zDisabled || sending} data-was={move.disabled ? undefined : ""} onClick={() => choose(move, i)} aria-pressed={aiming === i}
          data-info={info} data-key={n + 1} title={narrow ? undefined : t("단축키 {0}", [n + 1])}
          aria-label={`${shownName}, ${res.text.types[type] || type}, ${CATEGORY()[moveCat] || ""}${power > 0 ? (moved && data.basePower > 0 ? t(" 위력 {0}, 기본 {1}", [power, data.basePower]) : t(" 위력 {0}", [power])) : ""}, ${zInfo || maxInfo || data.accuracy === true ? t("필중") : t("명중 {0}", [data.accuracy])}${move.pp != null ? `, PP ${move.pp} / ${move.maxpp}` : ""}${shown.map(x => { const word = EFF_WORD()[x.m] || effLabel(x.m); return word ? `, ${doubles ? x.f.name + " " : ""}${word}` : ""; }).join("")}${ko && pct ? `, ${ko.word}` : ""}${pct ? `, ${t("최소 {0}", [pct])}` : ""}`}>
          <span className="bt-move-type" title={res.text.types[type] || type} aria-hidden="true">{res.text.types[type] || type}</span>
          <span className="bt-move-top">
            <b className="bt-move-name">{shownName}</b>
            {/* why a key cannot be used now stands where its effect would (2026-12-26: it only went grey) */}
            {move.disabled || zDisabled ? <span className="bt-eff" aria-hidden="true">{move.pp === 0 ? t("PP 없음") : t("사용 불가")}</span>
              : best !== 1 && <span className={effClass(best)} aria-hidden="true">{best === 0 ? t("효과 없음") : effLabel(best)}</span>}
          </span>
          <span className="bt-move-line" aria-hidden="true">
            {/* the power it goes out with now, with an arrow when that is not its book power (feedback 2026-11-07: 어시스트파워, 웨더볼) */}
            <span className="bt-move-kind"><span>{KEY_CATEGORY()[moveCat] || ""}</span>{power > 0 && <b className="bt-move-pow">{power}{moved && data.basePower > 0 && power !== data.basePower && <small>{power > data.basePower ? "▲" : "▼"}</small>}</b>}{foot.map(([word, sign]) => <span key={word} className="bt-move-fact"><span>{word}</span><span>{sign}</span></span>)}</span>
            {/* a move locked in (Outrage, a charging move) is asked without its PP */}
            <span className={"bt-move-pp" + (move.pp <= move.maxpp / 4 ? " low" : "")}>{move.pp != null && <>{move.pp}<span>/{move.maxpp}</span></>}</span>
          </span>
          {pct && <span className="bt-move-gauge" style={{ "--sure": sure.toFixed(3) }} aria-hidden="true"><i /><b>{pct}</b></span>}
        </button>;
      })}
    </div>;
  /* the type a move goes out as for this Pokémon now (its ability, the weather, the terrain, its form: battleWords.js moveType); the key
     shows that type, its colour and its matchups */
  /* with 메가진화 checked the keys read as the Mega Pokémon will use them, its ability and typing (feedback 2026-11-07: a Mega with
     Pixilate kept its Normal moves Normal on the key) */
  const seen = monAt(side.id, k), megaForm = mega && megaFormOf(res.detail, slots[k].item);
  const user = { species: megaForm?.name || species(slots[k].details), ability: megaForm ? megaForm.abilities[0] : slots[k].ability, item: slots[k].item,
    types: megaForm ? megaForm.types : typesAt(side.id, k) || [], ...parseHP(slots[k].condition), boosts: seen?.boosts, volatiles: seen?.volatiles, hits: seen?.hits,
    fainted: side.pokemon.filter(p => String(p.condition).endsWith(" fnt")).length };
  const typeOf = move => moveType(move.id, res.detail.moves[move.id]?.type || "Normal", user, field);
  // the damage a move does to a foe standing at a place, as the calculator counts it (battleDamage.js); null at an ally or an empty place
  const { hp: userHp, maxhp: userMax, status: userStatus } = parseHP(slots[k].condition);
  const dmgUser = { species: user.species, base: species(slots[k].details), stats: slots[k].stats, hp: userHp, maxhp: userMax, ability: user.ability, item: slots[k].item,
    boosts: seen?.boosts || {}, status: userStatus === "fnt" ? "" : userStatus };
  const hitsOn = (move, fieldSide, slot) => (fieldSide === side.id ? null
    : estimate({ detail: res.detail, user: dmgUser, target: monAt(fieldSide, slot), moveId: move.id, field, screens: screensAt(fieldSide), doubles, formatId }));
  /* the power a move goes out with now (battleWords.js movePower): its user's HP, boosts and item, the weather and terrain, and, when
     one foe stands, that foe; Return and Frustration come with theirs in the request ("Return 102") */
  const lone = foes.filter(Boolean);
  const targetAt = (fieldSide, slot) => { const m = monAt(fieldSide, slot); return m && !m.fainted ? { ...m, types: currentTypes(res, m) } : null; };
  const powerOf = (move, target = lone.length === 1 ? targetAt(foeSide, lone[0].slot) : null) =>
    Number(/ (\d+)$/.exec(move.move || "")?.[1]) || movePower(move.id, res.detail.moves[move.id]?.basePower || 0, user, target, field);
  /* who a move can be aimed at (doubles): the places it reaches with someone standing there; an empty place is offered only when
     there is no one at all (Showdown's rule). null when it needs no target */
  const reach = (move, index) => {
    const zInfo = activeGimmick === "zmove" ? active?.canZMove?.[index] : null;
    const maxInfo = (activeGimmick === "dynamax" || isDynamaxed) ? active?.maxMoves?.maxMoves?.[index] : null;
    const effectiveTarget = maxInfo?.target || zInfo?.target || move.target;
    const want = doubles ? NEEDS_TARGET[effectiveTarget] : null;
    if (!want) return null;
    const data = res.detail.moves[move.id] || {}, type = typeOf(move), tail = activeGimmick ? ` ${activeGimmick}` : "";
    const gimmickWord = activeGimmick === "mega" ? t("메가진화") : activeGimmick === "zmove" ? t("Z기술") : activeGimmick === "dynamax" ? t("다이맥스") : activeGimmick === "terastallize" ? t("테라스탈") : "";
    const label = (gimmickWord ? t("{0}({1})의 {2}", [who, gimmickWord, moveName(move.id)]) : t("{0}의 {1}", [who, moveName(move.id)]));
    const fits = (fieldSide, slot) => {
      const own = fieldSide === side.id;
      return want === "any" ? !(own && slot === at) : want === "foe" ? !own : want === "ally" ? own && slot !== at : own;
    };
    const standing = ["p1", "p2"].flatMap(s => [0, 1].filter(slot => fits(s, slot) && typesAt(s, slot)).map(slot => [s, slot]));
    const targeting = (fieldSide, slot) => {
      if (!fits(fieldSide, slot) || (standing.length && !typesAt(fieldSide, slot))) return null;
      const own = fieldSide === side.id;
      const types = typesAt(fieldSide, slot);
      const mark = types && data.category !== "Status" ? effectiveness(type, types, move.id, inverse) : null;
      // a power that turns on who it hits (로킥, 병상첨병) is said at each place
      const power = types ? powerOf(move, targetAt(fieldSide, slot)) : null;
      const ko = !own && types && data.category !== "Status" ? hitsOn(move, fieldSide, slot)?.mark : null;
      return { mark, ko, power: power !== powerOf(move, null) ? power : null, onPick: () => add(`move ${index + 1} ${own ? -(slot + 1) : slot + 1}${tail}`, t("{0}, {1}에게", [label, nameAt(fieldSide, slot)])) };
    };
    return { standing, targeting };
  };
  const choose = (move, index) => {
    const tail = activeGimmick ? ` ${activeGimmick}` : "";
    if (aiming === index) { back(); return; }
    const aim = reach(move, index);
    const gimmickWord = activeGimmick === "mega" ? t("메가진화") : activeGimmick === "zmove" ? t("Z기술") : activeGimmick === "dynamax" ? t("다이맥스") : activeGimmick === "terastallize" ? t("테라스탈") : "";
    if (!aim) { add(`move ${index + 1}${tail}`, (gimmickWord ? t("{0}({1})의 {2}", [who, gimmickWord, moveName(move.id)]) : t("{0}의 {1}", [who, moveName(move.id)]))); return; }
    // when only one is left (a lone foe for a move at foes, the partner for one at the ally), it goes there at once,
    // as the game does not ask a question with one answer
    if (aim.standing.length === 1) { aim.targeting(...aim.standing[0]).onPick(); return; }
    /* and when no one stands where it reaches (Helping Hand once the partner has fallen), it goes to its one empty place, where the
       game uses it and it fails. The picker drew that place as 빈 자리 with nothing to press, so the move could not be chosen, and a
       player left with only it could not choose at all (battle-fuzz, 2026-11-07) */
    if (!aim.standing.length) {
      const place = ["p1", "p2"].flatMap(s => [0, 1].map(slot => [s, slot])).find(([s, slot]) => aim.targeting(s, slot));
      if (place) { aim.targeting(...place).onPick(); return; }
    }
    // otherwise the moves give way to the targets, as Showdown and Champions ask: the field as it stands, foes over us
    turnTo(index);
    onAim?.();
  };
  /* the keys at the message window's end (2026-12-24, the owner's pick of draft A), out of the moves' grid, so no key under a finger ever
     changes its size. 메가진화 stands only on the turn of a Pokémon that can take it, its helix alone; on, the question says so. 다시
     고르기 stands in doubles once the first one is chosen. The emblem is the games' own (public/brand/mega-evolution.png) */
  const tailKeys = tail && !frozen && !forced && createPortal(<>
    {picks.length > 0 && <button type="button" className="bt-mega" onClick={reset}><Icon n="refresh" size={20} /><span>{t("다시 고르기")}</span></button>}
    {!tournamentMode && active?.canMegaEvo && !megaTaken && <button type="button" className={"bt-mega sign" + (mega ? " on" : "")} aria-pressed={mega} onClick={() => setMega(!mega)}
      aria-label={t("{0} 메가진화||Mega Evolve {0}", [who])} data-info={`mega:${species(slots[k].details)}:${slots[k].item || ""}:`} data-key="m" title={narrow ? undefined : t("단축키 {0}", ["M"])}>
      <img className="bt-mega-mark" src="/brand/mega-evolution.png" alt="" draggable="false" />
    </button>}
  </>, tail);
  // fresh: locked keys nothing was asked on yet (the stage has just taken the team preview's place) come as they are, never down from lit
  const lockedClass = frozen ? (fresh ? " locked fresh" : " locked") : "";
  const gKey = (show, kind, off, why, icon, label, extra = null) => show && (
    <button key={kind} type="button" className={`wt-gkey wt-gkey-${kind}${activeGimmick === kind ? " on" : ""}`}
      aria-disabled={off || undefined} aria-pressed={activeGimmick === kind}
      onClick={() => { if (off) { if (why && !frozen && !forced) setAsk(why); return; } toggleGimmick(kind); }}>
      <i className="wt-gkey-pic"><img className="wt-gkey-ico" src={icon} alt="" width={18} height={18} draggable="false" />{extra}</i><span>{label}</span>
    </button>
  );
  const gimmickBar = (tournamentMode || (extraGimmicks && !forced)) && <div className="wt-gimmick-bar" role="group" aria-label={t("배틀 기믹")}>
    {gKey(tournamentMode || active?.canMegaEvo, "mega", frozen || forced || !active?.canMegaEvo || megaTaken, t("현재 포켓몬은 메가진화를 쓸 수 없습니다."), "/brand/mega-evolution.png", t("메가진화"))}
    {gKey(tournamentMode || hasZ, "zmove", frozen || forced || !hasZ || zTaken, t("현재 포켓몬은 Z기술을 쓸 수 없습니다."), "/brand/z-move.png", t("Z기술"))}
    {gKey(tournamentMode || hasDmax, "dynamax", frozen || forced || !hasDmax || dmaxTaken, t("현재 포켓몬은 다이맥스를 쓸 수 없습니다."), "/brand/dynamax.png", t("다이맥스"))}
    {gKey(tournamentMode || hasTera, "terastallize", frozen || forced || !hasTera || teraTaken, t("현재 포켓몬은 테라스탈을 쓸 수 없습니다."), "/brand/terastallize.png", t("테라스탈"), teraType ? <TypeMark id={toID(teraType)} label={res.text.types[teraType] || teraType} /> : null)}
  </div>;
  // a forced switch: our party grows over the moves' place, so who comes in is chosen from pictures seen large (2026-12-26)
  if (forced) return <div className={"bt-choices forced" + lockedClass} ref={root}>
    {tournamentMode && gimmickBar}
    {own}
    {toast && <Dock toast={toast} />}
  </div>;
  /* the target picker (doubles): the move keys give way to the field as the stage shows it, the foe's two over ours, each place its
     picture, name, HP and how the move lands there; a place the move cannot reach is muted; 돌아가기 brings the moves back
     (feedback 2026-11-06: rings drawn round the Pokémon on the stage read as dated) */
  if (aiming != null && aimed) {
    const aim = reach(aimed, aiming);
    const cell = (fieldSide, slot) => {
      const own = fieldSide === side.id, m = monAt(fieldSide, slot), hit = aim?.targeting(fieldSide, slot);
      if (!m || m.fainted) return <div key={slot} className={"bt-target empty" + (own ? " own" : "")}><span className="t12 mute">{t("빈 자리||Empty")}</span></div>;
      const hp = own ? `${m.hp}/${m.maxhp}` : `${Math.max(m.hp > 0 ? 1 : 0, Math.round(m.hp / (m.maxhp || 1) * 100))}%`;
      const nm = `${own ? "" : t("상대 ||Opposing ")}${nameOf(res, m.species)}`;
      return <button key={slot} type="button" className={"bt-target" + (own ? " own" : "")} disabled={!hit || sending} onClick={hit?.onPick} data-key={(own ? 3 : 1) + slot}
        aria-label={`${nm}, HP ${hp}${hit?.power ? t(", 위력 {0}", [hit.power]) : ""}${hit?.mark != null ? `, ${EFF_WORD()[hit.mark] || effLabel(hit.mark)}` : ""}${hit?.ko ? `, ${hit.ko.word}` : ""}${own && slot === at ? t(", 자신") : ""}`}>
        <img src={spriteUrl(m.species)} alt="" draggable="false" onError={onSpriteError()} />
        {/* the row says whose side it is (theirs over ours), so the name stands alone; the matchup sits by the HP */}
        <span className="bt-target-say"><b>{nameOf(res, m.species)}</b>
          <span className="bt-target-line">{own && slot === at ? t("자신") : <Hp of={hp} />}{hit?.power > 0 && <span className="bt-move-pow">{t("위력 {0}", [hit.power])}</span>}{hit?.mark != null && <span className={effClass(hit.mark)} aria-hidden="true">{effLabel(hit.mark)}</span>}{hit?.ko && <span className={koClass(hit.ko)} aria-hidden="true">{hit.ko.word}</span>}</span></span>
      </button>;
    };
    return <div className={"bt-choices aim" + (locked ? " locked" : "")} ref={root}>
      {tailKeys}
      {gimmickBar}
      <div key="targets" className="bt-targets" role="group" aria-label={t("{0}의 대상", [moveName(aimed.id)])}>
        <div className="stack bt-target-row">{[0, 1].map(slot => cell(foeSide, slot))}</div>
        <div className="stack bt-target-row">{[0, 1].map(slot => cell(side.id, slot))}</div>
      </div>
      <Button onClick={back}>{t("돌아가기")}</Button>
      {toast && <Dock toast={toast} />}
    </div>;
  }
  return <div className={"bt-choices" + lockedClass} ref={root}>
    {tailKeys}
    {gimmickBar}
    {moveKeys(active, frozen)}
    {own}
    {toast && <Dock toast={toast} />}
  </div>;
}


/* our party (2026-12-24, the owner's pick of draft A): the strip under the stage and the bench under the moves were the same three
   told twice, and neither said whether switching was wise. One row in the order they were brought, which never changes: the picture, the
   name, the types, the HP over its bar, a status, and how the hardest attack the foe has shown lands on it (shownHits; nothing hidden
   is ever told), said only when it is not ×1, as a move key does. The symbols by the picture are its own types and no other: a narrow cell
   says the attack by its number alone (2026-12-27). A tap sends one in; one that cannot go (it is out, down, or held in) opens our party, as the strip did.
   grow: who comes in is what is asked, so the cells take the moves' place, all in one form: the picture large, the name, the HP, and
   the one mark of how the foe's hardest attack lands. The rest (types, moves, stats) is a hold away (2026-12-26, the owner of the four
   moves and the types that stood there: "정보가 너무 많아서 난잡해 보여. 하나도 깔끔해 보이지 않아") */
function Party({ cells, res, pick, onOpen, lit, narrow, grow, hits, now = null }) {
  const typeMark = tp => <TypeMark key={tp} id={toID(tp)} label={res.text.types[tp] || tp} />;
  const moveName = id => res.text.moves[id]?.name || res.detail.moves[id]?.name || id;
  return <div className={"stack bt-party" + (grow ? " grow" : "")} data-n={cells.length} style={{ "--n": cells.length }} role="group" aria-label={t("내 파티")}>
    {cells.map((c, n) => {
      const go = pick(c), nm = nameOf(res, c.species);
      const state = c.fainted ? t("쓰러짐") : c.out ? t("배틀 중") : <Hp of={`${c.hp}/${c.maxhp}`} />;
      const worst = c.fainted || c.out ? null : hits(c)[0];
      const status = !c.fainted && c.status;
      return <button key={c.ident} type="button" className={"bt-sw" + (c.out ? " out" : "") + (c.out && c.i === now ? " now" : "") + (c.fainted ? " ko" : "") + (lit(c) ? " on" : "") + (go ? " go" : "")} onClick={go || onOpen || undefined}
        data-info={`own:${c.i}`} data-key={(5 + n) % 10} title={narrow ? undefined : t("단축키 {0}", [(5 + n) % 10])}
        aria-label={[c.fainted ? t("{0}, 쓰러짐", [nm]) : t("{0}, HP {1} / {2}", [nm, c.hp, c.maxhp]), status && STATUS[status], c.out && t("배틀 중"), worst && t("상대 {0} {1}", [moveName(worst.id), effLabel(worst.mult)]), go ? t("교체") : t("파티 보기")].filter(Boolean).join(", ")}>
        <span className="bt-sw-in" aria-hidden="true">
          <span className="bt-sw-pic"><img src={spriteUrl(c.species)} alt="" draggable="false" onError={onSpriteError()} />{status && <b className={`bt-st type-${STATUS_TYPE[status] || "normal"}`}>{STATUS[status] || status}</b>}</span>
          <b className={"bt-sw-name" + (nm.length > (/[ㄱ-힣ぁ-ヿ]/.test(nm) ? 7 : 11) ? " long" : "")}>{nm}</b>
          {!grow && <span className="bt-sw-types">{c.types.map(typeMark)}</span>}
          <span className="bt-sw-hp">{state}{c.out && onOpen && !grow && <Icon n="chevr" size={12} />}</span>
          {worst && worst.mult !== 1 && <span className={"bt-sw-vs" + (worst.mult > 1 ? " hard" : "")}>{typeMark(worst.type)}<span className="bt-sw-by">{moveName(worst.id)}</span>{effLabel(worst.mult)}</span>}
        </span>
        <Gauge share={c.fainted || !c.maxhp ? 0 : c.hp / c.maxhp} />
      </button>;
    })}
  </div>;
}
