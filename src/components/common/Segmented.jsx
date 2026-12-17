import React from "react";
import { useSlideLine } from "./Board.jsx";

/* A choice (DESIGN.md "Controls"): a few options as 44 entries in a row, the chosen one lit over a 2px line that slides to it as the
   page tabs' does (motion.js slideLine). Page tabs are TabsLine. 넘치면 스크롤 막대 없이 가로로 넘기고 고른 칸을 보이는 곳으로 당긴다. */
export default function Segmented({ value, onChange, options, ariaLabel, className = "" }) {
  const ref = useSlideLine(value, false, { center: true });
  return (
    <div className={"ypl-seg" + (className ? " " + className : "")}>
      <div className="seg-track" role="tablist" aria-label={ariaLabel} ref={ref} data-own-line="">
        {options.map(([key, label, opts]) => (
          <button key={String(key)} type="button" role="tab" aria-selected={key === value} aria-disabled={opts?.disabled || undefined} className={opts?.disabled ? "is-locked" : undefined} onClick={() => onChange(key)}>{label}</button>
        ))}
      </div>
    </div>
  );
}
