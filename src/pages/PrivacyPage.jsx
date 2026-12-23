import React, { useMemo } from "react";
import Button from "../components/common/Button.jsx";
import Prose from "../components/common/Prose.jsx";
import { resolveSiteConfig, sayDefault } from "../services/siteConfig.js";
import { t } from "../i18n/t.js";
import { useLang } from "../i18n/useLang.js";

/* 개인정보처리방침 (?view=privacy). 구글 로그인의 동의 화면이 이 주소를 가리킨다(docs/db/player_accounts.sql).
   공지 본문과 같은 모양: 제목, 시행일 한 줄, 조문. 처리하는 항목이 바뀌면 이 글과 시행일을 함께 고친다. */
// 2026-11-22: 배틀, 컴퓨터 배틀, 계정의 팀, 도전의 탑, 알림 종류, 변경 기록, 백업과 본인이 하는 연결 해제와 삭제를 더했다.
// 제11조대로 시행 전에 공지로 알린다(운영진이 공지를 쓴다).
/* the policy as its intro and its articles [name, body] in the reader's language; the Korean is the policy itself and each
   translation follows it article by article */
function buildPolicy(discordUrl, effective) {
  return {
    intro: t(`포켓몬 센터 연세점(이하 “운영진”)은 YPL(Yonsei Pokémon League) 사이트 league.pokeyonsei.com(이하 “사이트”)을 운영하면서 「개인정보 보호법」에 따라 이용자의 개인정보를 보호하고 관련 고충을 원활하게 처리하기 위하여 다음과 같이 개인정보처리방침을 수립하여 공개합니다.`),
    articles: [
    [t("개인정보의 처리 목적"), t(`운영진은 다음의 목적을 위하여 개인정보를 처리하며, 목적이 변경되는 경우에는 사전에 사이트 공지로 알립니다.
1. 대회 운영: 참가 신청 접수, 리그 배정, 대진 편성, 경기 결과 및 기록 관리
2. 참가자 식별: 구글 계정과 트레이너 이름의 연결, 동명이인의 구분
3. 사이트 배틀과 도전의 탑 제공: 대전 진행, 관전과 리플레이, 공식 경기 결과의 대진표 반영, 순위 표시
4. 컴퓨터 상대의 개선: 컴퓨터와의 배틀 기록을 이름 없이 학습에 사용
5. 알림 발송: 알림 수신을 신청한 이용자에 한하며, 이용자가 고른 종류(공지, 대회 일정, 내 경기, 게시판 새 글과 내 글의 댓글, 도전의 탑)만 보냄
6. 기록의 보존과 정정: 대회 기록의 변경 내역 보관과 백업`)],
    [t("처리하는 개인정보의 항목"), t(`1. 참가 신청: 참가자 이름, 신청서 응답 항목, 제출 비밀번호
2. 공식 파티 제출: 제출한 파티 정보, 제출 비밀번호
3. 구글 계정 연결(선택): 구글 계정의 이메일 주소, 이름, 계정 식별자
4. 게시판 이용: 작성자 이름, 게시글 내용, 게시글 비밀번호
5. 알림 수신(선택): 브라우저 알림 구독 정보, 고른 알림 종류, 구글 계정으로 로그인한 경우 계정 식별자
6. 사이트 배틀: 배틀에 쓴 이름, 파티, 대전 중의 선택(리플레이), 공식 경기의 엔트리와 제출본, 구글 계정으로 로그인한 경우 계정 식별자
7. 컴퓨터 배틀(이름 없이): 파티, 대전 중의 선택, 난이도
8. 구글 계정에 저장한 팀(선택)
9. 도전의 탑(선택): 트레이너 이름, 도전의 연승 기록과 그 배틀
10. 운영 기록: 대회 기록을 바꾼 운영진 계정, 시각, 바뀌기 전후의 값`)],
    [t("개인정보의 처리 및 보유 기간"), t(`1. 대회 기록(트레이너 이름, 경기 결과, 순위, 공식 파티): 리그 기록 보존을 위하여 사이트 운영 기간 동안 보유
2. 참가 신청 및 게시판 정보: 삭제 요청 시 또는 사이트 운영 종료 시까지 보유
3. 구글 계정 연결 정보: 연결 해제 또는 삭제 요청 시까지 보유
4. 알림 구독 정보: 알림 수신 해제 시까지 보유. 보낼 알림의 대기열은 7일 뒤 삭제
5. 사이트 배틀: 끝난 배틀은 사이트 운영 기간 동안 보유. 아무도 들어오지 않은 대기 방은 하루, 멈춘 친선 배틀은 이틀 뒤 삭제
6. 도전의 탑의 배틀: 지난달보다 오래되면 삭제. 연승 기록과 각 달 1위 도전의 리플레이는 사이트 운영 기간 동안 보유
7. 컴퓨터 배틀: 최대 2만 판까지 보유
8. 구글 계정에 저장한 팀과 도전의 탑 기록: 계정 삭제 시까지 보유
9. 운영 기록: 사이트 운영 기간 동안 보유
10. 백업: 모든 정보를 매주 암호화하여 90일 동안 보관`)],
    [t("개인정보의 공개"), t(`대회 기록은 리그 기록으로서 사이트에 공개됩니다. 신청서 응답 중 공개로 지정되지 않은 항목과 구글 계정의 이메일 주소는 공개하지 않으며, 본인과 운영진만 열람할 수 있습니다.`)],
    [t("개인정보의 제3자 제공"), t(`운영진은 이용자의 개인정보를 제3자에게 제공하지 않습니다. 다만 법령에 특별한 규정이 있는 경우에는 그에 따릅니다.`)],
    [t("개인정보 처리의 위탁"), t(`운영진은 사이트 운영을 위하여 다음과 같이 개인정보 처리 업무를 위탁하고 있습니다.
1. Supabase Inc.: 데이터 저장 및 관리(서울 리전)
2. GitHub Inc.: 사이트 호스팅(GitHub Pages), 암호화된 백업의 보관
3. Google LLC: 구글 계정 로그인(선택한 이용자에 한함)`)],
    [t("개인정보의 파기"), t(`운영진은 보유 기간이 끝나거나 처리 목적이 달성된 개인정보를 지체 없이 파기합니다. 전자적 파일 형태의 정보는 복구할 수 없는 방법으로 삭제합니다.`)],
    [t("정보주체의 권리와 그 행사 방법"), t(`이용자는 언제든지 자신의 개인정보에 대한 열람, 정정, 삭제, 처리정지를 요구할 수 있습니다. 구글 계정의 기록 연결 해제와 계정 삭제는 기록 화면의 내 기록 찾기에서 직접 할 수 있으며, 계정을 삭제하면 계정에 저장한 팀과 도전의 탑 기록이 함께 삭제됩니다. 그 밖의 요청은 제10조의 연락처로 할 수 있으며, 운영진은 지체 없이 조치합니다. 다만 확정된 대회 기록의 삭제 또는 표시 이름 변경은 리그 기록의 정확성을 고려하여 협의 후 처리합니다.`)],
    [t("개인정보의 안전성 확보 조치"), t(`운영진은 제출 비밀번호와 게시글 비밀번호를 해시값으로 변환하여 저장하고, 공개되지 않는 정보에 대한 접근을 운영진으로 제한합니다.`)],
    [t("개인정보 보호 담당 및 문의처"), t(`개인정보 처리에 관한 문의, 열람 등의 요구, 고충 처리는 아래 문의처로 연락하여 주시기 바랍니다.
담당: 포켓몬 센터 연세점 운영진
문의처: YPL 디스코드 서버 {0}`, [discordUrl])],
    [t("개인정보처리방침의 변경"), t(`이 개인정보처리방침은 {0}부터 적용됩니다. 내용이 변경되는 경우 시행 전에 사이트 공지로 알립니다.`, [effective])],
    ],
  };
}

export default function PrivacyPage({ siteConfig, go }) {
  const cfg = resolveSiteConfig(siteConfig);
  const language = useLang();
  const effective = sayDefault(cfg.privacyEffectiveDate);
  const { text, articles } = useMemo(() => {
    const policy = buildPolicy(cfg.discordUrl, effective);
    const list = policy.articles.map(([name, body], i) => ({ n: String(i + 1), name, body }));
    return { articles: list, text: [policy.intro, ...list.map(a => `# ${t("제{0}조({1})", [a.n, a.name])}\n${a.body}`)].join("\n\n") };
  }, [cfg.discordUrl, effective, language]);
  const body = React.useRef(null);
  const goTo = i => body.current?.querySelectorAll(".read-h")[i]?.scrollIntoView({ block: "start" });
  return (
    <section className="nw pv">
      <h1 className="page-title">{t("개인정보처리방침")}</h1>
      <p className="t12 dim reg nw-req">{t("시행일 {0}", [effective])}</p>
      <dl className="stack pv-sum">
        <div className="pn2"><dt className="t12 dim">{t("수집 항목")}</dt><dd className="t15">{t("신청자 이름과 응답, 제출 파티, 선택한 구글 계정과 알림 정보")}</dd></div>
        <div className="pn2"><dt className="t12 dim">{t("사용 목적")}</dt><dd className="t15">{t("대회 대진과 기록 관리, 배틀과 도전의 탑 제공, 신청 알림 발송")}</dd></div>
        <div className="pn2"><dt className="t12 dim">{t("보관과 삭제")}</dt><dd className="t15">{t("내 기록 찾기에서 연결 해제와 계정 삭제를 바로 처리합니다.")}</dd></div>
      </dl>
      {/* the 439 holds the articles, held in view as the reading scrolls (Typesetting: a page of reading keeps it in the 709) */}
      <nav className="pv-toc" aria-labelledby="pv-toc-h">
        <div className="sh"><h2 className="t20" id="pv-toc-h">{t("조문")}</h2></div>
        <ol className="stack opens pv-toc-list">
          {articles.map((a, i) => <li key={a.n}><button type="button" className="pn pv-toc-row" onClick={() => goTo(i)}>
            <span className="num t12 dim">{t("제{0}조", [a.n])}</span><b className="t15">{a.name}</b></button></li>)}
        </ol>
      </nav>
      <div className="nw-body" ref={body}><Prose text={text} /></div>
      {go && <div className="pv-act"><Button variant="second" onClick={() => go("records", { tab: "trainer", me: "1" })}>{t("내 기록으로 이동")}</Button></div>}
    </section>
  );
}
