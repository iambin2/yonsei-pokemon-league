import React, { useEffect, useRef, useState } from "react";
import Modal from "../common/Modal.jsx";
import { BrandMark, Wordmark } from "./SiteHeader.jsx";
import { follow } from "../common/Board.jsx";
import { viewHref } from "../../services/appRouting.js";
import { resolveSiteConfig } from "../../services/siteConfig.js";
import { t } from "../../i18n/t.js";

/* 디스코드 자신의 로고 모양 그대로, 구글의 G처럼 글자 색 하나로 칠한다(2026-12-23, 운영자: "디스코드 로고를 그냥 심플하게 사용") */
const DISCORD_PATH = "M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z";
const DiscordMark = () => <svg viewBox="0 0 24 24" width={24} height={24} fill="currentColor" aria-hidden="true" focusable="false"><path d={DISCORD_PATH} /></svg>;

/* 바닥글은 바탕 위, 머리카락 선 아래(2026-11-24, 운영자 시안 A: 252로 페이지 끝을 너무 많이 차지했다): 20 브랜드와 저작권, 밑줄 친
   12 글자 둘(개인정보처리방침, 관리자 로그인), 그 줄 끝에 디스코드 로고, 아래에 12의 팬 사이트 안내. 여기 있는 것은 크게 말할 일이
   아니라서 모두 흐린 채로 선다(2026-12-23). 메뉴는 탭 바와 상단 바가 이미 갖고 있어 되풀이하지 않는다. */
export default function SiteFooter({ onNavigate, onAdmin, siteConfig }) {
  const cfg = resolveSiteConfig(siteConfig);
  const year = new Date().getFullYear();
  const span = year > cfg.foundedYear ? `${cfg.foundedYear}–${year}` : `${cfg.foundedYear}`;
  const [colophon, setColophon] = useState(false);
  const tap = useRef({ n: 0, at: 0, timer: null });

  useEffect(() => () => { if (tap.current.timer) clearTimeout(tap.current.timer); }, []);

  const onBrandClick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    const viewParam = new URLSearchParams(window.location.search).get("view");
    if (viewParam && viewParam !== "home") {
      tap.current = { n: 0, at: 0, timer: null };
      onNavigate("home");
      return;
    }
    const now = Date.now();
    if (tap.current.timer) { clearTimeout(tap.current.timer); tap.current.timer = null; }
    const n = now - tap.current.at < 600 ? tap.current.n + 1 : 1;
    tap.current = { n, at: now, timer: null };
    if (n >= 5) {
      tap.current = { n: 0, at: 0, timer: null };
      setColophon(true);
      return;
    }
    onNavigate("home");
  };

  return (
    <footer className="site-foot">
      <div className="site-foot-in">
        <div className="site-foot-mark">
          <a href={viewHref("home")} className="brand" onClick={onBrandClick} aria-label={t("YPL 홈으로")}>
            <BrandMark size={20} /><Wordmark />
          </a>
          <span className="site-foot-line">
            <span className="site-foot-copy">© {span} Yonsei Pokémon League</span>
            <a href={viewHref("privacy")} className="site-foot-admin" onClick={follow(() => onNavigate("privacy"))}>{t("개인정보처리방침")}</a>
            {onAdmin && <button type="button" className="site-foot-admin" onClick={onAdmin}>{t("관리자 로그인")}</button>}
          </span>
        </div>

        <a className="site-foot-dc" href={cfg.discordUrl} target="_blank" rel="noopener noreferrer" aria-label={t("디스코드 참여")}><DiscordMark /></a>

        <p className="site-foot-fine">
          {t("연세대학교 포켓몬스터 동아리 포켓몬 센터 연세점이 운영하는 팬 사이트로, Nintendo, Creatures, GAME FREAK, The Pokémon Company와 관계가 없습니다. Pokémon 및 포켓몬스터는 각 회사의 상표입니다.")}
        </p>
      </div>
      {colophon && (
        <Modal className="colophon-sheet" label={t("홈페이지 설계자")} onClose={() => setColophon(false)}>
          <div className="colophon">
            <div className="colophon-head"><BrandMark size={20} /></div>
            <div className="colophon-body">
              <span className="t12 dim colophon-label">{t("홈페이지 설계자")}</span>
              <b className="t32 colophon-name">이제빈</b>{/* // i18n-keep: the designer's own name */}
            </div>
          </div>
        </Modal>
      )}
    </footer>
  );
}
