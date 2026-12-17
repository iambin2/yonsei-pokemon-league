import React, { useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";
import { useExitAnimation } from "./Modal.jsx";
import Modal from "./Modal.jsx";
import { MenuItems } from "./Menu.jsx";
import { desktop, fadeExit } from "./motion.js";
import { stepFocus, useDismissLayer } from "./useFloatingLayer.js";
import { t } from "../../i18n/t.js";

/* 메뉴는 열릴 때처럼 닫힐 때도 움직인다(떠 있는 층의 공통 규칙): 켜진 자리에서 꺼질 뿐 줄어들지 않는다(Menu의 Popover와 같다). */
function DropdownMenu({ children, ariaLabel }){
  const ref=useRef(null);
  useExitAnimation(ref,{ inPlace:true, exit: fadeExit });
  return <div className="dd-menu plate" role="listbox" aria-label={ariaLabel} ref={ref}>{children}</div>;
}

/* M6: 데스크톱은 칸 아래로 커지며 열리는 매트 메뉴, 폰은 같은 항목이 바텀시트로 올라온다. */
export default function Dropdown({ id, value, onChange, options = [], placeholder, className, disabled = false, locked = false, ariaLabel, width }){
  const [open,setOpen]=useState(false); const [sheet,setSheet]=useState(false); const ref=useRef(null); const btnRef=useRef(null);
  useDismissLayer(open && !sheet, ref, () => setOpen(false), { restoreFocusRef: btnRef });
  useEffect(()=>{ if(disabled) setOpen(false); },[disabled]);
  /* 데스크톱 메뉴는 열리면 고른 항목에 포커스를 두고, 위아래 화살표로 옮기며 엔터(버튼 기본 동작)로 고른다. */
  const opts=()=>[...(ref.current?.querySelectorAll(".dd-opt:not(:disabled)")||[])];
  useEffect(()=>{ if(open&&!sheet){ const list=opts(); (list.find(b=>b.classList.contains("sel"))||list[0])?.focus(); } },[open,sheet]);
  const onKeyDown=(e)=>{
    if(e.key!=="ArrowDown"&&e.key!=="ArrowUp")return;
    e.preventDefault();
    if(!open){ if(!disabled) toggle(); return; }
    stepFocus(ref.current, ".dd-opt:not(:disabled)", e.key==="ArrowDown"?1:-1);
  };
  const sel=options.find(o=>o.value===value);
  const toggle=()=>{ if(!open) setSheet(!desktop()); setOpen(o=>!o); };
  const pick=(v)=>{ onChange(v); setOpen(false); btnRef.current?.focus(); };
  return (<div className={"dd"+(open?" open":"")+(className?" "+className:"")} ref={ref} style={width ? { width } : undefined} onKeyDown={onKeyDown}>
    <button type="button" id={id} ref={btnRef} className={"dd-btn"+(sel?"":" ph")} onClick={toggle} disabled={disabled} aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open}>
      <span>{sel?sel.label:(placeholder||t("선택"))}</span>
      {/* a value fixed by something else (an event's rules) shows the lock, as the editor's locked Mega stone does, not a fold that will not open */}
      <Icon n={locked ? "lock" : "chev"} size={16} className="dd-chev" />
    </button>
    {open&&sheet&&<Modal title={ariaLabel||placeholder||t("선택")} onClose={()=>setOpen(false)}>
      {options.length===0?<p className="dd-none">{t("항목 없음")}</p>
        :<MenuItems role="listbox" items={options.map(o=>({key:o.value,label:o.label,current:o.value===value,disabled:Boolean(o.disabled),onSelect:()=>onChange(o.value)}))} onPick={()=>setOpen(false)}/>}
    </Modal>}
    {open&&!sheet&&<DropdownMenu ariaLabel={ariaLabel}>{options.length===0&&<div className="dd-none">{t("항목 없음")}</div>}
      {options.map(o=>(<button type="button" key={o.value} className={"dd-opt"+(o.value===value?" sel":"")} onClick={()=>pick(o.value)} disabled={Boolean(o.disabled)} role="option" aria-selected={o.value===value}>{o.label}{o.value===value&&<span className="dd-tick"><Icon n="check" size={16}/></span>}</button>))}
    </DropdownMenu>}
  </div>);
}
