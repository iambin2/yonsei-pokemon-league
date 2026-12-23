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
   Draft A, 2026-12-24: one grid of three equal columns from the first line to the last. The page's name, what the league is and
   디스코드 참여 stand on the first line; then the season said in three giant words, each with what it is at its right, the third one
   (챔피언) bold and standing on every champion the league has had; then the three steps to join and the history on the same columns.
   A fact is said once. */
// the page's words are read as it is drawn, so they follow the site's language
const STEPS = (discord, go) => [
  { t: t("디스코드 참여"), d: t("대회 소식과 상대를 디스코드에서 만납니다."), cta: t("디스코드 열기"), href: discord },
  { t: t("공지에서 신청"), d: t("대회 공지의 신청 버튼으로 참가합니다."), cta: t("공지 보기"), onClick: () => go?.("news") },
  { t: t("공식 파티 제출"), d: t("대회 시작 전까지 사이트에서 파티를 제출합니다."), cta: t("팀 빌더 열기"), onClick: () => go?.("builder") },
];
const SEASON = (now) => [
  { w: t("파이컵"), k: t("매월 정규 대회"), d: t("마스터 리그와 루키 리그로 나누어 겨루고, 마스터 리그는 순위마다 포인트를 얻습니다. 루키 리그에서 우승하면 마스터 리그로 올라가고 \"슈퍼루키\" 칭호를 얻습니다. 번개 대회인 파이컵 라이트는 포인트가 없고 자체 상품을 겁니다.") },
  { w: t("챔피언스 시리즈"), k: t("학기 최강전"), d: t("파이컵에서 얻은 포인트로 출전권에 도전합니다.") },
  { w: t("챔피언"), k: now ? `${now.label} ${now.name}` : "", d: t("그 학기의 챔피언을 가려 명예의 전당에 올립니다.") },
];

export default function AboutPage({ go, data, admin }) {
  const cfg = resolveSiteConfig(data?.siteConfig);
  const timeline = cfg.aboutTimeline;
  const champions = useChampions(data, admin), [pop, setPop] = useState(null);
  return (<section className="about">
    <header className="ab-lead">
      <h1 className="page-title">{t("소개")}</h1>
      <div className="ab-say">
        <p className="t32">{t("포켓몬센터 연세점의 배틀 리그")}</p>
        <p className="t20 reg dim">{t("매월 파이컵을 열고, 학기마다 챔피언을 가립니다.")}</p>
      </div>
      <Button variant="main" icon="ext" href={cfg.discordUrl} target="_blank" rel="noreferrer">{t("디스코드 참여")}</Button>
    </header>

    <section className="ab-season" aria-label={t("시즌의 흐름")}>
      {SEASON(champions[0]).map(({ w, k, d }) => <div key={w} className="ab-line">
        <h2 className="big-name">{w}</h2>
        <div>{k && <b className="t15">{k}</b>}<p className="read">{d}</p></div>
      </div>)}
      {champions.length > 0 && <>
        <div className="ab-champs">{champions.slice(0, 6).map(c => (
          <button type="button" key={c.key} className="ab-champ" onClick={() => setPop(c)} aria-label={`${c.label} ${c.name}, ${championLine(c)}, ${t("파티 보기")}`}>
            <span className="stand"><Mon src={c.party[0]?.img} /></span>
            <span className="ab-champ-gen"><Fig value={String(c.generation)} h={40} label="" /><span className="t12 dim">{generationUnit(c.generation)}</span><b className="t20">{c.name}</b></span>
          </button>
        ))}</div>
        <div className="ab-more"><Button variant="link" onClick={() => go?.("champions")}>{t("명예의 전당")}</Button></div>
      </>}
    </section>

    <section className="ab-sec" aria-labelledby="ab-join">
      <SectionHead id="ab-join" title={t("참가하는 방법")} />
      <ol className="opens ab-steps">
        {STEPS(cfg.discordUrl, go).map((s, i) => (
          <li key={s.t} className="ab-step">
            <Fig value={String(i + 1)} h={52} label="" />
            <div>
              <b className="t20">{s.t}</b>
              <p className="read">{s.d}</p>
              <Button variant="link" {...(s.href ? { href: s.href, target: "_blank", rel: "noreferrer" } : { onClick: s.onClick })}>{s.cta}</Button>
            </div>
          </li>
        ))}
      </ol>
    </section>

    <section className="ab-sec" aria-labelledby="ab-time">
      <SectionHead id="ab-time" title={t("리그 연혁")} />
      <ol className="stack opens ab-times">
        {timeline.map((e, i) => (
          <li key={`${e.when}-${e.title}`} className={(i === timeline.length - 1 ? "inv" : "pn") + " ab-time"}>
            <span className="ab-when">{sayDefault(e.when)}</span>
            <b className="t20">{sayDefault(e.title)}</b>
            <p className="read">{sayDefault(e.body)}</p>
          </li>
        ))}
      </ol>
    </section>

    {/* the credits the battle once carried in its side column (2026-11-24, the owner: "정말 아무도 신경 안 쓰는 곳으로 치워버리든가") */}
    <p className="t12 dim ab-credit">{t("배틀 엔진 Pokémon Showdown (MIT), 음악 YPL, 효과음 Kenney, Lentikula, BigSoundBank, OpenGameArt (CC0)")}</p>
    {pop && <ChampionSheet name={pop.name} line={championLine(pop)} generation={pop.generation} genText={pop.label} reigning={pop === champions[0]}
      party={pop.party} sets={pop.sets} regulationId={pop.regulationId} onClose={() => setPop(null)} />}
  </section>);
}
