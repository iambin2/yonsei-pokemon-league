import React, { useState } from "react";
import { Mon } from "../components/common/Board.jsx";
import ChampionSheet from "../components/common/ChampionSheet.jsx";
import { championLine } from "../components/home/homeFacts.js";
import { useChampions } from "../components/common/useChampions.js";
import { generationUnit } from "../services/hallOfFamePresentation.js";
import Button from "../components/common/Button.jsx";
import Fig from "../components/common/Fig.jsx";
import { resolveSiteConfig, sayDefault } from "../services/siteConfig.js";
import { t } from "../i18n/t.js";

/* ============================== ABOUT ==============================
   Draft B, 2026-12-24: the page's own parts (the league's name beside 2023년 5월, the champions, the three steps, the season's flow, the
   history). The opening stands as the hall's does: under 소개 the first event's
   year and month as the page's one giant figure on a 2px rule, then the league's name, its sentence and the one key. Under it one grid of four
   equal columns: the first names the part, the other three hold it, so every edge is one of four. A competition is said once: in the flow, or beside the two leagues under it. */
// the page's words are read as it is drawn, so they follow the site's language
const STEPS = (discord, go) => [
  { t: t("디스코드 참여"), d: t("대회 소식과 상대를 디스코드에서 만납니다."), cta: t("디스코드 열기"), href: discord },
  { t: t("공지에서 신청"), d: t("대회 공지의 신청 버튼으로 참가합니다."), cta: t("공지 보기"), onClick: () => go?.("news") },
  { t: t("공식 파티 제출"), d: t("대회 시작 전까지 사이트에서 파티를 제출합니다."), cta: t("팀 빌더 열기"), onClick: () => go?.("builder") },
];
const FLOW = () => [t("매월 파이컵"), t("포인트 누적"), t("챔피언스 시리즈"), t("시즌 챔피언")];
const LEAGUES = () => [
  { t: t("마스터 리그"), tag: t("상위 정규 리그"), d: t("순위마다 포인트를 얻습니다. 루키 리그 우승자와 기존 참가자가 겨룹니다.") },
  { t: t("루키 리그"), tag: t("입문 정규 리그"), d: t("우승하면 마스터 리그로 올라가고 \"슈퍼루키\" 칭호를 얻습니다.") },
  { t: t("파이컵 라이트"), tag: t("번개 대회"), d: t("포인트가 없고 자체 상품을 겁니다.") },
];

/* a part of the page: its name in the first column (more: a link under it), what it holds in the other three */
const Part = ({ id, title, more, children }) => <section className="ab-part" aria-labelledby={id}>
  <div className="ab-part-name"><h2 className="t20" id={id}>{title}</h2>{more}</div><div className="ab-body">{children}</div>
</section>;

export default function AboutPage({ go, data, admin }) {
  const cfg = resolveSiteConfig(data?.siteConfig);
  const timeline = cfg.aboutTimeline;
  const champions = useChampions(data, admin), [pop, setPop] = useState(null);
  return (<section className="about">
    <header>
      <h1 className="page-title">{t("소개")}</h1>
      <div className="ab-since" role="img" aria-label={t("첫 대회 2023년 5월, 파이컵")}>
        <span className="t12 dim">{t("첫 대회, 파이컵")}</span>
        <span className="ab-since-fig" aria-hidden="true"><Fig value="2023" h={220} label="" /><span className="t32">{t("년||after a year's figure")}</span><Fig value="5" h={220} label="" /><span className="t32">{t("월||after the month of a year and month")}</span></span>
      </div>
      <div className="ab-under">
        <div className="ab-say">
          <p className="t32">{t("포켓몬 센터 연세점의 배틀 리그")}</p>
          <p className="t20 reg dim">{t("매월 파이컵을 열고, 학기마다 챔피언을 가립니다.")}</p>
        </div>
        <Button variant="main" icon="ext" href={cfg.discordUrl} target="_blank" rel="noreferrer">{t("디스코드 참여")}</Button>
      </div>
    </header>

    {champions.length > 0 && <Part id="ab-champs" title={t("역대 챔피언")} more={<button type="button" className="sh-link" onClick={() => go?.("champions")}>{t("명예의 전당")}</button>}>
      <div className="ab-champs">{champions.slice(0, 6).map(c => (
        <button type="button" key={c.key} className="ab-champ" onClick={() => setPop(c)} aria-label={`${c.label} ${c.name}, ${championLine(c)}, ${t("파티 보기")}`}>
          <span className="stand"><Mon src={c.party[0]?.img} /></span>
          <span className="ab-champ-gen"><Fig value={String(c.generation)} h={40} label="" /><span className="t12 dim">{generationUnit(c.generation)}</span></span>
          <b className="t20">{c.name}</b>
        </button>
      ))}</div>
    </Part>}

    <Part id="ab-join" title={t("참가하는 방법")}>
      <ol className="ab-three">{STEPS(cfg.discordUrl, go).map(s => (
        <li key={s.t} className="ab-item">
          <b className="t20">{s.t}</b>
          <p className="read">{s.d}</p>
          <Button variant="link" {...(s.href ? { href: s.href, target: "_blank", rel: "noreferrer" } : { onClick: s.onClick })}>{s.cta}</Button>
        </li>
      ))}</ol>
    </Part>

    <Part id="ab-flow" title={t("시즌의 흐름")}>
      <ol className="t32 ab-flow">{FLOW().map(w => <li key={w}>{w}</li>)}</ol>
      <ul className="ab-three">{LEAGUES().map(l => (
        <li key={l.t} className="ab-item">
          <span className="ab-item-head"><b className="t20">{l.t}</b><span className="t12 dim">{l.tag}</span></span>
          <p className="read">{l.d}</p>
        </li>
      ))}</ul>
    </Part>

    <Part id="ab-time" title={t("리그 연혁")}>
      <ol className="ab-times">{timeline.map((e, i) => (
        <li key={`${e.when}-${e.title}`} className={"ab-time" + (i === timeline.length - 1 ? " now" : "")}>
          <span className="ab-when">{sayDefault(e.when)}</span>
          <b className="t15">{sayDefault(e.title)}</b>
          <p className="read">{sayDefault(e.body)}</p>
        </li>
      ))}</ol>
    </Part>

    {/* the credits the battle once carried in its side column (2026-11-24, the owner: "정말 아무도 신경 안 쓰는 곳으로 치워버리든가") */}
    <p className="t12 dim ab-credit">{t("배틀 엔진 Pokémon Showdown (MIT), 음악 YPL, 효과음 Kenney, Lentikula, BigSoundBank, OpenGameArt (CC0)")}</p>
    {pop && <ChampionSheet name={pop.name} line={championLine(pop)} generation={pop.generation} genText={pop.label} reigning={pop === champions[0]}
      party={pop.party} sets={pop.sets} regulationId={pop.regulationId} onClose={() => setPop(null)} />}
  </section>);
}
