import React from "react";
import { inlineOf, proseOf } from "../../services/prosePresentation.js";

const inline = text => inlineOf(text).map((s, i) => s.href ? <a key={i} href={s.href} target="_blank" rel="noopener noreferrer">{s.text}</a> : s.bold ? <strong key={i}>{s.text}</strong> : s.text);

/* 긴 글 한 벌(DESIGN.md "Reading"): 공지, 게시글, 처리방침이 모두 이 모양으로 읽힌다. 단은 709, 글자는 17/30과 18/32,
   제목은 2px 선을 열고 앞을 크게 비운다. 짧은 묶음(팀 편성)은 칸으로 나란히 선다. */
export default function Prose({ text }) {
  const pieces = proseOf(text);
  if (!pieces.length) return null;
  return (
    <div className="prose">
      {pieces.map((p, i) => p.kind === "h" ? <h2 className="read-h" key={i}>{inline(p.text)}</h2>
        : p.kind === "sub" ? <h3 className="t20" key={i}>{inline(p.text)}</h3>
        : p.kind === "ul" ? <ul key={i}>{p.items.map((it, k) => <li key={k} className={"d" + it.depth}><span className="prose-mk" aria-hidden={it.n ? undefined : "true"}>{it.n ? it.n + "." : ""}</span><span>{inline(it.text)}</span></li>)}</ul>
        : p.kind === "grid" ? <div className="prose-grid" key={i}>{p.items.map((b, k) => <p key={k}>{inline(b)}</p>)}</div>
        : <p key={i} className={p.kind === "note" ? "prose-note" : p.near ? "near" : undefined}>{inline(p.text)}</p>)}
    </div>
  );
}
