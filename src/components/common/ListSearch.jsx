import React from "react";
import Icon from "./Icon.jsx";
import { t } from "../../i18n/t.js";

/* A search: a 52 field panel with the search icon; focus draws the 2px line. The count stands inside it while a word is typed, so the field keeps its width. */
export default function ListSearch({ q, setQ, placeholder, count }) {
  return (
    <div className="search" data-still>
      <label className="pn search-in">
        <Icon n="search" size={20} />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder={placeholder} aria-label={t("검색")} />
        {q && <span className="search-count t12 dim">{t("{0}건", [count])}</span>}
        {q && <button type="button" className="search-clear" onClick={() => setQ("")} aria-label={t("검색어 지우기")}><Icon n="x" size={20} /></button>}
      </label>
    </div>
  );
}
