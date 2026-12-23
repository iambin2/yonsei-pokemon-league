import React, { useState } from "react";
import { Mon, SectionHead } from "../components/common/Board.jsx";
import ChampionSheet from "../components/common/ChampionSheet.jsx";
import { championLine } from "../components/home/homeFacts.js";
import { useChampions } from "../components/common/useChampions.js";
import { generationUnit } from "../services/hallOfFamePresentation.js";
import Button from "../components/common/Button.jsx";
import Fig from "../components/common/Fig.jsx";
import { resolveSiteConfig, sayDefault } from "../services/siteConfig.js";
import { t } from "../i18n/t.js";

/* ============================== ABOUT ==============================
   What the league is comes before how to join it (2026-12-23): the league's name in the page's big type with one sentence and
   ↗ 디스코드 참여, the first event as a thin figure beside it, then every champion standing on one line with the Pokémon that opened
   their party, then the three steps to join. Then the season's flow as one line of words under its rule, the history as four stops (now the one with the thick
   rule), and the competitions beside the leagues, each with its kind in a dim word. Neighbours never share a size and a form
   (Composing a screen 25). */
// the page's words are read as it is drawn, so they follow the site's language
const STEPS = () => [
  { t: t("디스코드 참여"), d: t("대회 소식과 상대를 디스코드에서 만납니다."), cta: t("디스코드 열기") },
  { t: t("공지에서 신청"), d: t("대회 공지의 신청 버튼으로 참가합니다."), cta: t("공지 보기"), to: "news" },
  { t: t("공식 파티 제출"), d: t("대회 시작 전까지 사이트에서 파티를 제출합니다."), cta: t("팀 빌더 열기"), to: "builder" },
];
const FLOW = () => [t("매월 파이컵"), t("포인트 누적"), t("챔피언스 시리즈"), t("시즌 챔피언")];
const COMPS = () => [
  { name: t("파이컵"), tag: t("매월 정규 대회"), lit: true, desc: t("여기서 얻은 포인트로 챔피언스 시리즈 출전권에 도전합니다.") },
  { name: t("파이컵 라이트"), tag: t("번개 대회"), desc: t("포인트가 없고 자체 상품을 겁니다.") },
  { name: t("챔피언스 시리즈"), tag: t("학기 최강전"), desc: t("그 학기의 챔피언을 가리는 대회입니다.") },
];
const LEAGUES = () => [
  { name: t("마스터 리그"), tag: t("상위 정규 리그"), lit: true, desc: t("루키 리그 우승자와 기존 참가자가 겨루는 정규 리그입니다.") },
  { name: t("루키 리그"), tag: t("입문 정규 리그"), desc: t("우승하면 마스터 리그로 올라가고 \"슈퍼루키\" 칭호를 얻습니다.") },
];

/* a competition or a league: its name, its kind as a word after it (the regular one lit), one line under */
const Kinds = ({ items }) => <div className="stack opens">{items.map(c => (
  <div key={c.name} className="pn ab-kind">
    <span className="ab-kind-head"><b className="t20">{c.name}</b><span className={"t12 ab-tag" + (c.lit ? "" : " dim")}>{c.tag}</span></span>
    {c.desc && <p className="read">{c.desc}</p>}
  </div>))}</div>;

export default function AboutPage({ go, data, admin }) {
  const cfg = resolveSiteConfig(data?.siteConfig);
  const timeline = cfg.aboutTimeline;
  const champions = useChampions(data, admin), [pop, setPop] = useState(null);
  return (<section className="about">
    <h1 className="page-title">{t("소개")}</h1>

    <div className="opens ab-screen">
      <section className="ab-lead" aria-labelledby="ab-name">
        <h2 className="big-name ab-name" id="ab-name">{t("포켓몬센터 연세점의 배틀 리그")}</h2>
        <p className="ab-say">{t("매월 파이컵을 열고, 학기마다 챔피언을 가립니다.")}</p>
        <Button variant="main" icon="ext" href={cfg.discordUrl} target="_blank" rel="noreferrer">{t("디스코드 참여")}</Button>
      </section>
      <div className="ab-facts">
        <div className="ab-since" aria-label={t("첫 대회 2023년 5월, 파이컵")}>
          <span className="t12 dim">{t("첫 대회, 파이컵")}</span>
          <span className="ab-since-fig" aria-hidden="true"><Fig value="2023" h={84} label="" /><span className="t20">{t("년||after a year's figure")}</span><Fig value="5" h={84} label="" /><span className="t20">{t("월||after the month of a year and month")}</span></span>
        </div>
        <dl className="stack ab-spec">
          <div className="pn2"><dt className="t12 dim">{t("리그")}</dt><dd className="t15">{t("마스터 리그, 루키 리그")}</dd></div>
        </dl>
      </div>
    </div>

    {champions.length > 0 && <section className="ab-sec" aria-labelledby="ab-champs">
      <SectionHead id="ab-champs" title={t("역대 챔피언")} link={t("명예의 전당")} onLink={() => go?.("champions")} />
      <div className="ab-champs">{champions.slice(0, 6).map(c => (
        <button type="button" key={c.key} className="ab-champ" onClick={() => setPop(c)} aria-label={`${c.label} ${c.name}, ${championLine(c)}, ${t("파티 보기")}`}>
          <span className="stand"><i className="floor" aria-hidden="true" /><Mon src={c.party[0]?.img} /></span>
          <span className="ab-champ-gen"><Fig value={String(c.generation)} h={40} label="" /><span className="t12 dim">{generationUnit(c.generation)}</span></span>
          <b className="t20">{c.name}</b>
        </button>
      ))}</div>
    </section>}

    <section className="ab-sec" aria-labelledby="ab-join">
      <SectionHead id="ab-join" title={t("참가하는 방법")} />
      {/* each step a door to where it is done */}
      <ol className="opens ab-steps">
        {STEPS().map(s => (
          <li key={s.t} className="pn ab-step">
            <b className="t15">{s.t}</b>
            <p className="read">{s.d}</p>
            {s.to ? <button type="button" className="ab-go t12" onClick={() => go?.(s.to)}>{s.cta}</button>
              : <a className="ab-go t12" href={cfg.discordUrl} target="_blank" rel="noreferrer">{s.cta}</a>}
          </li>
        ))}
      </ol>
    </section>

    <section className="ab-sec" aria-labelledby="ab-flow">
      <SectionHead id="ab-flow" title={t("시즌의 흐름")} />
      <ol className="opens ab-flow">{FLOW().map(w => <li key={w} className="t20">{w}</li>)}</ol>
    </section>

    <section className="ab-sec" aria-labelledby="ab-time">
      <SectionHead id="ab-time" title={t("리그 연혁")} />
      <ol className="stack opens ab-times">
        {timeline.map((e, i) => (
          <li key={`${e.when}-${e.title}`} className={(i === timeline.length - 1 ? "inv" : "pn") + " ab-time"}>
            <span className="ab-when">{sayDefault(e.when)}</span>
            <b className="t15">{sayDefault(e.title)}</b>
            <p className="read">{sayDefault(e.body)}</p>
          </li>
        ))}
      </ol>
    </section>

    <div className="ab-two">
      <section className="ab-sec" aria-labelledby="ab-comps">
        <SectionHead id="ab-comps" title={t("세 가지 대회")} />
        <Kinds items={COMPS()} />
      </section>
      <section className="ab-sec" aria-labelledby="ab-leagues">
        <SectionHead id="ab-leagues" title={t("정규 리그")} />
        <Kinds items={LEAGUES()} />
      </section>
    </div>

    {/* the credits the battle once carried in its side column (2026-11-24, the owner: "정말 아무도 신경 안 쓰는 곳으로 치워버리든가") */}
    <p className="t12 dim ab-credit">{t("배틀 엔진 Pokémon Showdown (MIT), 음악 YPL, 효과음 Kenney, Lentikula, BigSoundBank, OpenGameArt (CC0)")}</p>
    {pop && <ChampionSheet name={pop.name} line={championLine(pop)} generation={pop.generation} genText={pop.label} reigning={pop === champions[0]}
      party={pop.party} sets={pop.sets} regulationId={pop.regulationId} onClose={() => setPop(null)} />}
  </section>);
}
