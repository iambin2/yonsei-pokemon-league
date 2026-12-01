import React from "react";
import { Icon } from "../components/index.js";
import { SectionHead } from "../components/common/Board.jsx";
import Button from "../components/common/Button.jsx";
import Fig from "../components/common/Fig.jsx";
import { resolveSiteConfig, sayDefault } from "../services/siteConfig.js";
import { t } from "../i18n/t.js";

/* ============================== ABOUT ==============================
   Draft 1C (2026-11-19, the owner's pick), set as the almanac (2026-11-24): joining is the big screen, since the first question of
   someone arriving from the Discord is "can I play": the league's name at 32, the first event as a thin figure (2023년 5월), its
   leagues as a spec row and ↗ 디스코드 참여 as the main action, and the two steps after it as entries in the 439, each numbered by a
   thin figure. Then the season's flow as one line of words under its rule, the history as four stops (now the one with the thick
   rule), and the competitions beside the leagues, each with its kind in a dim word. Neighbours never share a size and a form
   (Composing a screen 25). */
// the page's words are read as it is drawn, so they follow the site's language
const STEPS = () => [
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
  { name: t("마스터 리그"), tag: t("상위 정규 리그"), lit: true },
  { name: t("루키 리그"), tag: t("입문 정규 리그"), desc: t("우승하면 마스터 리그로 올라가고 ‘슈퍼루키’ 칭호를 얻습니다.") },
];

/* a competition or a league: its name, its kind as a word after it (the regular one lit), one line under */
const Kinds = ({ items }) => <div className="stack opens">{items.map(c => (
  <div key={c.name} className="pn ab-kind">
    <span className="ab-kind-head"><b className="t20">{c.name}</b><span className={"t12 ab-tag" + (c.lit ? "" : " dim")}>{c.tag}</span></span>
    {c.desc && <p className="read">{c.desc}</p>}
  </div>))}</div>;

export default function AboutPage({ go, data }) {
  const cfg = resolveSiteConfig(data?.siteConfig);
  const timeline = cfg.aboutTimeline;
  return (<section className="about">
    <h1 className="page-title">{t("소개")}</h1>

    <div className="opens ab-screen">
      <section className="ab-lead" aria-labelledby="ab-name">
        {/* the first of the steps: the steps beside it count on from 2 */}
        <Fig value="1" h={52} className="ab-n" label="1" />
        <span className="t12 dim">YPL, Yonsei Pokémon League</span>
        <b className="t32 ab-name" id="ab-name">{t("포센연의 배틀 리그")}</b>
        <div className="ab-since" aria-label={t("첫 대회 2023년 5월, 파이컵")}>
          <span className="t12 dim">{t("첫 대회, 파이컵")}</span>
          <span className="ab-since-fig" aria-hidden="true"><Fig value="2023" h={84} label="" /><span className="t20">{t("년||after a year's figure")}</span><Fig value="5" h={84} label="" /><span className="t20">{t("월||after the month of a year and month")}</span></span>
        </div>
        <dl className="stack ab-spec">
          <div className="pn2"><dt className="t12 dim">{t("리그")}</dt><dd className="t15">{t("마스터 리그, 루키 리그")}</dd></div>
        </dl>
        <Button variant="main" icon="ext" href={cfg.discordUrl} target="_blank" rel="noreferrer">{t("디스코드 참여")}</Button>
      </section>
      {/* the steps after joining the Discord, each a door to where it is done */}
      <ol className="stack ab-steps" start={2}>
        {STEPS().map((s, i) => (
          <li key={s.t} className="pn ab-step">
            <Fig value={String(i + 2)} h={52} className="ab-n" label={String(i + 2)} />
            <b className="t15">{s.t}</b>
            <p className="read">{s.d}</p>
            <button type="button" className="ab-go t12" onClick={() => go?.(s.to)}><Icon n="arrow" size={16} />{s.cta}</button>
          </li>
        ))}
      </ol>
    </div>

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
  </section>);
}
