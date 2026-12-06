import React, { useEffect, useMemo, useState } from "react";
import {
  Bar,
  Button,
  Chips,
  Choice,
  Counter,
  Empty,
  Field,
  Fig,
  Lead,
  Modal,
  Row,
  SectionHead,
  Steps,
  TabsLine,
} from "../components/index.js";
import Loader from "../components/common/Loader.jsx";
import { PushBoard } from "../components/common/PushControl.jsx";
import { SEED } from "../data/siteSeed.js";
import NewsPage from "./NewsPage.jsx";
import BoardPage from "./BoardPage.jsx";
import BracketsPage from "./BracketsPage.jsx";
import RecordsPage from "./RecordsPage.jsx";
import { useResources } from "./BattlePage.jsx";
import { TournamentGimmickHud, WorldTournamentOpen } from "./battle/WorldTournament.jsx";
import { CupList, CupMake } from "./battle/Cups.jsx";
import { RunHearts, StreakBand, SwapTable, TrackBar } from "./battle/Streak.jsx";
import { ReplayBar } from "./battle/Replay.jsx";
import { AnnEditor, ChampionEditor, LoginModal, RoundsEditor, StandingsEditor, TitleItemEditor } from "../admin/editors/AdminEditors.jsx";
import { FREE_BOARD_KEY, PRIVATE_BRACKETS_KEY, SHOWCASE_KEY } from "../services/communityStore.js";

const SCENARIOS = [
  ["news", "공지"],
  ["board", "게시판"],
  ["bracket", "대진표"],
  ["records", "기록실"],
  ["alerts", "알림"],
  ["battle", "배틀"],
  ["admin", "운영"],
];

const noop = () => {};
const noopAsync = async () => true;
const flashLog = (msg) => { console.info("[AuditLab]", msg); };

const LAB_TEAM_MEMBERS = [
  { pokemonName: "Gardevoir", abilityId: "trace", itemId: "choicespecs", natureId: "timid", evs: { hp: 0, atk: 0, def: 0, spa: 32, spd: 4, spe: 32 }, moves: ["moonblast", "psychic", "thunderbolt", "trick"] },
  { pokemonName: "Garchomp", abilityId: "roughskin", itemId: "lifeorb", natureId: "jolly", evs: { hp: 0, atk: 32, def: 0, spa: 0, spd: 4, spe: 32 }, moves: ["earthquake", "dragonclaw", "rockslide", "protect"] },
  { pokemonName: "Incineroar", abilityId: "intimidate", itemId: "sitrusberry", natureId: "careful", evs: { hp: 32, atk: 4, def: 12, spa: 0, spd: 16, spe: 4 }, moves: ["fakeout", "flareblitz", "knockoff", "partingshot"] },
  { pokemonName: "Rillaboom", abilityId: "grassysurge", itemId: "assaultvest", natureId: "adamant", evs: { hp: 32, atk: 32, def: 0, spa: 0, spd: 4, spe: 0 }, moves: ["fakeout", "grassyglide", "woodhammer", "uturn"] },
  { pokemonName: "Flutter Mane", abilityId: "protosynthesis", itemId: "focussash", natureId: "timid", evs: { hp: 0, atk: 0, def: 4, spa: 32, spd: 0, spe: 32 }, moves: ["moonblast", "shadowball", "icywind", "protect"] },
  { pokemonName: "Greninja", abilityId: "protean", itemId: "expertbelt", natureId: "timid", evs: { hp: 0, atk: 0, def: 0, spa: 32, spd: 4, spe: 32 }, moves: ["hydropump", "darkpulse", "icebeam", "uturn"] },
];

const LAB_DATA = {
  ...SEED,
  announcements: [
    {
      id: "lab-ann-1",
      date: "2026-12-10",
      title: "YPL 시즌 3 마스터와 루키 개인전 참가 신청",
      body: "연세 포켓몬 리그 시즌 3 첫 공식 대회를 엽니다.\n싱글과 더블 규정 확인 후 기간 내에 신청과 파티 제출을 마쳐 주세요.",
      pinned: true,
      link: "https://forms.gle/ypl-guide",
      linkLabel: "대회 규정 안내",
      link2: "https://discord.com",
      link2Label: "디스코드 공지",
      form: {
        enabled: true,
        buttonLabel: "참가 신청",
        closesAt: "2099-12-20T23:59",
        eventDraft: {
          name: "YPL 시즌 3 개인전",
          eventType: "pokecup",
          division: "both",
          isTeamEvent: false,
          battleFormat: "single",
          startsAt: "2099-12-22T14:00",
          regulationId: "m-d",
          cupRuleId: "none",
        },
        fields: [
          { id: "f-name", type: "text", label: "트레이너 이름", required: true },
          { id: "f-div", type: "choice", label: "참가 리그", options: ["마스터", "루키"], required: true },
          { id: "f-note", type: "textarea", label: "각오 한마디", required: false },
        ],
        responses: [
          { id: "resp-1", trainerName: "정두호", answers: { "f-name": "정두호", "f-div": "마스터", "f-note": "이번 시즌도 우승 도전합니다." }, createdAt: "2026-12-06T09:30:00Z" },
          { id: "resp-2", trainerName: "가람", answers: { "f-name": "가람", "f-div": "루키", "f-note": "첫 출전입니다." }, createdAt: "2026-12-06T10:15:00Z" },
        ],
      },
    },
    {
      id: "lab-ann-2",
      date: "2026-12-04",
      title: "파이컵 라이트 팀전 결과 반영 안내",
      body: "지난 주말 진행된 파이컵 라이트 기록이 기록실에 반영되었습니다.",
      pinned: false,
    },
  ],
  rosters: [
    {
      id: "lab-roster-1",
      owner: "정두호",
      date: "2026-12-01",
      tournamentName: "YPL 시즌 2 파이컵",
      regulationId: "m-d",
      format: "double",
      place: 1,
      team: { members: LAB_TEAM_MEMBERS },
    },
    {
      id: "lab-roster-2",
      owner: "가람",
      date: "2026-12-01",
      tournamentName: "YPL 시즌 2 파이컵",
      regulationId: "m-d",
      format: "double",
      place: 2,
      team: { members: LAB_TEAM_MEMBERS.slice(0, 4) },
    },
  ],
  brackets: [
    {
      id: "lab-bk-1",
      name: "YPL 시즌 3 시범 토너먼트",
      format: "elim",
      status: "active",
      createdAt: "2026-12-06T12:00:00Z",
      parts: [
        { id: "p1", name: "정두호" },
        { id: "p2", name: "이종우" },
        { id: "p3", name: "김현민" },
        { id: "p4", name: "이제빈" },
      ],
      rounds: [
        [
          { id: "m1", a: "p1", b: "p4", winner: "p1", sa: 2, sb: 0, table: "1번" },
          { id: "m2", a: "p2", b: "p3", winner: null, sa: 1, sb: 1, table: "2번", schedule: "14:30" },
        ],
        [
          { id: "m3", a: "p1", b: null, winner: null, table: "방송" },
        ],
      ],
    },
  ],
};

function seedCommunityStorage() {
  const freeItems = [
    {
      id: "lab-post-1",
      parentId: null,
      title: "가디안 중심 M-D 더블 파티 후기",
      body: "트릭룸과 스카프 선택지를 함께 두고 굴려 보니 대면 안정감이 꽤 좋았습니다.\n후반 스위퍼로 개굴닌자를 두면 턴 계산이 편합니다.",
      nick: "정두호",
      link: "https://example.com/party-notes",
      createdAt: "2026-12-06T08:00:00Z",
      hasPin: true,
      comments: [],
    },
    {
      id: "lab-post-2",
      parentId: null,
      title: "루키 리그 참가 팁",
      body: "선봉 심리전 정리해 둔 글입니다.",
      nick: "가람",
      secret: true,
      createdAt: "2026-12-05T19:00:00Z",
      hasPin: true,
      comments: [],
    },
    {
      id: "lab-cmt-1",
      parentId: "lab-post-1",
      body: "어흥염 대신 다른 위협 요원을 쓰는 경우는 어떤가요?",
      nick: "나래",
      createdAt: "2026-12-06T09:10:00Z",
      hasPin: true,
    },
    {
      id: "lab-cmt-2",
      parentId: "lab-post-1",
      replyTo: "lab-cmt-1",
      body: "선출 폭이 좁아져서 가급적 어흥염을 유지하는 편이 좋았습니다.",
      nick: "정두호",
      createdAt: "2026-12-06T09:25:00Z",
      hasPin: true,
    },
  ];
  const showcaseItems = [
    {
      id: "lab-sc-1",
      parentId: null,
      kind: "party",
      format: "double",
      nick: "정두호",
      title: "가디안 + 한카리아스 스탠다드",
      body: "더블 M-D 기준 6마리 조합입니다.",
      createdAt: "2026-12-06T07:00:00Z",
      hasPin: true,
      names: ["가디안", "한카리아스", "어흥염", "고릴타", "날개치는머리", "개굴닌자"],
      team: { name: "가디안 스탠다드", regulationId: "m-d", cupRuleId: "none", members: LAB_TEAM_MEMBERS },
      comments: [],
    },
    {
      id: "lab-sc-2",
      parentId: null,
      kind: "sample",
      format: "single",
      nick: "이제빈",
      title: "구애안경 가디안 샘플",
      body: "스피드 보정 샘플입니다.",
      createdAt: "2026-12-05T14:00:00Z",
      hasPin: true,
      names: ["가디안"],
      team: { name: "", regulationId: "m-d", cupRuleId: "none", members: [LAB_TEAM_MEMBERS[0]] },
      comments: [],
    },
  ];
  const privateBrackets = [
    {
      id: "lab-pb-1",
      name: "목요 번개 친선 8강",
      host: "나래",
      format: "elim",
      status: "active",
      createdAt: "2026-12-06T11:00:00Z",
      participants: ["정두호", "가람", "나래", "이제빈"],
      rounds: [
        [
          { id: "pm1", a: 0, b: 3, winner: 0, sa: 2, sb: 1 },
          { id: "pm2", a: 1, b: 2, winner: null, sa: 0, sb: 0 },
        ],
        [{ id: "pm3", a: 0, b: null, winner: null }],
      ],
    },
  ];
  try {
    localStorage.setItem(FREE_BOARD_KEY, JSON.stringify({ items: freeItems }));
    localStorage.setItem(SHOWCASE_KEY, JSON.stringify({ items: showcaseItems }));
    localStorage.setItem(PRIVATE_BRACKETS_KEY, JSON.stringify({ items: privateBrackets }));
  } catch { /* 저장 실패 무시 */ }
}

function AlertsSpecimen() {
  const [kinds, setKinds] = useState(["notice", "bracket", "match"]);
  const mockPush = {
    mode: "ready",
    on: true,
    busy: false,
    checked: true,
    kinds: { linked: true, kinds },
    press: noop,
    pressKind: (k) => setKinds((prev) => (prev.includes(k.kind) ? prev.filter((x) => x !== k.kind) : [...prev, k.kind])),
    sheet: null,
  };
  const days = [
    {
      day: "오늘",
      items: [
        { body: "YPL 시즌 3 마스터와 루키 개인전 참가 신청이 올라왔습니다.", kind: "공지", unread: true, time: "14:20", url: "?view=news" },
        { body: "정두호 vs 이제빈 경기가 1번 테이블에 배정되었습니다.", kind: "내 경기", unread: true, time: "13:05", url: "?view=bracket" },
      ],
    },
    {
      day: "어제",
      items: [
        { body: "파이컵 라이트 대진표가 시작되었습니다.", kind: "대진표", unread: false, time: "19:40", url: "?view=bracket" },
      ],
    },
  ];
  return (
    <section className="alerts">
      <h1 className="page-title">알림</h1>
      <div className="alerts-set"><PushBoard push={mockPush} /></div>
      <div className="alerts-main">
        <h2 className="t20 alerts-h">받은 알림</h2>
        {days.map(({ day, items }) => (
          <section className="alerts-day" key={day} aria-label={day}>
            <p className="t12 alerts-day-h">{day}</p>
            <div className="stack opens">
              {items.map((item, i) => (
                <a key={i} href={item.url} onClick={(e) => e.preventDefault()} className={"pn row row--2 alerts-row" + (item.unread ? " fresh" : "")}>
                  <span className="row-main">
                    <b className="t15">{item.body}</b>
                    <span className="t12 dim reg">{item.kind}{item.unread && <>, <b className="alerts-new">새 알림</b></>}</span>
                  </span>
                  <span className="row-value t15 alerts-time">{item.time}</span>
                </a>
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}

function BattleSpecimen() {
  const res = useResources();
  const [cupMakeOpen, setCupMakeOpen] = useState(false);
  const [swapPick, setSwapPick] = useState({ give: "gardevoir", take: "garchomp" });
  const [gimmicks, setGimmicks] = useState({ mega: true, zmove: true, dynamax: false, terastallize: true });
  if (!res) return <Loader />;
  const cups = [
    { id: "cup-1", title: "토요 스페셜 등반전", host_name: "정두호", room: "open", players: 12, starts_at: new Date(Date.now() - 3600e3).toISOString(), ends_at: new Date(Date.now() + 7200e3).toISOString(), run_limit: 3 },
    { id: "cup-2", title: "비공개 친선 등반전", host_name: "가람", room: "code", players: 4, starts_at: new Date(Date.now() + 1800e3).toISOString(), ends_at: new Date(Date.now() + 9000e3).toISOString(), run_limit: 1 },
  ];
  const swapRows = [
    { species: "gardevoir", name: "가디안", can: [{ species: "garchomp", name: "한카리아스" }, { species: "incineroar", name: "어흥염" }], held: [{ species: "fluttermane", name: "날개치는머리", why: "같은 역할 제한" }] },
    { species: "greninja", name: "개굴닌자", can: [{ species: "rillaboom", name: "고릴타" }], held: [] },
    { species: "garchomp", name: "한카리아스", can: [], held: [{ species: "incineroar", name: "어흥염", why: "도구 중복" }] },
  ];
  const replayStops = [{ at: 0, turn: 0 }, { at: 1, turn: 1 }, { at: 2, turn: 2 }, { at: 3, turn: 3 }, { at: 4, turn: 4, end: true }];
  return (
    <div className="ad-page">
      <section className="ad-block">
        <SectionHead title="리플레이 바 및 연승 상태" />
        <StreakBand wins={5} lives={2} />
        <TrackBar at={4} playing />
        <RunHearts lives={2} was={3} />
        <ReplayBar stops={replayStops} at={2} playing={false} onJump={noop} onStep={noop} onPlay={noop} sound={false} awake onSound={noop} live onLive={noop} full={false} onFull={noop} />
      </section>
      <section className="ad-block">
        <SectionHead title="도전의 탑 포켓몬 교환" />
        <SwapTable rows={swapRows} chosen={swapPick} onPick={setSwapPick} onInfo={noop} up />
      </section>
      <section className="ad-block">
        <SectionHead title="등반전 목록" />
        <CupList cups={cups} onCup={noop} onMake={() => setCupMakeOpen(true)} onRetry={noop} />
      </section>
      <section className="ad-block">
        <SectionHead title="월드 토너먼트" />
        <TournamentGimmickHud gimmicks={gimmicks} run={{ canGimmick: true }} />
        <WorldTournamentOpen res={res} onOpen={noop} tabs={null} segment={null} />
      </section>
      {cupMakeOpen && <CupMake defaultName="정두호" onClose={() => setCupMakeOpen(false)} onMade={() => setCupMakeOpen(false)} />}
      <div className="modal-actions">
        <Button variant="second" onClick={() => setGimmicks((g) => ({ ...g, dynamax: !g.dynamax }))}>기믹 상태 전환</Button>
        <Button variant="main" onClick={() => setCupMakeOpen(true)}>등반전 열기 시트</Button>
      </div>
    </div>
  );
}

function AdminSpecimen() {
  const [tab, setTab] = useState("work");
  const [modal, setModal] = useState(null);
  return (
    <div className="ad-page">
      <h1 className="page-title">운영</h1>
      <div className="stack ad-counts">
        <Counter label="할 일" value="3" h={84} />
        <Counter label="남은 경기" value="7" h={84} />
      </div>
      <div className="stack">
        <Row title="신청 대기" value={<span className="t15 tnum">18명</span>} />
        <Row title="연결 요청" value={<span className="t15 tnum">2건</span>} />
      </div>
      <TabsLine value={tab} onChange={setTab} label="운영 메뉴" options={[["work", "할 일과 대회"], ["manage", "커뮤니티와 편집"], ["records", "기록과 로그"]]} />
      <div className="ad-cols swap" key={tab}>
        <div className="ad-main">
          {tab === "work" && (
            <section className="ad-block ad-todo" aria-labelledby="lab-ad-todo-h">
              <SectionHead id="lab-ad-todo-h" title="할 일" />
              <div className="stack">
                <Row title="YPL 시즌 3 대진표 만들기" line="신청 18명 마감됨" onClick={noop} />
                <Row title="11월 도전의 탑 정복자" line="도전의 탑 1위 정두호, 14연승" value={<Button variant="second" size="sm" onClick={noop}>칭호 부여</Button>} />
              </div>
            </section>
          )}
          {tab === "manage" && (
            <section className="ad-block" aria-labelledby="lab-ad-edit-h">
              <SectionHead id="lab-ad-edit-h" title="에디터 시트 열기" />
              <div className="stack ad-doors">
                <Row title="공지 작성과 수정 (3탭)" line="AnnEditor 기본 내용, 대회 신청, 링크와 게시" onClick={() => setModal("ann")} />
                <Row title="우승자 편집" line="ChampionEditor 6마리 파티" onClick={() => setModal("champ")} />
                <Row title="칭호 편집" line="TitleItemEditor 문장과 보유자" onClick={() => setModal("title")} />
                <Row title="시즌 순위 편집" line="StandingsEditor 6열 입력 격자" onClick={() => setModal("standings")} />
                <Row title="대회 회차 편집" line="RoundsEditor 입상자 입력" onClick={() => setModal("rounds")} />
                <Row title="관리자 로그인 시트" line="LoginModal 모바일 배치 확인" onClick={() => setModal("login")} />
              </div>
            </section>
          )}
          {tab === "records" && (
            <section className="ad-block" aria-labelledby="lab-ad-log-h">
              <SectionHead id="lab-ad-log-h" title="최근 수정 기록" />
              <div className="stack">
                <Row title="공지 수정" line="2026.12.06 14:10" />
                <Row title="시즌 순위 반영" line="2026.12.05 21:00" />
              </div>
            </section>
          )}
        </div>
        <div className="ad-side">
          <section className="ad-block ad-events-block" aria-labelledby="lab-ad-side-h">
            <SectionHead id="lab-ad-side-h" title="대회 진행" />
            <div className="ad-none pn"><span className="t15">시범 대회가 진행 중입니다.</span></div>
          </section>
        </div>
      </div>
      {modal === "login" && <LoginModal onClose={() => setModal(null)} onSuccess={() => setModal(null)} />}
      {modal === "ann" && <AnnEditor item={LAB_DATA.announcements[0]} earlier={LAB_DATA.announcements} onClose={() => setModal(null)} onSave={() => setModal(null)} onDelete={() => setModal(null)} />}
      {modal === "champ" && <ChampionEditor item={LAB_DATA.champions[4]} onClose={() => setModal(null)} onSave={() => setModal(null)} onDelete={() => setModal(null)} />}
      {modal === "title" && <TitleItemEditor groupKey="champion" item={LAB_DATA.titleGroups[0].items[0]} data={LAB_DATA} onClose={() => setModal(null)} onSave={() => setModal(null)} onDelete={() => setModal(null)} />}
      {modal === "standings" && <StandingsEditor title="YPL 시즌 2" rows={LAB_DATA.seasons[5].rows} onClose={() => setModal(null)} onSave={() => setModal(null)} />}
      {modal === "rounds" && <RoundsEditor title="마스터 리그" rounds={LAB_DATA.tournaments[2].rounds} onClose={() => setModal(null)} onSave={() => setModal(null)} seasons={LAB_DATA.seasons} />}
    </div>
  );
}

function AuditLab({ scenario, onScenario }) {
  const seeded = useMemo(() => {
    if (scenario === "board" || scenario === "bracket") seedCommunityStorage();
    return true;
  }, [scenario]);
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("view", "dev-kit");
    url.searchParams.set("lab", scenario);
    window.history.replaceState(window.history.state, "", url);
  }, [scenario]);
  if (!seeded) return null;
  return (
    <div className="ad-page">
      <Chips value={scenario} onChange={onScenario} options={SCENARIOS} label="실험실 화면 고르기" />
      {scenario === "news" && <NewsPage data={LAB_DATA} admin save={noopAsync} submitForm={noopAsync} refresh={noopAsync} go={noop} flash={flashLog} setModal={noop} />}
      {scenario === "board" && <BoardPage data={LAB_DATA} admin={false} save={noopAsync} flash={flashLog} go={noop} />}
      {scenario === "bracket" && <BracketsPage data={LAB_DATA} admin save={noopAsync} flash={flashLog} refresh={noopAsync} />}
      {scenario === "records" && <RecordsPage data={LAB_DATA} admin={false} setModal={noop} save={noopAsync} go={noop} />}
      {scenario === "alerts" && <AlertsSpecimen />}
      {scenario === "battle" && <BattleSpecimen />}
      {scenario === "admin" && <AdminSpecimen />}
    </div>
  );
}

/* Dev-only YPL League Almanac component catalog & audit lab (?view=dev-kit).
   Excluded from production builds (App.jsx guards it with import.meta.env.DEV). */
export default function DevKitPage() {
  const initialLab = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("lab") : null;
  const [mode, setMode] = useState(initialLab ? "lab" : "catalog");
  const [scenario, setScenario] = useState(initialLab || "news");
  const [tab, setTab] = useState("a");
  const [choice, setChoice] = useState("개인전");
  const [chip, setChip] = useState("전체");
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);

  return (
    <section className="ad-page">
      <TabsLine value={mode} onChange={setMode} options={[["catalog", "카탈로그"], ["lab", "화면 실험실"]]} label="개발 도구 보기" />
      {mode === "lab" ? <AuditLab scenario={scenario} onScenario={setScenario} /> : <>
      <h1 className="page-title">연감 부품</h1>
      <p className="read">개발 서버 전용 카탈로그입니다. 새 화면이나 기능을 만들 때 아래 공용 부품과 토큰을 그대로 가져다 씁니다.</p>

      <section className="ad-block">
        <SectionHead title="숫자와 카운터" />
        <div className="stack ad-counts">
          <Counter label="참가자" value="32" h={84} />
          <Counter label="남은 경기" value="4" h={84} />
          <Counter label="시즌" value="3" h={84} />
          <Counter label="진행 중" value="1" h={84} lamp />
        </div>
      </section>

      <section className="ad-block">
        <SectionHead title="줄과 막대" />
        <div className="stack">
          <Lead date="11.27" title="대표 공지나 강조 항목" line="2px 강조선 아래에 서는 리드 줄입니다." lamp />
          <Row title="기본 항목 줄" line="보조 설명이 한 줄로 붙습니다." value={<span className="t12 dim">값</span>} onClick={() => setOpen(true)} />
          <Row className="inv" title="선택되거나 확정된 항목" line="inv 클래스로 강조합니다." value={<span className="t12">확정</span>} />
          <div className="pn">
            <span className="t12 dim">비율 막대 (62%)</span>
            <Bar value={62} />
          </div>
        </div>
      </section>

      <section className="ad-block">
        <SectionHead title="탭, 칩, 단계" />
        <TabsLine value={tab} onChange={setTab} options={[["a", "첫째 탭"], ["b", "둘째 탭"], ["c", "셋째 탭"]]} label="예시 탭" />
        <Chips value={chip} onChange={setChip} options={[["전체", "전체"], ["마스터", "마스터"], ["루키", "루키"]]} label="예시 필터" />
        <Steps labels={["신청", "대진표", "경기", "기록"]} at={2} />
      </section>

      <section className="ad-block">
        <SectionHead title="입력과 버튼" />
        <Field label="텍스트 입력">
          <input value={text} onChange={e => setText(e.target.value)} placeholder="값을 입력합니다." />
        </Field>
        <Choice name="devkit-choice" options={["개인전", "팀전"]} value={choice} onChange={setChoice} />
        <div className="modal-actions">
          <Button variant="link" onClick={() => setOpen(true)}>링크 액션</Button>
          <Button variant="second" onClick={() => setOpen(true)}>보조 액션</Button>
          <Button variant="main" icon="check" onClick={() => setOpen(true)}>주 액션</Button>
        </div>
      </section>

      <section className="ad-block">
        <SectionHead title="빈 상태와 로딩" />
        <Empty title="표시할 기록이 없습니다." desc="사실이 없을 때만 빈 상태를 둡니다." />
        <Loader />
      </section>

      {open && (
        <Modal title="공용 시트" hint="페이지 안의 대화창은 모두 Modal을 씁니다." onClose={() => setOpen(false)}>
          <Fig value="42" h={84} label="42" />
          <p className="read">확인 액션은 주 액션(main), 닫기는 보조 액션(second)으로 둡니다.</p>
          <div className="modal-actions">
            <Button variant="second" onClick={() => setOpen(false)}>닫기</Button>
            <Button variant="main" icon="check" onClick={() => setOpen(false)}>확인</Button>
          </div>
        </Modal>
      )}
      </>}
    </section>
  );
}
