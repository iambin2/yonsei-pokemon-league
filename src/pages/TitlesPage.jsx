import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import ShareHere from "../components/ShareHere.jsx";
import { Row, Six, TabsLine } from "../components/common/Board.jsx";
import Empty from "../components/common/Empty.jsx";
import Button from "../components/common/Button.jsx";
import Modal from "../components/common/Modal.jsx";
import { Gen, LitBoard, Medal, MedalBoard, Names, partnerName, useDesk, usePartnerMedal, usePokemonLookup } from "../components/TitleFaces.jsx";
import { cutFor, medalUrl } from "../components/titleMedal.js";
import { displaySeasonLabel, generationText } from "../services/seasonLabel.js";
import { REGIONS, TITLE_TYPES, championMedal, generationOfTitle, ownMedal, regionMedal, regionName, regionOfTitle, titleWord, typeMedal, typeOfTitle, typeWord } from "../services/titleLooks.js";
import { championOfLabel, generationUnit, orderUnit } from "../services/hallOfFamePresentation.js";
import { useItemTitle } from "../components/layout/title.js";
import { replaceQueryParams } from "../components/common/useQueryState.js";
import { useMe } from "../components/common/useMe.js";
import { moment } from "../components/common/motion.js";
import { useChampions } from "../components/common/useChampions.js";
import { heldTitles, newTitles } from "../services/titleNews.js";
import { readStorageJson, writeStorageJson } from "../services/localJson.js";
import { sep, t } from "../i18n/t.js";

/* ============================== TITLES ==============================
   (DESIGN.md "Titles and hall of fame", 2026-12-24) 모든 칭호는 잉크 하나로 찍은 소인이고, 칭호 페이지는 채워 갈 우표첩이다.
   주인이 없는 칭호는 흐린 잉크로 자리만 찍혀 있다. 소인을 누르면 그 칭호의 시트(소인과 주인들)가 열리고, 관리자 모드에서는 편집기가 열린다. */
const SEEN_TITLES = "ypl-titles-seen";
const holdersOf = item => item?.holders || [];
const param = name => new URLSearchParams(window.location.search).get(name);
const setParams = pairs => replaceQueryParams(pairs);
/* each group is a plate of the album, laid as its kind of title reads (2026-12-24, the owner's pick of draft B): the reigning champion
   large over the ones before, the types six across, the regions in their generations' order, the partners by trainer, the rest a few
   large cells a row. W is the width a group's seals stand at, [desktop, phone] */
const W = { reign: [340, 164], champion: [208, 84], type: [168, 101], region: [208, 143], partner: [208, 143], etc: [272, 143], event: [208, 143] };
const widthOf = key => W[key] || W.event;
const REGION_GEN = { 관동: 1, 성도: 2, 호연: 3, 신오: 4, 하나: 5, 칼로스: 6, 알로라: 7, 가라르: 8, 히스이: 8, 팔데아: 9 };

function Champions({ medals, champions }) {
  const desk = useDesk(), at = desk ? 0 : 1, partyOf = m => champions.find(c => c.generation === m.gen)?.party;
  const now = medals.find(m => m.reign), past = medals.filter(m => m !== now).reverse();
  return <>
    {now && <LitBoard role="list"><button type="button" role="listitem" className="tl-reign" aria-label={now.label} onClick={now.onClick}>
      <Medal spec={now.spec} w={W.reign[at]} />
      <span className="tl-main"><Gen value={now.gen} unit={generationUnit(now.gen)} h={desk ? 136 : 84} /><b className="t32">{now.name}</b>
        <span className="t12 dim">{[t("현 챔피언"), now.season].filter(Boolean).join(sep())}</span></span>
      <Six party={partyOf(now)} />
    </button></LitBoard>}
    {desk ? <MedalBoard medals={past.map(m => ({ ...m, sub: [t("{0}대", [m.gen]), m.season].filter(Boolean).join(sep()), party: partyOf(m) }))} cols={[5, 1]} w={W.champion} label={t("역대 챔피언")} />
      : <TitleRows medals={past.map(m => ({ ...m, sub: m.season, top: <Gen value={m.gen} unit={generationUnit(m.gen)} h={32} /> }))} w={W.champion[1]} />}
  </>;
}

/* the partners by trainer, the one with the most first: each trainer's name over the Pokémon they won with twice, as wide as their number */
function Partners({ items, medals, open }) {
  const list = items.filter(item => holdersOf(item).length).sort((a, b) => holdersOf(b).length - holdersOf(a).length), w = W.partner[useDesk() ? 0 : 1];
  if (!list.length) return <Empty title={t("등록된 파트너 칭호가 없습니다.")} />;
  return <LitBoard className="tl-partners">{list.map(item => <section key={item.id || item.name} style={{ "--k": Math.min(4, holdersOf(item).length) }}>
    <h2><b className="t20">{item.name}</b><span className="t12 dim">{t("파트너 {0}||how many partners a trainer has", [holdersOf(item).length])}</span></h2>
    <div role="list" aria-label={t("{0}의 파트너", [item.name])}>{holdersOf(item).map(p => { const m = medals.find(x => x.key === p);
      return <button type="button" key={p} role="listitem" className="pn tl-cell" aria-label={m?.label || p} onClick={() => open(item, { pokemon: p, trainers: m?.trainers || [item.name] })}>
        <Medal spec={m?.spec} w={w} /><b className="t15">{partnerName(p)}</b></button>; })}</div>
  </section>)}</LitBoard>;
}

/* one title a row, on a phone: its seal beside its name, its rule and its holders */
function TitleRows({ medals, w }) {
  return <LitBoard className="stack" role="list">{medals.map(m => <button type="button" key={m.key} role="listitem" aria-label={m.label}
    className={"pn tl-row" + (m.on ? "" : " off")} onClick={m.onClick}>
    {m.top}<Medal spec={m.spec} off={!m.on} w={w} />
    <span className="tl-main"><b className="t20">{m.name}</b>{m.sub && <span className="t12 dim">{m.sub}</span>}<Names names={m.names} max={6} /></span>
  </button>)}</LitBoard>;
}

/* the medals of one group, in the board's order */
function groupMedals(group, items, open, champions, partnerMedalOf, ownOpts) {
  const medal = (item, extra) => ({ key: item?.id || extra.key, item, on: holdersOf(item).length > 0, names: holdersOf(item), onClick: item ? open(item) : undefined, ...extra });
  if (group.key === "champion") {
    const hung = items.map(item => ({ item, gen: generationOfTitle(item.name) })).filter(x => x.gen).sort((a, b) => a.gen - b.gen);
    const reign = Math.max(0, ...hung.filter(x => holdersOf(x.item).length).map(x => x.gen));
    const seasonOf = gen => { const c = (champions || []).find(x => parseInt(generationText(x.gen), 10) === gen); return c ? (c.slabel ? displaySeasonLabel(c.slabel) : t("시즌 {0}", [c.season])) : ""; };
    return hung.map(({ item, gen }) => {
      const who = holdersOf(item).join(sep()), season = seasonOf(gen), now = gen === reign;
      return medal(item, { key: `g${gen}`, gen, season, names: [], name: who || t("{0}대", [gen]), reign: now, spec: championMedal(gen),
        label: `${t("{0}대 챔피언", [gen])} ${who || t("없음")}${season ? `, ${season}` : ""}${now ? `, ${t("현 챔피언")}` : ""}` });
    });
  }
  if (group.key === "type") {
    const by = new Map(items.map(item => [typeOfTitle(item.name), item]));
    return TITLE_TYPES.map(type => medal(by.get(type.id), { key: type.id, name: typeWord(type.id), spec: typeMedal(type.id), label: `${t("{0} 엑스퍼트", [typeWord(type.id)])}${holdersOf(by.get(type.id)).length ? `, ${holdersOf(by.get(type.id)).join(sep())}` : `, ${t("없음")}`}` }));
  }
  if (group.key === "region") {
    const by = new Map(items.map(item => [regionOfTitle(item.name), item]));
    return REGIONS.map(r => medal(by.get(r), { key: r, name: regionName(r), top: <Gen value={REGION_GEN[r]} unit={t("세대||the words after a generation of the games")} h={32} />, spec: regionMedal(r), label: `${t("{0} 엘리트", [regionName(r)])}${holdersOf(by.get(r)).length ? `, ${holdersOf(by.get(r)).join(sep())}` : `, ${t("없음")}`}` }));
  }
  if (group.key === "partner") {
    /* 파트너는 거꾸로 적힌다: 항목의 이름이 트레이너, holders 가 포켓몬. 같은 포켓몬은 소인 하나에 그 트레이너들이 함께 선다. */
    const by = new Map();
    items.forEach(item => holdersOf(item).forEach(p => { const g = by.get(p) || { item, trainers: [] }; g.trainers.push(item.name); by.set(p, g); }));
    return [...by].map(([p, g]) => ({ key: p, item: g.item, trainers: g.trainers, on: true, name: partnerName(p), onClick: open(g.item, { pokemon: p, trainers: g.trainers }),
      spec: partnerMedalOf ? partnerMedalOf(p) : null, label: t("{0}의 파트너 {1}", [g.trainers.join(sep()), partnerName(p)]) }));
  }
  // a seal that may carry a Pokémon waits for the directory its picture is found in, so no paw stands first (2026-12-24)
  return items.map(item => medal(item, { key: item.name, name: titleWord(item.name), sub: item.desc ? titleWord(item.desc) : "", spec: ownOpts ? ownMedal(item, ownOpts) : null, label: `${titleWord(item.name)}${holdersOf(item).length ? `, ${holdersOf(item).join(sep())}` : `, ${t("없음")}`}` }));
}

/* a title's name as its sheet and the browser's tab say it. A champion's seal and a trainer's sheet say 1대 챔피언; the record keeps
   its own name (초대 챔피언) */
const sheetTitle = ({ group, item, partner }) => partner ? t("파트너 {0}||a partner title named by its Pokémon", [partnerName(partner.pokemon)]) : group.key === "champion" ? championOfLabel(item.name) : titleWord(item.name);

/* 칭호의 시트: 그 칭호의 소인과 조건, 주인 수, 주인을 받은 순서대로. 이름을 누르면 그 트레이너의 기록. */
/* 파트너 소인은 포켓몬 하나에 그 트레이너들이 함께 서므로, 시트의 주인은 그 트레이너들이다(partner: { pokemon, trainers }). 메달은 다른 칭호와 같이 선다. */
function TitleSheet({ group, item, spec, partner, fresh = false, go, onClose }) {
  const holders = partner ? partner.trainers : holdersOf(item);
  const title = sheetTitle({ group, item, partner });
  // a title just won is a moment (motion.js): its seal comes on, the rule draws in, and its name rises over it
  const face = useRef(null);
  useLayoutEffect(() => { if (fresh) moment(face.current); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const record = name => go ? () => { onClose(); go("records", { trainer: name }); } : undefined;
  return <Modal title={fresh ? t("새 칭호") : title} hint={titleWord(partner ? group.desc : item.desc || group.desc)} record={!fresh} action={<ShareHere title={title} />} className="tl-sheet" onClose={onClose}>
    <div className={fresh ? undefined : "tl-sheet-two"}>
    <div className={fresh ? "tl-sheet-won" : undefined} ref={face}>
      <div className="tl-sheet-face"><span data-m="seal 100"><Medal spec={spec} off={!holders.length} w={216} /></span></div>
      {fresh && <div className="tl-won"><i className="tl-won-rule" data-m="line 420" aria-hidden="true" /><b className="t32" data-m="rise 560">{title}</b><span className="t15 dim" data-m="rise 640">{fresh}</span></div>}
    </div>
    <section className="tl-sheet-sec">
      {/* the sheet's title is its h3, so the section under it is an h4; with no holder the empty line says it alone */}
      {holders.length > 0 && <h4 className="t12 dim">{t("주인 {0}명", [holders.length])}</h4>}
      {holders.length ? <div className="stack">
        {holders.map((name, i) => <Row key={name} title={name} value={<span className="t15 dim">{i + 1}{orderUnit(i + 1)}</span>}
            onClick={record(name)} label={t("{0}호 {1}, 기록 보기", [i + 1, name])} />)}
      </div> : <Empty title={t("아직 주인이 없습니다.")} />}
    </section>
    </div>
  </Modal>;
}

export default function TitlesPage({ data, admin, setModal, go }) {
  const groups = data.titleGroups || [];
  // the group and the seal open are in the address (?tab=, ?title=), so a reload or a shared link opens the same seal
  const [openKey, setOpenKey] = useState(() => { const asked = param("tab"); return groups.some(x => x.key === asked) ? asked : groups.length ? groups[0].key : null; });
  const [sheet, setSheet] = useState(null);
  useItemTitle(sheet ? sheetTitle(sheet) : null);
  const choose = key => { setOpenKey(key); setParams({ tab: key, title: null }); };
  const close = () => { setSheet(null); setParams({ title: null }); };
  const partnerMedalOf = usePartnerMedal();
  const champions = useChampions(data, admin);
  const pokemonLookup = usePokemonLookup();
  const ownOpts = pokemonLookup ? { pokemonPicture: pokemonLookup.pictureOf, pokemonList: pokemonLookup.list } : undefined;
  const g = groups.find(x => x.key === openKey) || groups[0];
  const items = g ? (g.items || []) : [];
  const medals = g ? groupMedals(g, items, (item, partner) => () => open(item, partner), data.champions, partnerMedalOf, ownOpts) : [];
  // 관리자 모드에서는 칭호가 편집기의 문이고, 그 밖에서는 칭호 시트의 문이다
  function open(item, partner) {
    if (admin) { setModal({ type: "title", groupKey: g.key, item }); return; }
    // a trainer with two partners stands on two medals of one item, so a partner's medal is found by its Pokémon
    const m = medals.find(x => partner ? x.key === partner.pokemon : x.item === item);
    setSheet({ group: g, item, partner });
    setParams({ title: partner ? partner.pokemon : (m?.key ?? item?.name) });
  }
  // a seal named in the address opens once the board stands
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current || admin || !medals.length) return;
    restored.current = true;
    const k = param("title");
    if (!k) return;
    const m = [...medals, ...strayMedals].find(x => String(x.key) === k);
    if (m?.onClick) m.onClick(); else setParams({ title: null });
  }, [medals.length]);
  /* a title won since the last look opens by itself, once: the group it is in, then its sheet. Several at once open the latest of them */
  const me = useMe();
  useEffect(() => {
    if (admin || !me?.name || !groups.length || param("title") || (openKey === "partner" && !partnerMedalOf)) return;
    const held = heldTitles(groups, me.name), won = newTitles(held, readStorageJson(SEEN_TITLES), me.name).pop();
    if (won && won.group !== g) { setOpenKey(won.group.key); return; }
    writeStorageJson(SEEN_TITLES, { name: me.name, keys: held.map(x => x.key) });
    if (!won) return;
    const m = medals.find(x => won.pokemon ? x.key === won.pokemon : x.item === won.item);
    setSheet({ group: g, item: won.item, partner: won.pokemon ? { pokemon: won.pokemon, trainers: m?.trainers || [me.name] } : undefined, fresh: me.name });
  }, [me?.name, groups, openKey, Boolean(partnerMedalOf)]); // eslint-disable-line react-hooks/exhaustive-deps
  // the other groups' medals are drawn while this one is read, so a tab pressed switches on whole (this board's own were asked for first)
  const at = useDesk() ? 0 : 1;
  useEffect(() => {
    if (!partnerMedalOf) return;
    for (const x of groups) if (x !== g) for (const m of groupMedals(x, x.items || [], () => undefined, data.champions, partnerMedalOf, ownOpts))
      if (m.spec) medalUrl(m.spec, !m.on, cutFor((m.reign ? W.reign : widthOf(x.key))[at]), true);
  }, [groups, Boolean(partnerMedalOf), at]);
  // 타입과 지방 판에 자리가 없는 항목(운영자가 더한 이름)은 제 소인으로 뒤에 선다
  const strays = g?.key === "type" ? items.filter(item => !typeOfTitle(item.name)) : g?.key === "region" ? items.filter(item => !regionOfTitle(item.name)) : [];

  const strayMedals = strays.length ? groupMedals({ key: "own" }, strays, item => () => open(item), undefined, undefined, ownOpts) : [];
  /* the open sheet's seal is read from the board as it stands now: a sheet opened from its address before the Pokémon directory had
     come held no seal, and stayed without one (2026-12-24) */
  const sheetSpec = sheet && [...medals, ...strayMedals].find(m => sheet.partner ? m.key === sheet.partner.pokemon : m.item === sheet.item)?.spec;

  return (<section className="tt">
    <header className="tt-head"><h1 className="page-title">{t("칭호")}</h1>{admin && g && <Button variant="link" onClick={() => setModal({ type: "title", groupKey: g.key })}>칭호 추가</Button>}</header> {/* // i18n-keep: 관리자만 봄 */}
    {/* no line of counts: the board itself shows which medals are struck and which wait (2026-11-19, Made by people) */}
    {groups.length > 1 && <div className="tt-tabs"><TabsLine value={g?.key} onChange={choose} label={t("칭호 분류")} options={groups.map(x => [x.key, titleWord(x.name)])} /></div>}

    {g ? <div key={g.key}>
      <div className="stack tl-board">
        {g.desc && <div className="pn tl-rule"><span className="t12 dim">{t("조건||title requirement")}</span><b className="t15">{titleWord(g.desc)}</b></div>}
        {g.key === "champion" ? <Champions medals={medals} champions={champions} />
          : g.key === "partner" ? <Partners items={items} medals={medals} open={open} />
          : g.key === "etc" && at ? <TitleRows medals={medals} w={W.etc[1]} />
          : <MedalBoard medals={medals} cols={{ type: [6, 3], region: [5, 2], etc: [3, 2] }[g.key] || [4, 2]} w={widthOf(g.key)} max={g.key === "type" ? [9, 2] : [9, 4]} label={titleWord(g.name)} />}
        {strays.length > 0 && <MedalBoard medals={strayMedals} cols={[4, 2]} w={W.event} label={t("{0} 그 밖", [titleWord(g.name)])} />}
      </div>
    </div> : <Empty title={t("등록된 칭호가 없습니다.")} />}
    {sheet && <TitleSheet {...sheet} spec={sheetSpec} go={go} onClose={close} />}
  </section>);
}
