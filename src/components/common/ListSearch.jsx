import React from "react";
import Icon from "./Icon.jsx";
import { t } from "../../i18n/t.js";

/* A search: a 52 field panel with the search icon; focus draws the 2px line. The count stands inside it while a word is typed, so the field keeps its width. */
export default function ListSearch({ q, setQ, placeholder, count, compact = false, className = "", inputRef, inputProps = {} }) {
  const input = (
    <>
      {compact ? <span className="search-input-icon"><Icon n="search" size={20} /></span> : <Icon n="search" size={20} />}
      <input
        ref={inputRef}
        value={q}
        onChange={e => setQ(e.target.value)}
        placeholder={placeholder}
        aria-label={inputProps["aria-label"] || t("검색")}
        {...inputProps}
      />
      {q && count != null && <span className="search-count t12 dim">{t("{0}건", [count])}</span>}
      {q && <button type="button" className={compact ? "tb-clear" : "search-clear"} onClick={() => setQ("")} aria-label={t("검색어 지우기")}><Icon n="x" size={compact ? 16 : 20} /></button>}
    </>
  );
  if (compact) return <div className={"tb-search-row" + (className ? " " + className : "")}>{input}</div>;
  return (
    <div className={"search" + (className ? " " + className : "")} data-still>
      <label className="pn search-in">{input}</label>
    </div>
  );
}
