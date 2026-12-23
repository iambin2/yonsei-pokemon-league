import React, { useEffect, useMemo, useRef, useState } from "react";
import { Dropdown, Empty, ErrorNote, Icon, Loader, Segmented } from "../components/index.js";
import { Bar, Cell, Mon, Row, SectionHead, TabsLine, TypeMark, TypeMarks } from "../components/common/Board.jsx";
import ListSearch from "../components/common/ListSearch.jsx";
import Fig from "../components/common/Fig.jsx";
import PickerSheet, { PickField } from "../components/common/PickerSheet.jsx";
import { DEFAULT_REGULATION_ID, REGULATIONS, TYPE_OPTIONS } from "../data/index.js";
import { championsData } from "../services/index.js";
import { readSavedTeams } from "../services/battleTeams.js";
import { useChampionsData } from "../components/common/useChampionsData.js";
import { useQueryTab } from "../components/common/useQueryState.js";
import {
  ALIGNMENTS,
  CATEGORY_KO,
  typeName,
  STAT_KEYS,
  STAT_LABELS,
  TEAM_STORAGE_KEY,
  TYPE_KO,
  abilityName,
  alignmentDisplay,
  bilingualName,
  championsPP,
  dexRecord,
  itemName,
  learnsetFor,
  localizedPokemonName,
  matchesPokemonSearch,
  memberFromSaved,
  moveEnglishName,
  moveName,
  normalizeSavedTeam,
  onSpriteError,
  pokemonPoolForRegulation,
  requiredItemForPokemon,
  spriteUrl,
} from "../services/teamBuilderCore.js";
import {
  BOOST_KEYS,
  CALC_STORAGE_KEY,
  FIELD_CONDITIONS,
  SIDE_CONDITIONS,
  SPEED_MODIFIERS,
  SPEED_SPREAD_LABELS,
  STATUS_OPTIONS,
  TERRAIN_OPTIONS,
  TOGGLE_ABILITIES,
  WEATHER_OPTIONS,
  applySpeedModifier,
  buildPokemon,
  damageFor,
  defensiveMatchups,
  emptyField,
  emptySide,
  normalizeField,
  normalizeSide,
  sideFromMember,
  spTotal,
  speedDuel,
  speedLines,
  statRange,
  weightMovePower,
  weightOf,
} from "../services/calculatorCore.js";
import Button from "../components/common/Button.jsx";
import { reduced } from "../components/common/motion.js";
import { sep, t } from "../i18n/t.js";
import { useLang } from "../i18n/useLang.js";
import { lang } from "../i18n/lang.js";

const REGULATION = REGULATIONS[DEFAULT_REGULATION_ID];
// read where they are drawn, in the reader's language
const SIDE_NAMES = () => [t("내 포켓몬"), t("상대 포켓몬")];
const MULTIPLIER_LABELS = () => [["4", t("4배")], ["2", t("2배")], ["0.5", t("0.5배")], ["0.25", t("0.25배")], ["0", t("무효||Immune")]];
const MOVE_SORTS = () => [
  { value: "name", label: t("이름순") },
  { value: "power", label: t("위력순") },
  { value: "type", label: t("타입순") },
];
const toID = championsData.toID;
const signed = value => value > 0 ? `+${value}` : String(value);

/* a first visit opens on a real matchup instead of two empty places (the owner's draft, 2026-12-23): it says what the page does at a
   glance. It is an example until the first change, and is never kept as the visitor's own. */
const exampleSides = () => [
  normalizeSide({ name: "Garchomp-Mega", ability: "Sand Force", item: "garchompite", nature: "jolly", sp: { hp: 2, atk: 32, spe: 32 }, moves: ["earthquake"] }),
  normalizeSide({ name: "Metagross-Mega", ability: "Tough Claws", item: "metagrossite", nature: "jolly", sp: { hp: 2, atk: 32, spe: 32 }, moves: ["bulletpunch"] }),
];
function readStored() {
  try {
    const raw = JSON.parse(localStorage.getItem(CALC_STORAGE_KEY) || "null");
    if (!raw?.sides?.some(side => side?.name)) return { tab: ["speed", "dex"].includes(raw?.tab) ? raw.tab : "damage", sides: exampleSides(), field: normalizeField(raw?.field), example: true };
    return {
      tab: ["damage", "speed", "dex"].includes(raw?.tab) ? raw.tab : "damage",
      sides: [normalizeSide(raw?.sides?.[0]), normalizeSide(raw?.sides?.[1])],
      field: normalizeField(raw?.field),
    };
  } catch {
    return { tab: "damage", sides: exampleSides(), field: emptyField(), example: true };
  }
}


function TypeBadges({ types = [] }) {
  return <TypeMarks types={types.map(type => ({ id: toID(type), label: TYPE_KO[type] || type }))} />;
}

function Toggle({ on, onChange, children }) {
  return <button type="button" className={"calc-toggle " + (on ? "inv" : "pn")} aria-pressed={on} onClick={() => onChange(!on)}>{children}</button>;
}

/* the points a side has spent, read like the draft's "H 32, B 0": only the ones that are not 0 */
const spLine = side => STAT_KEYS.filter(key => side.sp[key]).map(key => `${STAT_LETTERS[key]} ${side.sp[key]}`).join(sep()) || t("포인트 없음");
const STAT_LETTERS = { get hp() { return t("H||a stat's letter"); }, get atk() { return t("A||a stat's letter"); }, get def() { return t("B||a stat's letter"); },
  get spa() { return t("C||a stat's letter"); }, get spd() { return t("D||a stat's letter"); }, get spe() { return t("S||a stat's letter"); } };

function Stepper({ value, min, max, onChange, label }) {
  return (
    <div className="calc-stepper" role="group" aria-label={label}>
      <span className="t12 dim" aria-hidden="true">{t("랭크")}</span>
      <button type="button" className="press" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={t("{0} 내리기", [label])}><Icon n="minus" size={16} /></button>
      <output className={value ? "on" : ""}>{signed(value)}</output>
      <button type="button" className="press" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={t("{0} 올리기||raise a stat", [label])}><Icon n="plus" size={16} /></button>
    </div>
  );
}

/* 대미지 막대: 가장 낮은 난수로도 깎이는 몫은 켜진 빛, 난수에 따라 더 깎이는 몫은 흐린 빛, 남는 HP는 꺼진 바탕. */
function HpBar({ result }) {
  const part = (damage) => Math.min(1, damage / result.curHP);
  return (
    <Bar thick className="calc-hpbar" value={part(result.min)} under={part(result.max)} />
  );
}

/* 고른 기술 하나의 판: 범위를 가는 큰 숫자로 세우고(정수), 대미지와 막대와 확정 몇 타를 그 아래에 둔다. */
function ResultBoard({ result, detailData }) {
  const [rolls, setRolls] = useState(false);
  const name = moveName(detailData, result.moveId);
  const low = Math.round(result.minPct), high = Math.round(result.maxPct);
  return (
    <div className="pn calc-board">
      <span className="t12 dim" style={{ display: "inline-flex", alignItems: "center", gap: "var(--s1)" }}>{name}<TypeMark id={toID(result.type)} label={TYPE_KO[result.type] || result.type} />{CATEGORY_KO[result.category] || ""}{result.basePower ? ` ${result.basePower}` : ""}</span>
      <div className="calc-board-fig" aria-label={t("대미지 {0}% 에서 {1}%", [result.minPct, result.maxPct])}>
        <Fig value={String(low)} h={84} label={`${low}`} /><span className="calc-board-tilde" aria-hidden="true">~</span><Fig value={String(high)} h={84} label={`${high}`} /><span className="calc-board-unit">%</span>
      </div>
      <span className="t12 reg dim">{t("대미지 {0} ~ {1}, 상대 HP {2}", [result.min, result.max, result.curHP])}{result.curHP !== result.hp ? ` / ${result.hp}` : ""}</span>
      <HpBar result={result} />
      <div className="calc-board-foot">
        <b className="t15">{result.koText}</b>
        <Button variant="link" aria-expanded={rolls} onClick={() => setRolls(!rolls)}>{rolls ? t("난수 닫기") : t("난수 보기")}</Button>
      </div>
      {rolls && <p className="t12 reg dim calc-rolls swap">{result.rolls.join(", ")}</p>}
    </div>
  );
}

function ResultRow({ result, detailData, chosen, onChoose }) {
  const name = moveName(detailData, result.moveId);
  const meta = <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--s1)" }}><TypeMark id={toID(result.type)} label={TYPE_KO[result.type] || result.type} />{CATEGORY_KO[result.category] || ""}{result.basePower ? `${sep()}${t("위력 {0}", [result.basePower])}` : ""}</span>;
  const quiet = result.status || result.error || !result.max;
  const value = result.status ? t("변화 기술") : result.error ? t("계산할 수 없음") : result.max ? `${result.minPct} ~ ${result.maxPct}%` : result.koText;
  return <Row className={"calc-result" + (chosen ? " inv" : "") + (quiet ? " quiet" : "")} title={name} line={meta} value={value} onClick={quiet ? undefined : onChoose} />;
}

/* the attacker's four moves, picked right where their damage is read */
function MovePicks({ side, pokemon, detailData, onChange }) {
  const [slot, setSlot] = useState(null);
  const language = useLang();
  const learnset = useMemo(() => learnsetFor(detailData, pokemon), [detailData, pokemon]);
  const moveItems = useMemo(() => learnset.map(id => {
    const move = detailData?.moves?.[id];
    const korean = moveName(detailData, id);
    return {
      value: id, label: korean,
      sub: `${TYPE_KO[move?.type] || move?.type || ""} ${CATEGORY_KO[move?.category] || ""}${move?.category !== "Status" && move?.basePower ? `${sep()}${t("위력 {0}", [move.basePower])}` : ""}`,
      trailing: move?.category === "Status" ? null : move?.basePower || null,
      search: `${korean}${moveEnglishName(detailData, id)}`.toLowerCase().replace(/\s+/g, ""),
    };
  }).sort((a, b) => a.label.localeCompare(b.label, "ko")), [learnset, detailData, language]);
  const setMoves = moves => onChange({ ...side, moves });
  return (
    <>
      <div className="cells calc-moves">
        {side.moves.map((id, index) => {
          const move = detailData?.moves?.[id];
          // a phone shows the filled slots and the next empty one, two at least (calculator.css .spare)
          return <Cell key={index} className={!id && index >= Math.max(2, side.moves.filter(Boolean).length + 1) ? "spare" : ""} label={t("기술 {0}", [index + 1])}><PickField label={t("기술 {0}", [index + 1])} value={id ? moveName(detailData, id) : ""} placeholder={t("기술 선택")}
            typeId={toID(move?.type)} typeLabel={move ? TYPE_KO[move.type] : ""} onOpen={() => setSlot(index)}
            onClear={() => setMoves(side.moves.map((m, i) => i === index ? "" : m))} /></Cell>;
        })}
      </div>
      {slot != null && <PickerSheet title={t("기술 {0}", [slot + 1])} placeholder={t("기술 검색")} items={moveItems} selected={side.moves[slot]}
        emptyText={learnset.length ? t("검색 결과가 없습니다.") : t("배우는 기술 정보를 찾지 못했습니다.")}
        onPick={value => setMoves(side.moves.map((m, i) => i === slot ? value : (m === value ? "" : m)))} onClose={() => setSlot(null)} />}
    </>
  );
}

function DirectionResults({ title, results, detailData, emptyText, chosen = null, onChoose = null, onPickMissing = null, pickLabel = "", children }) {
  const live = results.filter(result => !result.status && !result.error && result.max > 0);
  // lifted chosen state to DamageView
  const shown = live.find(result => result.moveId === chosen) || live[0] || null;
  return (
    <div className="calc-direction">
      <p className="t12 dim">{title}</p>
      {children}
      {results.length ? (
        <>
          {shown && <ResultBoard result={shown} detailData={detailData} />}
          {results.length > 1 && <div className="stack calc-results">
            {results.map((result, index) => <ResultRow key={`${result.moveId}-${index}`} result={result} detailData={detailData} chosen={result === shown} onChoose={() => onChoose?.(result.moveId)} />)}
          </div>}
        </>
      ) : emptyText ? <Empty title={emptyText}>{onPickMissing && pickLabel && <Button variant="second" size="sm" onClick={onPickMissing}>{pickLabel}</Button>}</Empty> : null}
    </div>
  );
}

function SideCard({ index, side, record, pokemon, detailData, legalItems, display, onChange, onPickPokemon, onClear }) {
  const [picker, setPicker] = useState(null);
  const language = useLang();
  const sideName = SIDE_NAMES()[index];
  const lockedItem = requiredItemForPokemon(detailData, pokemon);
  const nature = ALIGNMENTS.find(entry => entry.id === side.nature) || ALIGNMENTS[0];
  const engine = useMemo(() => buildPokemon(detailData, record, side), [detailData, record, side]);
  const total = spTotal(side);
  const set = patch => onChange({ ...side, ...patch });
  // one stat stops where the six would pass 66, as in the team builder
  const setSp = (key, value) => set({ sp: { ...side.sp, [key]: Math.max(0, Math.min(32, 66 - (total - side.sp[key]), Math.round(Number(value) || 0))) } });
  const setBoost = (key, value) => set({ boosts: { ...side.boosts, [key]: value } });
  const ability = side.ability || record?.abilities?.[0] || "";

  const itemItems = useMemo(() => [
    { value: "", label: t("도구 없음"), search: `${t("도구 없음")}none`.replace(/\s+/g, "").toLowerCase() },
    ...legalItems.filter(item => !item.megaStone).map(item => ({ value: item.id, label: itemName(detailData, item.id), sub: item.name !== itemName(detailData, item.id) ? item.name : "", search: `${itemName(detailData, item.id)}${item.name}`.toLowerCase().replace(/\s+/g, "") }))
      .sort((a, b) => a.label.localeCompare(b.label, "ko")),
  ], [legalItems, detailData, language]);

  return (
    <div className="calc-side" data-calc-side={index}>
      <div className="calc-side-head">
        {pokemon ? <button type="button" className="calc-mon" onClick={onPickPokemon} aria-label={t("{0} 바꾸기", [sideName])}>
          <img src={spriteUrl(pokemon.name)} alt="" onError={onSpriteError()} />
          <span className="calc-mon-copy">
            <strong className="t20">{display(pokemon)}</strong>
            <small className="t12 reg dim">{sideName}</small>
            {record && <TypeBadges types={record.types} />}
          </span>
        </button> : <Empty className="calc-side-empty" title={t("{0:object} 골라 주세요.", [sideName])} />}
        {pokemon && <div className="calc-side-actions"><Button variant="link" onClick={onClear}>{t("비우기")}</Button></div>}
      </div>

      {pokemon && <>
        <div className="cells calc-grid">
          <Cell label={t("특성")}>
            <Dropdown className="tb-dd" value={ability} onChange={value => set({ ability: value, abilityOn: false })} ariaLabel={t("특성")}
              options={(record?.abilities || []).map(entry => ({ value: entry, label: bilingualName(abilityName(entry), entry) }))} />
          </Cell>
          <Cell label={t("도구")}>
            {lockedItem
              ? <div className="tb-locked-item"><span>{itemName(detailData, lockedItem)}</span><Icon n="lock" size={16} /></div>
              : <PickField label={t("도구")} value={side.item ? itemName(detailData, side.item) : ""} placeholder={t("도구 없음")} onOpen={() => setPicker("item")} />}
          </Cell>
          <Cell label={t("상태이상")}>
            <Dropdown className="tb-dd" value={side.status} onChange={value => set({ status: value })} ariaLabel={t("상태이상")} options={STATUS_OPTIONS} />
          </Cell>
          <Cell label={t("성격")} className="nature">
            <Dropdown className="tb-dd" value={side.nature} onChange={value => set({ nature: value })} ariaLabel={t("성격")}
              options={ALIGNMENTS.map(entry => ({ value: entry.id, label: alignmentDisplay(entry) }))} />
          </Cell>
        </div>

        <div className="calc-hp">
          <span className="t12 dim">{t("남은 HP")}</span>
          <Bar thick value={side.hp / 100}><input type="range" min="1" max="100" value={side.hp} onChange={event => set({ hp: Number(event.target.value) })} aria-label={t("남은 HP 퍼센트")} /></Bar>
          <b className="t15">{side.hp}%{engine ? <span className="t12 reg dim"> {Math.max(1, Math.floor(engine.maxHP() * side.hp / 100))} / {engine.maxHP()}</span> : null}</b>
        </div>

        <div className="tb-editor-section calc-section">
          <div className="tb-subhead"><span className="t12 dim">{t("능력 포인트")}</span><b className={"t12" + (total > 66 ? " over" : "")}>{total} / 66</b></div>
          <div className="tb-stats">
            {STAT_KEYS.map(key => {
              const base = record?.baseStats?.[key];
              const final = engine?.rawStats?.[key];
              return (
                <div className="calc-stat-row" key={key}>
                  <button type="button" className={"t12 tb-stat-key calc-stat-key" + (side.sp[key] ? " on" : "")}
                    aria-label={side.sp[key] ? t("{0} 능력 포인트 0으로", [STAT_LABELS[key]]) : t("{0} 능력 포인트 32로", [STAT_LABELS[key]])} onClick={() => setSp(key, side.sp[key] ? 0 : 32)}>{STAT_LETTERS[key]}{nature.plus === key ? "↑" : nature.minus === key ? "↓" : ""}</button>
                  <Bar thick value={side.sp[key] / 32}><input type="range" min="0" max="32" step="1" value={side.sp[key]} onChange={event => setSp(key, event.target.value)} aria-label={t("{0} 능력 포인트 슬라이더", [STAT_LABELS[key]])} /></Bar>
                  <input className="tb-stat-number" type="number" min="0" max="32" step="1" inputMode="numeric" value={side.sp[key]} onChange={event => setSp(key, event.target.value)} aria-label={t("{0} 능력 포인트", [STAT_LABELS[key]])} />
                  {BOOST_KEYS.includes(key) ? <Stepper value={side.boosts[key]} min={-6} max={6} label={t("{0} 랭크", [STAT_LABELS[key]])} onChange={value => setBoost(key, value)} /> : <span />}
                  <b className="t15 calc-final">{final ?? ""}</b>
                </div>
              );
            })}
          </div>
        </div>

        <div className="tb-editor-section calc-section">
          <div className="tb-subhead"><span className="t12 dim">{t("조건")}</span></div>
          <div className="calc-toggles">
            <Toggle on={side.crit} onChange={on => set({ crit: on })}>{t("급소")}</Toggle>
            {TOGGLE_ABILITIES.has(ability) && <Toggle on={side.abilityOn} onChange={on => set({ abilityOn: on })}>{t("{0} 발동", [abilityName(ability)])}</Toggle>}
            {SIDE_CONDITIONS.map(({ key, label }) => <Toggle key={key} on={Boolean(side.conds[key])} onChange={on => set({ conds: { ...side.conds, [key]: on } })}>{label}</Toggle>)}
          </div>
        </div>
      </>}

      {picker === "item" && <PickerSheet title={t("도구")} placeholder={t("도구 검색")} items={itemItems} selected={side.item} onPick={value => set({ item: value })} onClose={() => setPicker(null)} />}
    </div>
  );
}

function FieldCard({ field, onChange }) {
  const set = patch => onChange({ ...field, ...patch });
  return (
    <div className="calc-field">
      <Segmented value={field.format} onChange={value => set({ format: value })} ariaLabel={t("배틀 형식")} options={[["Singles", t("싱글")], ["Doubles", t("더블")]]} />
      <div className="cells">
        <Cell label={t("날씨")}><Dropdown className="tb-dd" value={field.weather} onChange={value => set({ weather: value })} ariaLabel={t("날씨")} options={WEATHER_OPTIONS} /></Cell>
        <Cell label={t("필드")}><Dropdown className="tb-dd" value={field.terrain} onChange={value => set({ terrain: value })} ariaLabel={t("필드")} options={TERRAIN_OPTIONS} /></Cell>
      </div>
      <div className="calc-toggles">
        {FIELD_CONDITIONS.map(({ key, label }) => <Toggle key={key} on={Boolean(field.flags[key])} onChange={on => set({ flags: { ...field.flags, [key]: on } })}>{label}</Toggle>)}
      </div>
    </div>
  );
}

function DamageView({ example, sides, setSide, swapSides, field, setField, records, pokemons, engines, detailData, legalItems, display, openPokemonPicker }) {
  const [editing, setEditing] = useState(0);
  const [chosenMoves, setChosenMoves] = useState([null, null]);
  const dirRef = useRef(null);
  const results = [0, 1].map(from => {
    const to = 1 - from;
    return sides[from].moves.filter(Boolean).map(moveId => damageFor({
      detailData, attacker: engines[from], defender: engines[to], attackerSide: sides[from], defenderSide: sides[to], field, moveId,
    })).filter(Boolean);
  });
  const duel = speedDuel({ a: engines[0], b: engines[1], sideA: sides[0], sideB: sides[1], field });
  const SIDES = SIDE_NAMES();
  const nameOf = index => pokemons[index] ? display(pokemons[index]) : SIDES[index];
  const ready = engines[0] && engines[1];
  const clearSide = index => setSide(index, { ...emptySide(), conds: sides[index].conds });
  const directionEmpty = from => !pokemons[from] ? t("{0:object} 선택해 주세요.", [SIDES[from]]) : !pokemons[1 - from] ? t("{0:object} 선택해 주세요.", [SIDES[1 - from]]) : "";
  const activeResults = [0, 1].map(from => { const live = results[from].filter(r => !r.status && !r.error && r.max > 0); return live.find(r => r.moveId === chosenMoves[from]) || live[0] || null; });
  const stickyResult = ready ? (activeResults[editing] || activeResults[1 - editing] || null) : null;
  const missingSide = from => (!pokemons[from] ? from : !pokemons[1 - from] ? 1 - from : null);
  return (
    <>
      <p className="t12 dim reg">{t("{0} 규정", [REGULATION.shortName])}{example && `${sep()}${t("예시입니다. 포켓몬이나 기술을 누르면 바뀝니다.")}`}</p>
      <div className="calc-bout">
      <div className="stack calc-versus">
        {[0, 1].map(index => (
          <div key={index} className="calc-vs-slot">
            <button type="button" className="pn stand calc-vs" onClick={() => openPokemonPicker(index)} aria-label={pokemons[index] ? t("{0} 바꾸기", [SIDES[index]]) : t("{0} 선택", [SIDES[index]])}>
              <span className="t12 dim calc-vs-label">{index ? t("상대||Opponent") : SIDES[0]}</span>
              {pokemons[index] ? <Mon src={spriteUrl(pokemons[index].name)} /> : <span className="calc-vs-empty"><Icon n="plus" size={20} /></span>}
              <span className="floor calc-vs-band">
                <b className="t15">{pokemons[index] ? nameOf(index) : t("{0} 선택||empty slot", [SIDES[index]])}</b>
                {pokemons[index] && <span className="t12 reg dim">{spLine(sides[index])}</span>}
              </span>
            </button>
            {pokemons[index] && <button type="button" className="tb-clear calc-vs-x" onClick={() => clearSide(index)} aria-label={t("{0} 비우기", [SIDES[index]])}><Icon n="x" size={16} /></button>}
          </div>
        ))}
      </div>
      {(pokemons[0] || pokemons[1]) && <div className="calc-speed-row">
        {duel && <p className="t12 reg dim calc-speed-line"><b className="t12">{duel.speedA} : {duel.speedB}</b> {duel.first === "tie" ? t("스피드가 같아 먼저 움직일 쪽은 무작위입니다.") : duel.trickRoom ? t("{0:subject} 먼저 움직입니다 (트릭룸).", [nameOf(duel.first === "a" ? 0 : 1)]) : t("{0:subject} 먼저 움직입니다.", [nameOf(duel.first === "a" ? 0 : 1)])}</p>}
        <Button variant="link" onClick={swapSides}>{t("서로 바꾸기")}</Button>
      </div>}
      {/* with neither Pokémon chosen the two panels above already ask for them: the directions wait until one is */}
      {(pokemons[0] || pokemons[1]) && <div className="calc-directions" ref={dirRef}>
        {[0, 1].map(from => (
          <DirectionResults key={from} title={t("{0}의 공격", [nameOf(from)])} results={ready ? results[from] : []} detailData={detailData} emptyText={directionEmpty(from)} chosen={chosenMoves[from]} onChoose={id => setChosenMoves(cur => cur.map((x, i) => i === from ? id : x))} onPickMissing={from === 0 && missingSide(0) != null ? () => openPokemonPicker(missingSide(0)) : null} pickLabel={from === 0 && missingSide(0) != null ? t("{0} 선택", [SIDES[missingSide(0)]]) : ""}>
            {pokemons[from] && <MovePicks side={sides[from]} pokemon={pokemons[from]} detailData={detailData} onChange={next => setSide(from, next)} />}
          </DirectionResults>
        ))}
      </div>}
      </div>

      <section className="calc-sec" aria-labelledby="calc-field-h"><SectionHead id="calc-field-h" title={t("배틀 조건")} /><FieldCard field={field} onChange={setField} /></section>

      {/* like the directions, the settings wait until a Pokémon is chosen: before that the panels above ask for one */}
      {(pokemons[0] || pokemons[1]) && <section className="calc-sec" aria-labelledby="calc-sides-h">
        <SectionHead id="calc-sides-h" title={t("세부 설정")} />
        {stickyResult && <div className="calc-sticky" role="status">
          <span className="t12 calc-sticky-copy"><b>{moveName(detailData, stickyResult.moveId)}</b> {stickyResult.minPct} ~ {stickyResult.maxPct}% ({stickyResult.koText})</span>
          <Button variant="link" size="sm" onClick={() => dirRef.current?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" })}>{t("위로")}</Button>
        </div>}
        <div className="calc-side-switch">
          <Segmented value={String(editing)} onChange={value => setEditing(Number(value))} ariaLabel={t("편집할 포켓몬")} options={[["0", SIDES[0]], ["1", SIDES[1]]]} />
        </div>
        <div className="calc-sides" data-editing={editing}>
          {[0, 1].map(index => (
            <SideCard key={index} index={index} side={sides[index]} record={records[index]} pokemon={pokemons[index]} detailData={detailData} legalItems={legalItems} display={display}
              onChange={next => setSide(index, next)} onPickPokemon={() => openPokemonPicker(index)}
              onClear={() => clearSide(index)} />
          ))}
        </div>
      </section>}
    </>
  );
}

const SPEED_AROUND = 20;
function SpeedView({ sides, engines, pokemons, pool, detailData, display, field, openPokemonPicker }) {
  const [basis, setBasis] = useState(0);
  const [spread, setSpread] = useState("max");
  const [modifier, setModifier] = useState("1");
  const [query, setQuery] = useState("");
  const meRef = useRef(null);
  const engine = engines[basis];
  const me = engine ? speedDuel({ a: engine, b: engine, sideA: sides[basis], sideB: sides[basis], field }).speedA : null;
  const rows = useMemo(() => {
    const seen = new Set();
    return pool.map(pokemon => {
      const record = dexRecord(detailData, pokemon);
      if (!record?.baseStats || seen.has(record.id)) return null;
      seen.add(record.id);
      return { pokemon, base: record.baseStats.spe, speed: speedLines(record.baseStats.spe, modifier)[spread] };
    }).filter(Boolean).sort((a, b) => b.speed - a.speed || b.base - a.base);
  }, [pool, detailData, spread, modifier]);
  const q = query.trim();
  const shown = q ? rows.filter(row => matchesPokemonSearch(row.pokemon, display(row.pokemon), q)) : rows;
  const faster = me == null ? 0 : rows.filter(row => row.speed > me).length;
  const ties = me == null ? 0 : rows.filter(row => row.speed === me).length;
  const meIndex = me == null ? -1 : shown.findIndex(row => row.speed <= me);
  const SIDES = SIDE_NAMES();
  /* the list opens round the basis, or at the fastest while there is none; the rest is a key away at either end (2026-12-23: 383 rows) */
  const [all, setAll] = useState(false);
  const from = all || q || me == null ? 0 : Math.max(0, (meIndex < 0 ? shown.length : meIndex) - SPEED_AROUND), to = all || q ? shown.length : from + SPEED_AROUND * 2;

  const meRow = me == null ? null : (
    <li className="calc-tier inv" ref={meRef} key="me">
      <b className="t15">{me}</b>
      <span className="stand calc-tier-mon"><i className="floor" aria-hidden="true" /><Mon src={spriteUrl(pokemons[basis].name)} small /></span>
      <span className="calc-tier-copy"><strong className="t15">{display(pokemons[basis])}</strong></span>
      <span className="t12">{t("{0}, 현재 설정", [SIDES[basis]])}</span>
    </li>
  );
  return (
    <div className="calc-two">
      {/* desktop: the basis and the conditions held in the 439, the speed line in the 709 (Composing a screen 27) */}
      <div className="calc-two-side">
      <Segmented value={String(basis)} onChange={value => setBasis(Number(value))} ariaLabel={t("기준 포켓몬")} options={[["0", SIDES[0]], ["1", SIDES[1]]]} />
      {pokemons[basis] && me != null ? (
        <div className="pn calc-speed-me">
          <span className="stand calc-fig"><Mon src={spriteUrl(pokemons[basis].name)} /><span className="floor" aria-hidden="true" /></span>
          <div className="calc-speed-board">
            <span className="t12 dim">{t("기준 포켓몬, {0}", [display(pokemons[basis])])}</span>
            <Fig value={String(me)} h={84} label={t("스피드 {0}", [me])} />
            <span className="t12 reg dim">{t("{0}마리 중 {1}마리가 더 빠릅니다.", [rows.length, faster])}{ties ? ` ${t("{0}마리는 같습니다.", [ties])}` : ""}</span>
          </div>
          <Button variant="link" onClick={() => { setQuery(""); requestAnimationFrame(() => meRef.current?.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" })); }}>{t("내 위치")}</Button>
        </div>
      ) : (
        <div className="calc-speed-none">
          <p className="t15 reg dim">{t("기준 포켓몬을 골라 주세요.")}</p>
          <Button variant="second" onClick={() => openPokemonPicker(basis)}>{t("포켓몬 선택")}</Button>
        </div>
      )}

      <div className="calc-speed-controls">
        <Segmented value={spread} onChange={setSpread} ariaLabel={t("상대 스피드 기준")} options={Object.entries(SPEED_SPREAD_LABELS)} />
        {/* the opponents' speed modifier as a second row of the same cells, the factor lit and its cause under it */}
        <Segmented className="calc-mod" value={modifier} onChange={setModifier} ariaLabel={t("상대 스피드 보정")}
          options={SPEED_MODIFIERS.map(m => [m.value, <><b className="t15">{m.times}</b><span className="t12">{m.cause}</span></>])} />
      </div>
      </div>
      <div className="calc-tier-wrap">
        <ListSearch compact className="calc-tier-search" q={query} setQ={setQuery} placeholder={t("포켓몬 검색")} inputProps={{ "aria-label": t("포켓몬 검색"), autoComplete: "off" }} />
        <ol className="calc-tiers">
          {from > 0 && <li className="calc-tier-more"><Button variant="second" line onClick={() => setAll(true)}>{t("더 빠른 {0}마리 보기", [from])}</Button></li>}
          {shown.slice(from, to).map((row, i) => { const index = from + i; return (
            <React.Fragment key={row.pokemon.name}>
              {index === meIndex && meRow}
              <li className={"pn calc-tier" + (me == null ? "" : row.speed > me ? " faster" : row.speed === me ? " tie" : " slower")}>
                <b className="t15">{row.speed}</b>
                <span className="stand calc-tier-mon"><i className="floor" aria-hidden="true" /><Mon src={spriteUrl(row.pokemon.name)} small loading="lazy" /></span>
                <span className="calc-tier-copy"><strong className="t15">{display(row.pokemon)}</strong></span>
                <span className="t12 reg dim">{t("종족값 {0}", [row.base])}{me != null && row.speed === me ? `${sep()}${t("동속")}` : ""}</span>
              </li>
            </React.Fragment>
          ); })}
          {meIndex === -1 && !q && meRow}
          {to < shown.length && <li className="calc-tier-more"><Button variant="second" line onClick={() => setAll(true)}>{t("더 느린 {0}마리 보기", [shown.length - to])}</Button></li>}
          {!shown.length && <li><Empty title={t("검색 결과가 없습니다.")} /></li>}
        </ol>
      </div>
    </div>
  );
}

function DexView({ pokemon, detailData, display, openPicker, onUse }) {
  const [typeFilter, setTypeFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sort, setSort] = useState("name");
  const [query, setQuery] = useState("");
  const language = useLang();
  const record = dexRecord(detailData, pokemon);
  const learnset = useMemo(() => learnsetFor(detailData, pokemon), [detailData, pokemon]);
  const moves = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/\s+/g, "");
    return learnset.map(id => ({ id, ...detailData?.moves?.[id], korean: moveName(detailData, id) }))
      .filter(move => (!typeFilter || toID(move.type) === typeFilter) && (!categoryFilter || move.category === categoryFilter))
      .filter(move => !q || `${move.korean}${move.name || ""}`.toLowerCase().replace(/\s+/g, "").includes(q))
      .sort((a, b) => sort === "power" ? (b.basePower || 0) - (a.basePower || 0) || a.korean.localeCompare(b.korean, "ko")
        : sort === "type" ? (TYPE_KO[a.type] || "").localeCompare(TYPE_KO[b.type] || "", "ko") || a.korean.localeCompare(b.korean, "ko")
          : a.korean.localeCompare(b.korean, "ko"));
  }, [learnset, detailData, typeFilter, categoryFilter, sort, query, language]);

  if (!pokemon || !record) {
    return (
      <Empty className="calc-dex-empty" title={t("도감에서 볼 포켓몬을 골라 주세요.")}>
        <Button type="button" variant="main" onClick={openPicker}>{t("포켓몬 선택")}</Button>
      </Empty>
    );
  }
  const weight = weightOf(record);
  const chart = defensiveMatchups(record.types);
  const total = STAT_KEYS.reduce((sum, key) => sum + (record.baseStats?.[key] || 0), 0);
  return (
    <div className="calc-two">
      {/* desktop: the Pokémon, its base stats and matchups in the 439, its moves in the 709 */}
      <div className="calc-two-side">
      <div className="stack calc-dex-head">
        <div className="pn stand calc-fig calc-dex-fig"><Mon src={spriteUrl(pokemon.name)} /><span className="floor" aria-hidden="true" /></div>
        <div className="pn calc-dex-copy">
          <h2 className="t20">{display(pokemon)}</h2>
          <span className="t12 reg dim">{lang() === "ko" && display(pokemon) !== record.name ? `${record.name}${sep()}` : ""}{t("전국도감 {0}", [String(record.num).padStart(4, "0")])}{weight != null ? `${sep()}${t("{0}kg (안다리걸기 위력 {1})", [weight, weightMovePower(weight)])}` : ""}</span>
          <TypeBadges types={record.types} />
          <span className="t12 reg dim">{t("특성 {0}", [record.abilities.map(ability => abilityName(ability)).join(sep())])}</span>
        </div>
      </div>
      <div className="calc-dex-actions">
        <Button variant="link" onClick={openPicker}>{t("다른 포켓몬")}</Button>
        <Button variant="link" onClick={() => onUse(0)}>{t("내 포켓몬으로 계산")}</Button>
        <Button variant="link" onClick={() => onUse(1)}>{t("상대로 계산")}</Button>
      </div>

      <div className="calc-dex-grid">
        <div className="calc-dex-block">
          <div className="tb-subhead calc-total"><span className="t12 dim">{t("종족값")}</span><Fig value={String(total)} h={52} label={t("종족값 합계 {0}", [total])} /></div>
          <div className="calc-base">
            {STAT_KEYS.map(key => {
              const base = record.baseStats?.[key] ?? 0;
              const [low, high] = statRange(base, key);
              return (
                <div className="calc-base-row" key={key}>
                  <span className="t12 tb-stat-key"><span aria-hidden="true">{STAT_LETTERS[key]}</span><span className="sr-only">{STAT_LABELS[key]}</span></span>
                  <Bar value={base / 200} />
                  <b className="t12">{base}</b>
                  <span className="t12 reg dim">{low} ~ {high}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="calc-dex-block">
          <div className="tb-subhead"><span className="t12 dim">{t("방어 상성")}</span></div>
          <div className="stack calc-matchups">
            {MULTIPLIER_LABELS().filter(([key]) => chart[key]?.length).map(([key, label], index) => (
              <div className={"calc-matchup " + (index === 0 && Number(key) > 1 ? "inv" : "pn")} key={key}>
                <b className="t15">{label}</b>
                <TypeBadges types={chart[key]} />
              </div>
            ))}
          </div>
        </div>
      </div>

      </div>
      <div className="calc-dex-block">
        <div className="tb-subhead"><span className="t12 dim">{t("배우는 기술")}</span><b className="t12">{moves.length} / {learnset.length}</b></div>
        <div className="calc-move-tools">
          <ListSearch compact q={query} setQ={setQuery} placeholder={t("기술 검색")} inputProps={{ "aria-label": t("기술 검색"), autoComplete: "off" }} />
          <Cell label={t("타입")}><Dropdown className="tb-dd" value={typeFilter} onChange={setTypeFilter} ariaLabel={t("기술 타입")} options={[{ value: "", label: t("모든 타입") }, ...TYPE_OPTIONS.map(type => ({ value: type.id, label: typeName(type) }))]} /></Cell>
          <Cell label={t("분류")}><Dropdown className="tb-dd" value={categoryFilter} onChange={setCategoryFilter} ariaLabel={t("기술 분류")} options={[{ value: "", label: t("모든 분류") }, { value: "Physical", label: t("물리") }, { value: "Special", label: t("특수") }, { value: "Status", label: t("변화") }]} /></Cell>
          <Cell label={t("정렬")}><Dropdown className="tb-dd" value={sort} onChange={setSort} ariaLabel={t("정렬")} options={MOVE_SORTS()} /></Cell>
        </div>
        <div className="calc-table-wrap">
          <table className="calc-table">
            <thead><tr><th scope="col">{t("기술||Move")}</th><th scope="col">{t("타입")}</th><th scope="col">{t("분류")}</th><th scope="col" className="num">{t("위력")}</th><th scope="col" className="num">{t("명중||Acc.")}</th><th scope="col" className="num">PP</th></tr></thead>
            <tbody>
              {moves.map(move => (
                <tr key={move.id}>
                  <td><strong>{move.korean}</strong>{move.name && move.name !== move.korean && <small>{move.name}</small>}</td>
                  <td><TypeMark id={toID(move.type)} label={TYPE_KO[move.type] || move.type} /></td>
                  <td>{CATEGORY_KO[move.category] || move.category}</td>
                  <td className="num">{move.category === "Status" || !move.basePower ? "" : move.basePower}</td>
                  <td className="num">{move.accuracy === true || move.accuracy == null ? "" : move.accuracy}</td>
                  <td className="num">{championsPP(move.pp) ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!moves.length && <p className="tb-pool-empty">{t("조건에 맞는 기술이 없습니다.")}</p>}
        </div>
      </div>
    </div>
  );
}

export default function CalculatorPage() {
  const initial = useMemo(readStored, []);
  /* the tab stands in the address as the records' does, so a reload and a shared link open on it; the last one used is the fallback */
  const [tab, setTab] = useQueryTab("tab", ["damage", "speed", "dex"], initial.tab);
  const [sides, putSides] = useState(initial.sides);
  const [example, setExample] = useState(Boolean(initial.example));
  const setSides = next => { setExample(false); putSides(next); };
  const [field, setField] = useState(initial.field);
  const [dexName, setDexName] = useState(initial.sides[0].name);
  const { detailData, detailStatus, koreanNames, retry } = useChampionsData();
  const [picker, setPicker] = useState(null);
  const language = useLang();
  const forSide = picker === 0 || picker === 1;
  const savedTeams = useMemo(readSavedTeams, [picker]);

  
  useEffect(() => {
    try { localStorage.setItem(CALC_STORAGE_KEY, JSON.stringify({ tab, sides: example ? [] : sides, field })); } catch { /* 저장소가 없으면 이번 방문에만 기억한다 */ }
  }, [tab, sides, field, example]);

  const legalItems = useMemo(() => detailData ? championsData.legalItems(detailData, REGULATION.id) : [], [detailData]);
  const pool = useMemo(() => detailData ? pokemonPoolForRegulation(REGULATION, detailData, legalItems) : [], [detailData, legalItems]);
  const poolByName = useMemo(() => new Map(pool.map(pokemon => [pokemon.name, pokemon])), [pool]);
  const display = useMemo(() => pokemon => pokemon ? localizedPokemonName(pokemon, koreanNames) : "", [koreanNames]);
  const pokemons = sides.map(side => poolByName.get(side.name) || null);
  const records = pokemons.map(pokemon => dexRecord(detailData, pokemon));
  const engines = useMemo(() => sides.map((side, index) => buildPokemon(detailData, records[index], side)), [detailData, sides, records[0], records[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  const setSide = (index, next) => setSides(current => current.map((side, i) => i === index ? next : side));
  const swapSides = () => setSides(([a, b]) => [b, a]);
  const choosePokemon = (index, name) => {
    const pokemon = poolByName.get(name);
    const record = dexRecord(detailData, pokemon);
    const learnable = new Set(learnsetFor(detailData, pokemon));
    setSides(current => current.map((side, i) => {
      if (i !== index) return side;
      const sameSpecies = side.name && dexRecord(detailData, poolByName.get(side.name))?.baseSpecies === record?.baseSpecies;
      return {
        ...side,
        name,
        ability: record?.abilities?.[0] || "",
        abilityOn: false,
        item: requiredItemForPokemon(detailData, pokemon) || (sameSpecies && !requiredItemForPokemon(detailData, poolByName.get(side.name)) ? side.item : ""),
        moves: sameSpecies ? side.moves.map(id => learnable.has(id) ? id : "") : ["", "", "", ""],
      };
    }));
  };
  const useInCalculator = index => {
    if (!dexName) return;
    choosePokemon(index, dexName);
    setTab("damage");
  };

  const pokemonItems = useMemo(() => pool.map(pokemon => {
    const record = dexRecord(detailData, pokemon);
    const label = display(pokemon);
    return {
      value: pokemon.name, label, sub: label !== pokemon.name ? record?.name || pokemon.name : "",
      img: spriteUrl(pokemon.name), badges: <TypeBadges types={record?.types || []} />,
      match: query => matchesPokemonSearch(pokemon, label, query.trim()),
    };
  }).sort((a, b) => a.label.localeCompare(b.label, "ko")), [pool, detailData, display]);

  // the saved teams' members head the side picker under 내 팀; picking one brings its whole set
  const teamItems = useMemo(() => {
    if (!forSide || !detailData) return [];
    return savedTeams.flatMap(team => team.members.map((saved, index) => {
      const member = memberFromSaved(saved, REGULATIONS[team.regulationId] || REGULATION, { detailData, legalItems });
      if (member.resolutionState !== "resolved" || !poolByName.has(member.pokemon.name)) return null;
      const label = display(member.pokemon);
      return {
        value: `team:${team.id}:${index}`, member, label, img: spriteUrl(member.pokemon.name), group: t("내 팀"),
        sub: `${team.name}${member.item ? `${sep()}${itemName(detailData, member.item)}` : ""}`,
        badges: <TypeBadges types={dexRecord(detailData, member.pokemon)?.types || []} />,
        search: `${label}${member.pokemon.name}${team.name}`.toLowerCase().replace(/\s+/g, ""),
      };
    })).filter(Boolean);
  }, [forSide, savedTeams, detailData, legalItems, poolByName, display, language]);
  const sideItems = useMemo(() => teamItems.length ? [...teamItems, ...pokemonItems.map(item => ({ ...item, group: t("전체") }))] : pokemonItems, [teamItems, pokemonItems, language]);
  const pickForSide = value => {
    const entry = teamItems.find(item => item.value === value);
    if (entry) setSide(picker, { ...sideFromMember(entry.member), conds: sides[picker].conds });
    else choosePokemon(picker, value);
  };

  const loading = detailStatus !== "ready";
  return (
    <section className="sec calc-page" data-tab={tab}>
      <h1 className="page-title">{t("계산기")}</h1>
      <div className="calc-body">
      <div className="calc-tabs">
        <TabsLine value={tab} onChange={setTab} label={t("계산기 보기")} options={[["damage", t("대미지")], ["speed", t("스피드")], ["dex", t("도감")]]} />
      </div>

      {detailStatus === "error" ? (
        <ErrorNote onRetry={retry}>{t("포켓몬 데이터를 불러오지 못했습니다. 연결 상태를 확인한 뒤 다시 시도해 주세요.")}</ErrorNote>
      ) : loading ? <Loader /> : (
        <div className="calc-swap" key={tab}>
          {tab === "damage" && <DamageView example={example} sides={sides} setSide={setSide} swapSides={swapSides} field={field} setField={setField} records={records} pokemons={pokemons} engines={engines}
            detailData={detailData} legalItems={legalItems} display={display} openPokemonPicker={setPicker} />}
          {tab === "speed" && <SpeedView sides={sides} engines={engines} pokemons={pokemons} pool={pool} detailData={detailData} display={display} field={field} openPokemonPicker={setPicker} />}
          {tab === "dex" && <DexView pokemon={poolByName.get(dexName) || null} detailData={detailData} display={display} openPicker={() => setPicker("dex")} onUse={useInCalculator} />}
        </div>
      )}
      </div>

      {picker != null && <PickerSheet title={forSide ? SIDE_NAMES()[picker] : t("도감")} placeholder={teamItems.length ? t("포켓몬이나 팀 이름 검색") : t("이름, 영문 이름 검색")}
        items={forSide ? sideItems : pokemonItems} recentKey="ypl-recent-pokemon" recentLabel={t("최근 고른 포켓몬")}
        selected={forSide ? sides[picker]?.name : dexName}
        onPick={value => forSide ? pickForSide(value) : setDexName(value)} onClose={() => setPicker(null)} />}
    </section>
  );
}
