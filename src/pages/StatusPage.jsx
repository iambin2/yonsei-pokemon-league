import React, { useEffect, useState } from "react";
import { Bang } from "../components/common/Board.jsx";
import Button from "../components/common/Button.jsx";
import Fig from "../components/common/Fig.jsx";
import { BrandMark, Wordmark } from "../components/layout/SiteHeader.jsx";
import { titled } from "../components/layout/title.js";
import { catalogReady, liveRow, loadCatalog, t } from "../i18n/t.js";
import { lang } from "../i18n/lang.js";

const HOME = import.meta.env.BASE_URL;
const LINKS = [liveRow("news", () => t("공지")), liveRow("bracket", () => t("대진표")), liveRow("records", () => t("기록||Records"))];

/* 앱 바깥에 서는 화면: 없는 주소(404)와 앱 전체의 오류(500). 셸을 믿을 수 없는 순간이라 갈 곳은 보통 링크다.
   주소가 사이트 루트로 돌아와야 하므로 새로 불러오는 것이 맞다. (DESIGN.md "Errors and empty")
   없는 주소는 가는 큰 숫자 404를 세우고, 오류는 ! 칸과 문장 뒤에 새로고침 하나를 둔다. 아래에 지름길 셋. */
// title and desc may be thunks, read once the reader's catalog is in (this screen stands outside App, which loads it otherwise)
export default function StatusPage({ title: sayTitle, desc: sayDesc, onRetry }) {
  const [, setReady] = useState(catalogReady);
  useEffect(() => { if (!catalogReady()) loadCatalog(lang()).then(() => setReady(true), () => setReady(true)); }, []);
  const title = typeof sayTitle === "function" ? sayTitle() : sayTitle, desc = typeof sayDesc === "function" ? sayDesc() : sayDesc;
  useEffect(() => { document.title = titled(title.replace(/[.。]$/, "")); }, [title]);
  return (
    <>
      <header className="topbar">
        <a className="brand" href={HOME} aria-label={t("YPL 홈으로")}>
          <span className="brand-logo"><BrandMark /></span><Wordmark />
        </a>
      </header>
      <main className="page status-page">
        {!onRetry && <div className="status-board"><Fig value="404" h={220} label="404" /></div>}
        <h1 className={(onRetry ? "t32" : "t20") + " status-title"}>{title}</h1>
        {onRetry
          ? <p className="status-label t12"><Bang />{t("오류")}</p>
          : <p className="status-label t12 dim">{t("찾는 페이지")}</p>}
        {desc && <p className="read dim status-desc">{desc}</p>}
        <div className="status-go">
          {onRetry ? <Button variant="main" onClick={onRetry}>{t("새로고침")}</Button> : <Button variant="main" href={HOME}>{t("홈으로")}</Button>}
          <div className="stack status-links">
            <Button variant="second" onClick={() => window.history.back()}>{t("이전 화면으로")}</Button>
            {onRetry && <Button variant="second" href={HOME}>{t("홈")}</Button>}
            {LINKS.map(([view, label]) => <Button variant="second" key={view} href={`${HOME}?view=${view}`}>{label}</Button>)}
          </div>
        </div>
      </main>
    </>
  );
}
