import React, { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Empty, FoldOut, FormError, Icon, ListSearch, Loader, Modal, Pager, Prose, Segmented, siteAlert, siteConfirm, sitePrompt, transition, ErrorNote } from "../components/index.js";
import { reduced } from "../components/common/motion.js";
import { backWith, popHandlers, pushHistory } from "../components/layout/history.js";
import { saveTeamSheetImage } from "../components/teamSheetImage.js";
import { CUP_RULES, REGULATIONS, TYPE_OPTIONS } from "../data/index.js";
import { formatDate } from "../services/dateFormat.js";
import { freshRead, peekRead } from "../services/readCache.js";
import { REPORT_REASONS, reportCommunityItem } from "../services/communityReports.js";
import { FREE_BOARD_KEY, SHOWCASE_KEY, accountWriting, uploadBoardImage, createCommunityItem, deleteCommunityItem, newCommunityId, rememberSecret, patchCommunityItem, readCommunity, readErrorText, shareLink, verifyCommunityPin } from "../services/communityStore.js";
import { PIN_DENIED, threadComments } from "../services/communityItems.js";
import { DRAFT_STORAGE_KEY, INCOMING_TEAM_KEY, TEAM_STORAGE_KEY, normalizeDraft, normalizeSavedTeam, onSpriteError, spriteUrl, typeName } from "../services/teamBuilderCore.js";
import { handoverReady, takeBoardDraft } from "../services/battleService.js";
import Button from "../components/common/Button.jsx";
import { BackLink, Chips, Choice, Dock, Mon, Row, SectionHead, TabsLine } from "../components/common/Board.jsx";
import { dotDate } from "../services/dateFormat.js";

const dotDay=dotDate;
import TeamSheet, { SampleCase, sheetOf, useTeamDisplay } from "../components/common/TeamSheet.jsx";
import Field from "../components/common/Field.jsx";
import { useItemTitle } from "../components/layout/title.js";
import { viewHref } from "../services/appRouting.js";
import { visitorSignedIn } from "../services/visitorAuth.js";
import { useAccount } from "../components/common/useMe.js";
import { liveRow, sep, t } from "../i18n/t.js";

const PAGE_SIZE = 8;
/* 글 본문의 한도. 서버는 한 글을 32KB로 받으므로(visitor_gates.sql) 한글 8000자와 파티 여섯 마리가 함께 들어간다 */
const BODY_MAX = 8000;
/* 닉네임은 한 번 쓰면 이 브라우저가 기억한다: 글, 댓글, 소개글, 사설 대진표가 같은 이름을 쓴다 */
const NICK_KEY="ypl-board-nick";
// the board kept 트레이너 as the name of a post left without one: that is the site's word, so it is said in the reader's language
const nickOf=x=>x?.nick==="트레이너"?t("트레이너"):x?.nick; // i18n-keep: the stored default name, compared
const savedNick=()=>{ try{return localStorage.getItem(NICK_KEY)||"";}catch{return "";} };
const keepNick=nick=>{ try{ localStorage.setItem(NICK_KEY,nick); }catch{ /* 기억 못 해도 된다 */ } };
const MINE_KEY="ypl-board-mine";
const readMine=()=>{ try{ const raw=JSON.parse(localStorage.getItem(MINE_KEY)||"[]"); return Array.isArray(raw)?raw:[]; }catch{ return []; } };
const isLocalMine=id=>Boolean(id)&&readMine().includes(id);
const rememberMine=id=>{ if(!id)return; try{ const list=[id,...readMine().filter(x=>x!==id)].slice(0,200); localStorage.setItem(MINE_KEY,JSON.stringify(list)); }catch{ /* 기억 못 해도 된다 */ } };
const accountNameOf=account=>account?.status==="approved"?String(account.requested_name||"").trim().slice(0,20):"";
const canManageItem=(item,admin,accountName)=>Boolean(admin||isLocalMine(item?.id)||(item?.byAccount&&accountName&&item?.nick===accountName));
function ManageButtons({ item, admin, accountName, onEdit, onDel, extra=null }){
  const [open,setOpen]=useState(false);
  useEffect(()=>{ setOpen(false); },[item?.id]);
  if(canManageItem(item,admin,accountName)||open) return <><button type="button" className="bd-act t12" onClick={()=>onEdit(item)}>{t("수정")}</button><button type="button" className="bd-act t12" onClick={()=>onDel(item)}>{t("삭제")}</button>{extra}</>;
  return <><button type="button" className="bd-act t12" aria-expanded={false} onClick={()=>setOpen(true)}>{t("관리")}</button>{extra}</>;
}

/* ============================== BOARD (자유게시판) ============================== */
const fmtDT=iso=>formatDate(iso,{time:true});
// a phone's comment head keeps one line (2026-11-23 audit, Q-10): the short form 11.19 오후 3:12, the year (25.) only when it is not this
// one. Both forms are drawn and the width picks one (posts.css), so the date service stays as it is.
const shortDT=iso=>{ const d=dotDate(iso), at=new Date(iso); if(!d||Number.isNaN(at.getTime())) return fmtDT(iso);
  const y=at.getFullYear()!==new Date().getFullYear()?`${String(at.getFullYear()).slice(2)}.`:"";
  const [h,m]=d.clock.split(":").map(Number), hm=`${h%12||12}:${String(m).padStart(2,"0")}`, clock=d.clock?(h<12?t("오전 {0}",[hm]):t("오후 {0}",[hm])):"";
  return `${y}${d.day}${clock?" "+clock:""}`; };
const DT=({iso})=><><span className="dt-long">{fmtDT(iso)}</span><span className="dt-short">{shortDT(iso)}</span></>;

function parseMedia(url){
  if(!url) return null; const u=String(url).trim(); if(!u) return null;
  const yt=u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if(yt) return {type:"youtube",id:yt[1]};
  const full=/^https?:\/\//i.test(u)?u:"https://"+u;
  if(/\.(jpe?g|png|gif|webp|bmp|svg)(\?|#|$)/i.test(u)) return {type:"image",url:full};
  return {type:"link",url:full};
}
function MediaEmbed({ url }){
  const m=parseMedia(url); if(!m) return null;
  if(m.type==="youtube") return <div className="bd-yt"><iframe src={"https://www.youtube.com/embed/"+m.id} title={t("유튜브 영상")} frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/></div>;
  if(m.type==="image") return <a className="bd-img" href={m.url} target="_blank" rel="noopener noreferrer"><img src={m.url} alt={t("첨부 이미지")} loading="lazy" decoding="async"/></a>;
  return <a className="ann-link" href={m.url} target="_blank" rel="noopener noreferrer" style={{marginTop:"var(--s2)"}}><Icon n="ext" size={16}/>{m.url}</a>;
}

/* 계정 이름으로 쓰기(docs/superpowers/specs/2026-11-18-board-account-replies-design.md): 승인된 계정으로 로그인했고 서버가 받을 수
   있을 때(community_accounts.sql 뒤) 고를 수 있고, 처음에는 켜져 있다. 켜면 닉네임과 비밀번호 칸이 빠지고 계정의 이름이 선다 */
function useWriteAs(){
  const account=useAccount();
  const name=account?.status==="approved"?String(account.requested_name||"").trim().slice(0,20):"";
  const can=Boolean(name)&&accountWriting();
  const [on,setOn]=useState(true);
  return {can,name,on:can&&on,setOn};
}
const AsAccount=({ as })=>as.can?<label className="bk-check"><input type="checkbox" checked={as.on} onChange={e=>as.setOn(e.target.checked)}/><span>{t("계정 이름으로 쓰기")} <i>({as.name})</i></span></label>:null;

function BoardCompose({ onClose, onSubmit, initial=null }){
  const [nick,setNick]=useState(savedNick); const [title,setTitle]=useState(initial?.title||""); const [body,setBody]=useState(initial?.body||""); const [pin,setPin]=useState(""); const [link,setLink]=useState(""); const [secret,setSecret]=useState(false);
  // what is missing is said under its own field, both at once, never by a dialog over this sheet (2026-11-10)
  const [tried,setTried]=useState(false);
  const as=useWriteAs();
  const pinShort=!as.on&&pin.length>0&&pin.length<4;
  const secretNoPin=secret&&!as.on&&pin.length===0;
  const [submitting,setSubmitting]=useState(false);
  const [photoOn,setPhotoOn]=useState(false); const [photo,setPhoto]=useState(""); const fileRef=useRef(null);
  useEffect(()=>{ let on=true; handoverReady().then(ok=>on&&setPhotoOn(ok)); return ()=>{ on=false; }; },[]);
  const submit=async()=>{ if(submitting||(!as.on&&!nick.trim())||!title.trim()||pinShort||secretNoPin){ if(!submitting) setTried(true); return; }
    if(!as.on) keepNick(nick.trim().slice(0,20));
    setSubmitting(true);
    try{ await onSubmit({nick:as.on?as.name:nick.trim().slice(0,20),title:title.trim().slice(0,60),body:body.trim(),pin:as.on?"":pin.trim(),link:link.trim(),secret,byAccount:as.on}); }
    finally{ setSubmitting(false); } };
  return (<Modal title={t("새 글 작성")} onClose={onClose}>
    <div className="swap" key="compose">
      <AsAccount as={as}/>
      {!as.on&&<div className="bk-grow2">
        <Field label={t("닉네임")} error={tried&&!nick.trim()&&t("닉네임을 입력해 주세요.")}><input value={nick} onChange={e=>setNick(e.target.value)} placeholder={t("예: 지나가던트레이너")} maxLength={20}/></Field>
        <Field label={t("수정, 삭제 비밀번호 (선택, 숫자 4자리)")} error={tried&&(pinShort?t("비밀번호는 숫자 4자리로 입력해 주세요."):secretNoPin&&t("관리자 전용 글은 비밀번호가 있어야 다시 볼 수 있습니다."))}><input value={pin} onChange={e=>setPin(e.target.value.replace(/[^0-9]/g,"").slice(0,4))} placeholder={t("예: 1234")} inputMode="numeric"/></Field>
      </div>}
      <Field label={t("제목")} error={tried&&!title.trim()&&t("제목을 입력해 주세요.")}><input value={title} onChange={e=>setTitle(e.target.value)} maxLength={60}/></Field>
      <Field label={t("내용")}><textarea value={body} onChange={e=>setBody(e.target.value)} rows={6} maxLength={BODY_MAX}/></Field>
      <div className="field"><label htmlFor="bd-link">{t("이미지 또는 유튜브 링크 (선택)")}</label><input id="bd-link" value={link} onChange={e=>setLink(e.target.value)} placeholder="https://"/>
        {link.trim()&&<div className="bd-preview"><div className="bd-preview-h">{t("미리보기")}</div><MediaEmbed url={link}/></div>}
      </div>
      {/* 사진 올리기 (the owner's draft 10 A): a picture from the phone goes up shrunk and its address fills the link above */}
      {photoOn&&<div className="field"><input ref={fileRef} type="file" accept="image/*" hidden onChange={async e=>{ const file=e.target.files?.[0]; e.target.value=""; if(!file) return;
        setPhoto("busy"); try{ setLink(await uploadBoardImage(file)); setPhoto(""); }catch(error){ setPhoto(error.message); } }}/>
        <Button variant="second" icon="plus" disabled={photo==="busy"} onClick={()=>fileRef.current?.click()}>{photo==="busy"?t("올리는 중"):t("사진 올리기")}</Button>
        {photo&&photo!=="busy"&&<FormError>{photo}</FormError>}</div>}
      <label className="bk-check"><input type="checkbox" checked={secret} onChange={e=>setSecret(e.target.checked)}/><span><Icon n="lock" size={16}/> {t("관리자에게만 보이기")} <i>({t("건의, 비공개")})</i></span></label>
      {secret&&<div className="bk-hint">{as.on?t("이 글은 관리자와 내 계정만 볼 수 있습니다."):t("이 글은 관리자와 이 브라우저만 볼 수 있습니다.")}</div>}
      <div className="modal-actions"><Button variant="second" onClick={onClose}>{t("취소")}</Button><Button variant="main" icon="check" loading={submitting} disabled={submitting} onClick={submit}>{t("등록")}</Button></div>
    </div>
  </Modal>);
}

function ReportSheet({ onClose, onSend }){
  const [reason,setReason]=useState("");
  const [sending,setSending]=useState(false);
  const [err,setErr]=useState("");
  const label=Object.fromEntries(REPORT_REASONS);
  const submit=async()=>{ if(!reason||sending) return; setSending(true); setErr(""); try{ await onSend(reason); }catch(error){ setErr(error?.message||t("신고하지 못했습니다. 잠시 뒤 다시 시도해 주세요.")); }finally{ setSending(false); } };
  return (<Modal title={t("신고")} hint={t("운영진에게만 갑니다. 누가 신고했는지는 남지 않습니다.")} onClose={onClose}>
    <Choice name="bd-report" options={REPORT_REASONS.map(([,word])=>word)} value={label[reason]||""} onChange={word=>{ setReason(REPORT_REASONS.find(([,x])=>x===word)?.[0]||""); if(err) setErr(""); }}/>
    {err&&<FormError>{err}</FormError>}
    <div className="modal-actions"><Button variant="second" onClick={onClose}>{t("취소")}</Button><Button variant="main" icon="check" loading={sending} disabled={!reason||sending} onClick={submit}>{t("신고")}</Button></div>
  </Modal>);
}

/* 본인 확인. 비밀번호는 서버가 대조한다. 확인되면 뒤따르는 쓰기에 쓸 비밀번호를, 멈추면 null 을 돌려준다. 관리자는 묻지 않는다. */
async function authorize(key,record,what,verb,admin){
  const del=verb==="delete";
  const ask=()=>siteConfirm({title:t("{0} 삭제",[what]),body:t("이 {0:object} 삭제할까요? 삭제한 {0:topic} 되돌릴 수 없습니다.",[what]),confirmLabel:t("삭제"),danger:true});
  if(admin){
    if(del&&!(await ask())) return null;
    return "";
  }
  // 계정으로 쓴 것: 비밀번호 대신 로그인한 계정을 서버가 대조한다
  if(record.byAccount){
    if(!visitorSignedIn()){ siteAlert(t("계정으로 쓴 {0}입니다.",[what]),del?t("쓴 계정으로 로그인한 뒤 삭제해 주세요."):t("쓴 계정으로 로그인한 뒤 수정해 주세요.")); return null; }
    try{
      const status=await verifyCommunityPin(key,record.id,"");
      if(status!=="ok"){ siteAlert(PIN_DENIED[status]||t("{0:object} 확인하지 못했습니다.",[what])); return null; }
    }catch(error){ siteAlert(t("{0:object} 확인하지 못했습니다.",[what]),error?.message||t("잠시 뒤 다시 시도해 주세요.")); return null; }
    if(del&&!(await ask())) return null;
    return "";
  }
  if(!record.hasPin){ siteAlert(t("비밀번호가 없는 {0}입니다.",[what]),del?t("관리자에게 삭제 요청을 해 주세요."):t("관리자에게 수정 요청을 해 주세요.")); return null; }
  const pin=await sitePrompt({title:del?t("{0} 삭제",[what]):t("{0} 수정",[what]),body:del?t("본인 {0:object} 삭제하려면 작성할 때 정한 비밀번호를 입력해 주세요.",[what]):t("본인 {0:object} 수정하려면 작성할 때 정한 비밀번호를 입력해 주세요.",[what]),label:t("비밀번호"),placeholder:t("숫자 4자리"),confirmLabel:del?t("삭제"):t("확인"),secret:true,inputMode:"numeric"});
  if(pin===null) return null;
  try{
    const status=await verifyCommunityPin(key,record.id,pin);
    if(status==="ok") return pin;
    siteAlert(PIN_DENIED[status]||t("비밀번호를 확인하지 못했습니다."),status==="wrong_pin"?t("작성할 때 입력한 숫자 4자리를 다시 확인해 주세요."):"");
  }catch(error){ siteAlert(t("비밀번호를 확인하지 못했습니다."),error?.message||t("잠시 뒤 다시 시도해 주세요.")); }
  return null;
}

/* 게시판 한 칸의 읽기와 쓰기. 쓰기가 끝나면 서버의 목록을 다시 읽어, 화면이 저장되지 않은 내용을 보여 주지 않는다. */
function useCommunityList(key,admin,flash){
  const [posts,setPosts]=useState(()=>peekRead(key)||null);
  const [loadError,setLoadError]=useState("");
  const [fresh,setFresh]=useState(false);
  const reload=async()=>{ try{ setPosts(await freshRead(key,()=>readCommunity(key))); setLoadError(""); }catch(error){ setLoadError(readErrorText(error,t("글을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요."))); }finally{ setFresh(true); } };
  // 관리자 전용 글은 로그인한 뒤에야 내려온다.
  useEffect(()=>{ void reload(); },[admin]); // eslint-disable-line react-hooks/exhaustive-deps
  const run=async(write,done)=>{ try{ await write(); await reload(); if(done)flash(done); return true; }catch(error){ siteAlert(t("저장하지 못했습니다."),error?.message||t("잠시 뒤 다시 시도해 주세요.")); return false; } };
  return {posts,loadError,fresh,reload,run};
}

/* 글과 댓글 수정 시트. initial 에 있는 칸만 보여 준다(title, body, link, secret). */
function EditSheet({ heading, initial, onClose, onSave }){
  const [v,setV]=useState(initial); const [busy,setBusy]=useState(false);
  // what is missing is said under its own field, never by a dialog over this sheet (DESIGN.md "Sheets, dialogs, toasts")
  const [tried,setTried]=useState(false);
  const set=k=>e=>setV(s=>({...s,[k]:e.target.type==="checkbox"?e.target.checked:e.target.value}));
  const has=k=>k in initial;
  const noTitle=has("title")&&!String(v.title||"").trim(), noBody=!has("title")&&!String(v.body||"").trim()&&!String(v.link||"").trim();
  const submit=async()=>{
    const next={...v}; for(const k of ["title","body","link"]) if(has(k)) next[k]=String(next[k]||"").trim();
    if(noTitle||noBody){ setTried(true); return; }
    if(has("title")) next.title=next.title.slice(0,60);
    setBusy(true); try{ await onSave(next); }finally{ setBusy(false); }
  };
  return (<Modal title={heading} onClose={onClose}>
    <div className="swap" key="edit">
      {has("title")&&<Field label={t("제목")} error={tried&&noTitle&&t("제목을 입력해 주세요.")}><input value={v.title} onChange={set("title")} maxLength={60}/></Field>}
      {has("body")&&<Field label={t("내용")} error={tried&&noBody&&t("내용이나 링크를 입력해 주세요.")}><textarea value={v.body} onChange={set("body")} rows={has("title")?6:3} maxLength={BODY_MAX}/></Field>}
      {has("link")&&<div className="field"><label htmlFor="bd-edit-link">{t("이미지 또는 유튜브 링크 (선택)")}</label><input id="bd-edit-link" value={v.link} onChange={set("link")} placeholder="https://"/>
        {v.link.trim()&&<div className="bd-preview"><div className="bd-preview-h">{t("미리보기")}</div><MediaEmbed url={v.link}/></div>}</div>}
      {has("secret")&&<label className="bk-check"><input type="checkbox" checked={v.secret} onChange={set("secret")}/><span><Icon n="lock" size={16}/> {t("관리자에게만 보이기")} <i>({t("건의, 비공개")})</i></span></label>}
      <div className="modal-actions"><Button variant="second" onClick={onClose}>{t("취소")}</Button><Button variant="main" icon="check" disabled={busy} onClick={submit} loading={busy}>{t("저장")}</Button></div>
    </div>
  </Modal>);
}
const Edited=({ at })=>at?<span>, {t("수정됨")}</span>:null;

function CommentForm({ onSubmit, label=t("댓글"), second=false }){
  const [nick,setNick]=useState(savedNick); const [body,setBody]=useState(""); const [pin,setPin]=useState(""); const [link,setLink]=useState("");
  // what is missing is said under its own row, both at once, never by a dialog (DESIGN.md "Sheets, dialogs, toasts")
  const [tried,setTried]=useState(false);
  const as=useWriteAs();
  const [linkOpen,setLinkOpen]=useState(false);
  const noNick=!as.on&&!nick.trim(), noBody=!body.trim()&&!link.trim();
  const submit=()=>{ if(noNick||noBody){ setTried(true); return; }
    if(!as.on) keepNick(nick.trim().slice(0,20));
    onSubmit({nick:as.on?as.name:nick.trim().slice(0,20),body:body.trim(),pin:as.on?"":pin.trim(),link:link.trim(),byAccount:as.on}); setTried(false); setBody(""); setPin(""); setLink(""); setLinkOpen(false); };
  /* one grid for the fields and 등록 (2026-11-23, the owner's draft A): on a phone 닉네임 and 비밀번호 over the comment and its key; on a
     free post's desktop all four on one line across the page */
  return (<div className="bd-cform stack">
    <AsAccount as={as}/>
    {/* each field is a cell: its label 12 over what is typed, so a placeholder never stands in for the label (DESIGN.md "Controls") */}
    <div className={"bd-cform-grid"+(as.on?" as":"")}>
      {!as.on&&<label className="cell bd-cform-nick"><span className="cell-label">{t("닉네임")}</span><input value={nick} onChange={e=>setNick(e.target.value)} placeholder={t("예: 지나가던트레이너")} maxLength={20} aria-invalid={tried&&noNick?true:undefined} aria-describedby={tried&&noNick?"bd-cform-nick-error":undefined}/></label>}
      {!as.on&&<label className="cell bd-cform-pin"><span className="cell-label">{t("비밀번호 (선택)")}</span><input value={pin} onChange={e=>setPin(e.target.value.replace(/[^0-9]/g,"").slice(0,4))} placeholder={t("숫자 4자리")} inputMode="numeric"/></label>}
      <label className="cell bd-cform-body"><span className="cell-label">{label}</span><input value={body} onChange={e=>setBody(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.nativeEvent.isComposing){e.preventDefault();submit();}}} aria-invalid={tried&&noBody?true:undefined} aria-describedby={tried&&noBody?"bd-cform-body-error":undefined}/></label>
      <Button variant={second?"second":"main"} icon="check" size="sm" onClick={submit}>{t("등록")}</Button>
    </div>
    {tried&&noNick&&<FormError id="bd-cform-nick-error">{t("닉네임을 입력해 주세요.")}</FormError>}
    {tried&&noBody&&<FormError id="bd-cform-body-error">{t("{0}이나 링크를 입력해 주세요.",[label])}</FormError>}
    <div className="bd-cform-extra">
      <button type="button" className="bd-act t12" aria-expanded={linkOpen||Boolean(link.trim())} onClick={()=>setLinkOpen(o=>!o)}>{t("링크 첨부")}</button>
      <FoldOut open={linkOpen||Boolean(link.trim())}>
        <label className="cell bd-cform-link"><span className="cell-label">{t("이미지 또는 유튜브 링크 (선택)")}</span><input value={link} onChange={e=>setLink(e.target.value)} placeholder="https://"/></label>
        {link.trim()&&<div className="bd-preview"><div className="bd-preview-h">{t("미리보기")}</div><MediaEmbed url={link}/></div>}
      </FoldOut>
    </div>
  </div>);
}

/* 댓글과 답글. 답글은 한 단계만: 답글에 단 답글도 같은 원댓글 아래에 선다. */
/* second: the screen already has its main action (a sample or party post's 팀 빌더에서 열기), so 등록 stands as a second action */
function Comments({ comments=[], onAdd, onEdit, onDel, second=false, admin=false, accountName="" }){
  const [replying,setReplying]=useState(null);
  const one=(c,root)=>(<div className={"pn bd-cmt"+(c.id===root?"":" reply")} key={c.id}>
    <div className="bd-cmt-top"><b className="t15">{nickOf(c)}</b><span className="t12 dim num"><DT iso={c.createdAt}/></span><Edited at={c.editedAt}/>
      <button type="button" className="bd-act t12" aria-expanded={replying===root} onClick={()=>setReplying(replying===root?null:root)}>{t("답글")}</button>
      <ManageButtons item={c} admin={admin} accountName={accountName} onEdit={onEdit} onDel={onDel}/></div>
    <div className="read bd-cmt-body">{c.body}{c.link&&<MediaEmbed url={c.link}/>}</div>
  </div>);
  return (<>
    {threadComments(comments).map(c=>(<React.Fragment key={c.id}>
      {one(c,c.id)}
      {c.replies.map(r=>one(r,c.id))}
      {replying===c.id&&<div className="bd-reply-form"><CommentForm label={t("답글")} second={second} onSubmit={r=>{ setReplying(null); onAdd({...r,replyTo:c.id}); }}/></div>}
    </React.Fragment>))}
    <CommentForm second={second} onSubmit={onAdd}/>
  </>);
}

/* 게시판: 공지와 같은 문법. 목록에서 글을 누르면 본문 화면으로 넘어가고, 누른 제목이 본문 제목 자리로 이어진다(I2).
   연 글은 주소(?post=)와 기록 한 칸에 남는다. 댓글과 삭제는 본문 화면에 모은다. */
function FreeBoard({ admin, flash, tabs }){
  const [q,setQ]=useState(""); const [page,setPage]=useState(1);
  const {posts,loadError,fresh,reload,run}=useCommunityList(FREE_BOARD_KEY,admin,flash);
  const accountName=accountNameOf(useAccount());
  const all=[...(posts||[])].sort((a,b)=>(a.createdAt<b.createdAt?1:-1));
  const kw=q.trim().toLowerCase();
  const list=kw?all.filter(p=>[p.title,p.body,p.nick].some(t=>String(t||"").toLowerCase().includes(kw))):all;
  const pages=Math.max(1,Math.ceil(list.length/PAGE_SIZE));
  const cur=Math.min(page,pages);
  const shown=list.slice((cur-1)*PAGE_SIZE,cur*PAGE_SIZE);
  useEffect(()=>{setPage(1);},[q]);
  const [article,setArticle]=useState(()=>new URLSearchParams(window.location.search).get("post"));
  const listScroll=useRef(0);
  // 끝난 배틀의 게시판에 공유가 넘긴 초안이 있으면 글쓰기를 그 초안으로 연다(battleService.js)
  // (an effect, not the state initializer: StrictMode calls an initializer twice and the second would find it already taken)
  const [compose,setCompose]=useState(false);
  useEffect(()=>{ const draft=takeBoardDraft(); if(draft) setCompose(draft); },[]);
  // 글을 여는 것은 기록 한 칸: 폰의 뒤로 가기가 목록으로 돌아온다
  useEffect(()=>{ const onPop=()=>setArticle(new URLSearchParams(window.location.search).get("post")||null); popHandlers.add(onPop); return ()=>{ popHandlers.delete(onPop); }; },[]);
  const openPost=id=>{ listScroll.current=window.scrollY; const url=new URL(window.location.href); url.searchParams.set("post",id);
    pushHistory({...window.history.state,post:id},url); transition(()=>flushSync(()=>setArticle(id)),{shared:"b-"+id}); };
  const closePost=()=>{ const id=article; if(window.history.state?.post) return backWith("b-"+id);
    const url=new URL(window.location.href); url.searchParams.delete("post"); window.history.replaceState(window.history.state,"",url); transition(()=>flushSync(()=>setArticle(null)),{shared:"b-"+id,dir:"back",scrollY:listScroll.current}); };
  const [editing,setEditing]=useState(null);
  // 신고 (the owner's draft 10 A): a post's own line gets 신고 beside 수정 and 삭제 once handover_features.sql has run
  const [reporting,setReporting]=useState(null);
  const [reportOn,setReportOn]=useState(false);
  useEffect(()=>{ let on=true; if(!admin) handoverReady().then(ok=>on&&setReportOn(ok)); return ()=>{ on=false; }; },[admin]);
  const addPost=async({pin,secret,byAccount,...post})=>{ const id=newCommunityId(); if(await run(async()=>{ await createCommunityItem(FREE_BOARD_KEY,id,post,{pin,secret,byAccount}); rememberMine(id); if(secret&&!byAccount&&pin) rememberSecret(id,pin); },t("글을 등록했습니다."))) setCompose(false); };
  const delPost=async(p)=>{ const pin=await authorize(FREE_BOARD_KEY,p,t("글"),"delete",admin); if(pin===null)return; if(await run(()=>deleteCommunityItem(FREE_BOARD_KEY,p.id,pin),t("삭제했습니다."))) closePost(); };
  const addComment=({pin,byAccount,...c},p)=>{ const cid=newCommunityId(); return run(async()=>{ await createCommunityItem(FREE_BOARD_KEY,cid,c,{parentId:p.id,pin,byAccount}); rememberMine(cid); },t("댓글을 등록했습니다.")); };
  const delComment=async(p,c)=>{ const pin=await authorize(FREE_BOARD_KEY,c,t("댓글"),"delete",admin); if(pin===null)return; await run(()=>deleteCommunityItem(FREE_BOARD_KEY,c.id,pin),t("댓글을 삭제했습니다.")); };
  const editPost=async(p)=>{ const pin=await authorize(FREE_BOARD_KEY,p,t("글"),"edit",admin); if(pin!==null) setEditing({heading:t("글 수정"),id:p.id,pin,initial:{title:p.title||"",body:p.body||"",link:p.link||"",secret:Boolean(p.secret)}}); };
  const editComment=async(p,c)=>{ const pin=await authorize(FREE_BOARD_KEY,c,t("댓글"),"edit",admin); if(pin!==null) setEditing({heading:t("댓글 수정"),id:c.id,pin,initial:{body:c.body||"",link:c.link||""}}); };
  const saveEdit=async({secret,...v})=>{ if(await run(()=>patchCommunityItem(FREE_BOARD_KEY,editing.id,{...v,editedAt:new Date().toISOString()},{secret,pin:editing.pin}),t("수정했습니다."))) setEditing(null); };
  const editSheet=editing&&<EditSheet {...editing} onClose={()=>setEditing(null)} onSave={saveEdit}/>;

  const p=article?all.find(x=>x.id===article):null;
  useItemTitle(p?(p.title||p.body||"").slice(0,40):null);
  if(article&&!p) return (<section className="bd"><BackLink to={t("게시판")} onClick={closePost}/>
    {fresh?<Empty title={t("글을 찾을 수 없습니다.")} desc={t("삭제되었거나 주소가 잘못되었습니다.")}/>:<Loader/>}
  </section>);
  if(p){ const cc=(p.comments||[]).length;
    return (<section className="bd">
      <article className="bd-free">
        {/* the writer, the date and the keys are the title's grey line, as on a sample or party post (2026-11-24, the owner: the 439
            side panel kept the body from the page's width) */}
        <header className="bd-art-head">
          <BackLink to={t("게시판")} onClick={closePost}/>
          <h1 className="t32 bd-title-h" data-vt={"b-"+p.id}>{p.title||p.body||t("(제목 없음)")}</h1>
          <p className="t12 dim reg bd-date-line bd-cmt-top"><span>{[p.secret&&t("관리자 전용"),nickOf(p)].filter(Boolean).join(sep())}{p.createdAt&&<>{sep()}<DT iso={p.createdAt}/></>}<Edited at={p.editedAt}/></span><ManageButtons item={p} admin={admin} accountName={accountName} onEdit={editPost} onDel={delPost} extra={reportOn&&<button type="button" className="bd-act t12" onClick={()=>setReporting(p)}>{t("신고")}</button>}/></p>
        </header>
        {(p.body||p.link)&&<div className="bd-body">
          {p.body&&<Prose text={p.body}/>}
          {p.link&&<MediaEmbed url={p.link}/>}
        </div>}
        <div className="bd-cmts">
          <SectionHead title={cc>0?t("댓글 {0}",[cc]):t("댓글")}/>
          <Comments comments={p.comments} admin={admin} accountName={accountName} onAdd={c=>addComment(c,p)} onEdit={c=>editComment(p,c)} onDel={c=>delComment(p,c)}/>
        </div>
      </article>
      {editSheet}
      {reporting&&<ReportSheet onClose={()=>setReporting(null)} onSend={async reason=>{ await reportCommunityItem(reporting.id,reason); flash(t("신고했습니다. 운영진이 확인합니다.")); setReporting(null); }}/>}
    </section>);
  }

  return (<section className="bd">
    <h1 className="page-title">{t("게시판")}</h1>
    {tabs}
    <div className="bd-tools stack"><ListSearch q={q} setQ={setQ} placeholder={t("제목, 내용, 글쓴이")} count={list.length}/><Button variant="main" icon="plus" onClick={()=>setCompose(true)}>{t("글쓰기")}</Button></div>
    <div className="stack opens bd-list">
      {loadError&&<ErrorNote action={t("다시 불러오기")} onRetry={reload}>{loadError}</ErrorNote>}
      {!loadError&&!posts&&!fresh&&<Loader/>}
      {!loadError&&posts&&list.length===0&&(kw
        ? <Empty title={t("검색 결과가 없습니다.")}/>
        : <Empty title={t("아직 글이 없습니다.")}/>)}
      {shown.map(p=>{ const cc=(p.comments||[]).length; const d=dotDay(p.createdAt);
        return <Row key={p.id} title={<span data-vt={"b-"+p.id}>{p.title||p.body||t("(제목 없음)")}</span>}
          line={<>{nickOf(p)}{d&&<>{sep()}<span className="num">{d.day}</span> {d.weekday}</>}</>}
          /* a post for the operators says so in lit words at the row's end (2026-11-24, the owner: 눈에 잘 띄게) */
          value={p.secret||cc>0?<span className="bd-ends">{p.secret&&<span className="t12 bd-secret">{t("관리자 전용")}</span>}{cc>0&&<span className="t12 dim">{t("댓글 {0}",[cc])}</span>}</span>:undefined} onClick={()=>openPost(p.id)} href={viewHref("board",{post:p.id})}/>;})}
    </div>
    <div className="bd-pager"><Pager page={cur} pages={pages} onGo={setPage}/></div>
    {compose&&<BoardCompose initial={typeof compose==="object"?compose:null} onClose={()=>setCompose(false)} onSubmit={addPost}/>}
  </section>);
}

/* ============================== 샘플과 파티 소개글 ==============================
   팀 빌더에서 만든 팀을 그대로 올리고, 읽는 사람은 같은 팀을 자기 팀 빌더로 가져가거나 이미지로 저장한다.
   글은 site_data 의 별도 행(communityStore)에 두며 공식 기록과 이어지지 않는다. 팀은 직렬화된 멤버만 저장하고,
   자세한 시트는 읽을 때 지금의 배틀 데이터로 다시 만든다(글 하나 약 2 KB, 시트까지 담으면 그 네 배). */
const BOARD_TABS=[liveRow("free",()=>t("자유")),liveRow("sample",()=>t("샘플")),liveRow("party",()=>t("파티"))];
const KIND_LABEL={get sample(){ return t("샘플"); },get party(){ return t("파티"); }};
// 배틀 형식. 형식을 고르기 전에 올라온 글(format 없음)은 모두 싱글이다.
const FORMAT_TABS=[liveRow("single",()=>t("싱글")),liveRow("double",()=>t("더블"))];
const FORMAT_LABEL={get single(){ return t("싱글"); },get double(){ return t("더블"); }};
const formatOf=post=>post?.format==="double"?"double":"single";

export function ruleSummary(team){
  const reg=REGULATIONS[team?.regulationId]; const cup=CUP_RULES[team?.cupRuleId];
  const type=TYPE_OPTIONS.find(t=>t.id===team?.cupRuleSettings?.assignedType);
  return [reg?.name,cup&&cup.kind!=="none"?`${cup.name}${type?" "+typeName(type):""}`:""].filter(Boolean).join(sep());
}
function PartySprites({ members=[], big=false }){
  return <span className={"sc-sprites"+(big?" big":"")} aria-hidden="true">
    {members.map((m,i)=><img key={i} src={spriteUrl(m.pokemonName)} alt="" loading="lazy" decoding="async" onError={onSpriteError()}/>)}
  </span>;
}

function readLocalTeams(){
  const out=[];
  try{
    const draft=normalizeDraft(JSON.parse(localStorage.getItem(DRAFT_STORAGE_KEY)||"null"),REGULATIONS);
    if(draft?.members?.length) out.push({...draft,id:"draft",name:t("작업 중인 팀"),working:true});
  }catch{ /* 없음 */ }
  try{
    const saved=JSON.parse(localStorage.getItem(TEAM_STORAGE_KEY)||"[]");
    if(Array.isArray(saved)) saved.map(normalizeSavedTeam).filter(t=>t?.members?.length).sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt)).forEach(t=>out.push(t));
  }catch{ /* 없음 */ }
  return out;
}

/* 게시판에서 바로 올릴 때: 이 브라우저의 팀 빌더에 있는 팀 중에서 고른다 */
function TeamPicker({ kind, onPick, onClose, go }){
  const teams=readLocalTeams();
  return (<Modal title={t("{0} 올리기",[KIND_LABEL[kind]])} onClose={onClose}>
    <div className="swap" key="pick">
      {teams.length===0
        ? <p className="tb-library-empty">{t("이 브라우저의 팀 빌더에 저장된 팀이 없습니다.")}</p>
        : <ul className="sc-pick">{teams.map(team=>(<li key={team.id}><button type="button" className="sc-pick-row" onClick={()=>onPick(team)}>
            <span className="sc-pick-main"><b>{team.name}</b><small>{ruleSummary(team)}, {t("{0}마리",[team.members.length])}</small></span>
            <PartySprites members={team.members}/>
          </button></li>))}</ul>}
      <div className="modal-actions"><Button variant="second" onClick={onClose}>{t("닫기")}</Button><Button variant="main" onClick={()=>{onClose();go?.("builder");}}>{t("팀 빌더 열기")}</Button></div>
    </div>
  </Modal>);
}

/* 소개글 작성. 팀 빌더와 게시판이 함께 쓴다. team 은 직렬화된 팀(빌더의 저장 팀과 같은 모양). */
export function ShowcaseCompose({ team, kind:initialKind="party", format:initialFormat="single", initialIndex=0, onClose, onPosted }){
  const display=useTeamDisplay();
  const members=team?.members||[];
  const [kind,setKind]=useState(members.length===1?"sample":initialKind);
  const [format,setFormat]=useState(initialFormat);
  const [index,setIndex]=useState(Math.min(initialIndex,Math.max(0,members.length-1)));
  const [nick,setNick]=useState(savedNick);
  const [title,setTitle]=useState(""); const [body,setBody]=useState(""); const [pin,setPin]=useState(""); const [busy,setBusy]=useState(false);
  const sheet=sheetOf(team,display);
  const nameAt=i=>sheet[i]?.name||members[i]?.pokemonName||"";
  const autoTitle=kind==="sample"?t("{0} 샘플",[nameAt(index)]):(team?.name&&!team.working?team.name:t("{0} 파티||a team named after its first Pokémon",[nameAt(0)]));
  const [tried,setTried]=useState(false); const [failed,setFailed]=useState("");
  const as=useWriteAs();
  const pinShort=!as.on&&pin.length>0&&pin.length<4;
  const submit=async()=>{
    if(busy)return;
    if((!as.on&&!nick.trim())||pinShort){ setTried(true); return; }
    if(!members.length){ setFailed(t("올릴 포켓몬이 없습니다.")); return; }
    setBusy(true); setFailed("");
    try{
      const id=newCommunityId();
      const picked=kind==="sample"?[members[index]]:members;
      const names=(kind==="sample"?[sheet[index]]:sheet).map(r=>r?.name).filter(Boolean);
      const post={ id, kind, format, nick:as.on?as.name:nick.trim().slice(0,20), title:(title.trim()||autoTitle).slice(0,60), body:body.trim().slice(0,BODY_MAX),
        createdAt:new Date().toISOString(), names,
        team:{ name:team?.working?"":String(team?.name||"").slice(0,40), regulationId:team?.regulationId, cupRuleId:team?.cupRuleId||"none", cupRuleSettings:team?.cupRuleSettings||{assignedType:""}, members:picked },
        comments:[] };
      await createCommunityItem(SHOWCASE_KEY,id,post,{pin,byAccount:as.on});
      rememberMine(id);
      if(!as.on) keepNick(post.nick);
      onPosted?.(post);
    }catch(error){ setFailed(readErrorText(error,t("글을 올리지 못했습니다. 잠시 뒤 다시 시도해 주세요."))); }
    finally{ setBusy(false); }
  };
  return (<Modal title={t("{0} 소개글 쓰기",[KIND_LABEL[kind]])} hint={ruleSummary(team)} onClose={onClose}>
    <div className="swap" key="compose">
      <div className="field"><span className="field-label">{t("배틀 형식")}</span><Segmented value={format} onChange={setFormat} ariaLabel={t("배틀 형식")} options={FORMAT_TABS}/></div>
      {members.length>1&&<div className="field"><span className="field-label">{t("올릴 내용")}</span><Segmented value={kind} onChange={setKind} ariaLabel={t("소개글 종류")} options={[["party",t("파티 전체 {0}마리",[members.length])],["sample",t("한 마리 샘플")]]}/></div>}
      {kind==="sample"&&members.length>1&&<div className="field"><span className="field-label">{t("샘플로 올릴 포켓몬")}</span>
        <div className="sc-choose" role="radiogroup" aria-label={t("샘플로 올릴 포켓몬")}>{members.map((m,i)=>(
          <button type="button" key={i} role="radio" aria-checked={i===index} className={"sc-choose-mon"+(i===index?" inv":"")} onClick={()=>setIndex(i)}>
            <img src={spriteUrl(m.pokemonName)} alt="" onError={onSpriteError()}/><span>{nameAt(i)}</span>
          </button>))}</div></div>}
      {kind==="party"&&<div className="field"><PartySprites members={members} big/></div>}
      <AsAccount as={as}/>
      {!as.on&&<div className="bk-grow2">
        <Field label={t("닉네임")} error={tried&&!nick.trim()&&t("닉네임을 입력해 주세요.")}><input value={nick} onChange={e=>setNick(e.target.value)} placeholder={t("예: 지나가던트레이너")} maxLength={20}/></Field>
        <Field label={t("수정, 삭제 비밀번호 (선택, 숫자 4자리)")} error={tried&&pinShort&&t("비밀번호는 숫자 4자리로 입력해 주세요.")}><input value={pin} onChange={e=>setPin(e.target.value.replace(/[^0-9]/g,"").slice(0,4))} placeholder={t("예: 1234")} inputMode="numeric"/></Field>
      </div>}
      <Field label={t("제목")}><input value={title} onChange={e=>setTitle(e.target.value)} placeholder={autoTitle} maxLength={60}/></Field>
      <Field label={t("소개")}><textarea value={body} onChange={e=>setBody(e.target.value)} rows={6} maxLength={BODY_MAX}/></Field>
      {failed&&<FormError>{failed}</FormError>}
      <div className="modal-actions"><Button variant="second" onClick={onClose}>{t("취소")}</Button><Button variant="main" icon="check" disabled={busy||!display} onClick={submit} loading={busy}>{t("올리기")}</Button></div>
    </div>
  </Modal>);
}

/* 게시판의 글을 팀 빌더로 넘긴다. 빌더가 내 팀에 새로 저장하고 연다. */
function openInBuilder(post,go){
  try{ sessionStorage.setItem(INCOMING_TEAM_KEY,JSON.stringify({...post.team,name:(post.title||post.team?.name||t("게시판에서 가져온 팀")).slice(0,40)})); }
  catch{ siteAlert(t("팀을 넘기지 못했습니다."),t("이 브라우저에서는 저장할 수 없습니다. 시크릿 창이라면 일반 창에서 다시 열어 주세요.")); return; }
  go("builder");
}

function ShowcaseBoard({ kind, format, setFormat, admin, flash, go, tabs }){
  const label=KIND_LABEL[kind];
  const {posts,loadError,fresh,reload,run}=useCommunityList(SHOWCASE_KEY,admin,flash);
  const accountName=accountNameOf(useAccount());
  const [q,setQ]=useState(""); const [page,setPage]=useState(1);
  useEffect(()=>{setPage(1);},[q]);
  const [picking,setPicking]=useState(false); const [composeTeam,setComposeTeam]=useState(null);
  const [article,setArticle]=useState(()=>new URLSearchParams(window.location.search).get("post"));
  const listScroll=useRef(0);
  const all=(posts||[]).filter(p=>p.kind===kind&&formatOf(p)===format).sort((a,b)=>(a.createdAt<b.createdAt?1:-1));
  const kw=q.trim().toLowerCase();
  const list=kw?all.filter(p=>[p.title,p.body,p.nick,...(p.names||[]),...(p.team?.members||[]).map(m=>m.pokemonName)].some(t=>String(t||"").toLowerCase().includes(kw))):all;
  const pages=Math.max(1,Math.ceil(list.length/PAGE_SIZE)); const cur=Math.min(page,pages);
  const shown=list.slice((cur-1)*PAGE_SIZE,cur*PAGE_SIZE);
  const p=article?(posts||[]).find(x=>x.id===article):null;
  useItemTitle(p?(p.title||nickOf(p)||"").slice(0,40):null);
  const display=useTeamDisplay(Boolean(p));

  // 글을 여는 것은 기록 한 칸: 폰의 뒤로 가기가 목록으로 돌아온다
  useEffect(()=>{ const onPop=()=>setArticle(new URLSearchParams(window.location.search).get("post")||null); popHandlers.add(onPop); return ()=>{ popHandlers.delete(onPop); }; },[]);
  const openPost=id=>{ listScroll.current=window.scrollY; const url=new URL(window.location.href); url.searchParams.set("tab",kind); url.searchParams.set("post",id);
    pushHistory({...window.history.state,post:id},url); transition(()=>flushSync(()=>setArticle(id)),{shared:"s-"+id}); };
  const closePost=()=>{ const id=article; if(window.history.state?.post) backWith("s-"+id);
    else { const url=new URL(window.location.href); url.searchParams.delete("post"); window.history.replaceState(window.history.state,"",url); transition(()=>flushSync(()=>setArticle(null)),{shared:"s-"+id,dir:"back",scrollY:listScroll.current}); } };

  const [editing,setEditing]=useState(null);
  // 신고: the free board's, under the same SQL (report_community_item takes free and showcase posts)
  const [reporting,setReporting]=useState(null);
  const [reportOn,setReportOn]=useState(false);
  useEffect(()=>{ let on=true; if(!admin) handoverReady().then(ok=>on&&setReportOn(ok)); return ()=>{ on=false; }; },[admin]);
  const delPost=async(post)=>{ const pin=await authorize(SHOWCASE_KEY,post,t("글"),"delete",admin); if(pin===null)return; if(await run(()=>deleteCommunityItem(SHOWCASE_KEY,post.id,pin),t("삭제했습니다."))) closePost(); };
  const addComment=async(post,{pin,byAccount,...c})=>{ const cid=newCommunityId(); await run(async()=>{ await createCommunityItem(SHOWCASE_KEY,cid,c,{parentId:post.id,pin,byAccount}); rememberMine(cid); },t("댓글을 등록했습니다.")); };
  const delComment=async(post,c)=>{ const pin=await authorize(SHOWCASE_KEY,c,t("댓글"),"delete",admin); if(pin===null)return; await run(()=>deleteCommunityItem(SHOWCASE_KEY,c.id,pin),t("댓글을 삭제했습니다.")); };
  const editPost=async(post)=>{ const pin=await authorize(SHOWCASE_KEY,post,t("글"),"edit",admin); if(pin!==null) setEditing({heading:t("글 수정"),id:post.id,pin,cap:true,initial:{title:post.title||"",body:post.body||""}}); };
  const editComment=async(post,c)=>{ const pin=await authorize(SHOWCASE_KEY,c,t("댓글"),"edit",admin); if(pin!==null) setEditing({heading:t("댓글 수정"),id:c.id,pin,initial:{body:c.body||"",link:c.link||""}}); };
  const saveEdit=async v=>{ const next=editing.cap?{...v,body:v.body.slice(0,BODY_MAX)}:v; if(await run(()=>patchCommunityItem(SHOWCASE_KEY,editing.id,{...next,editedAt:new Date().toISOString()},{pin:editing.pin}),t("수정했습니다."))) setEditing(null); };
  const [imageBusy,setImageBusy]=useState(false);
  const saveImage=async(post,sheet)=>{ if(imageBusy)return; setImageBusy(true);
    try{ const r=await saveTeamSheetImage(sheet,{title:post.title,meta:[FORMAT_LABEL[formatOf(post)],ruleSummary(post.team),t("{0}마리",[sheet.length])].join(sep()),author:nickOf(post),date:new Date(post.createdAt)}); if(r==="downloaded")flash(t("이미지를 저장했습니다.")); }
    catch(error){ siteAlert(t("이미지를 만들지 못했습니다."),error?.message||t("잠시 뒤 다시 시도해 주세요.")); } finally{ setImageBusy(false); } };
  const share=async(post)=>{ const r=await shareLink({view:"board",tab:post.kind,...(formatOf(post)==="double"&&{format:"double"}),post:post.id},post.title); if(r==="copied")flash(t("주소를 복사했습니다.")); };

  if(article&&!p) return (<section className="bd"><BackLink to={label} onClick={closePost}/>
    {fresh?<Empty title={t("글을 찾을 수 없습니다.")} desc={t("삭제되었거나 주소가 잘못되었습니다.")}/>:<Loader/>}
  </section>);
  if(p){ const sheet=sheetOf(p.team,display); const cc=(p.comments||[]).length; const one=p.kind==="sample";
    const toCase=i=>document.getElementById(`bd-case-${p.id}-${i}`)?.scrollIntoView({behavior:reduced()?"auto":"smooth",block:"start"});
    // 쇼케이스 글은 팀을 보여 주고 가져가게 하는 글이다. 파티: 여섯이 맨 앞에 크게(누르면 그 세팅으로), 바로 아래 가져가는 행동, 글쓴이의 말,
    // 포켓몬별 세팅(한 줄에 셋), 댓글. 샘플: 한 마리의 세팅이 왼쪽에 서 있고, 오른쪽에 행동, 말, 댓글이 흐른다.
    return (<section className="bd">
      <article className={"bd-art "+(one?"one":"many")}>
        <header className="bd-art-head">
          <BackLink to={label} onClick={closePost}/>
          <h1 className="t32 bd-title-h" data-vt={"s-"+p.id}>{p.title}</h1>
          <p className="t12 dim reg bd-date-line bd-cmt-top"><span>{[label,FORMAT_LABEL[formatOf(p)],ruleSummary(p.team),nickOf(p)].filter(Boolean).join(sep())}{p.createdAt&&<>{sep()}<DT iso={p.createdAt}/></>}<Edited at={p.editedAt}/></span><ManageButtons item={p} admin={admin} accountName={accountName} onEdit={editPost} onDel={delPost} extra={reportOn&&<button type="button" className="bd-act t12" onClick={()=>setReporting(p)}>{t("신고")}</button>}/></p>
        </header>
        {!one&&<div className="bd-six">{(p.team?.members||[]).map((m,i)=>{ const name=(sheet[i]?.name)||m.pokemonName;
          return <button type="button" className="pn stand bd-cell" key={i} onClick={()=>toCase(i)} aria-label={t("{0} 세팅 보기",[name])}><Mon src={spriteUrl(m.pokemonName)}/><span className="floor bd-band"><b className="t15">{name}</b></span></button>; })}</div>}
        {(()=>{ const bar=<div className="stack bd-bar">
          <Dock><Button variant="main" onClick={()=>openInBuilder(p,go)}>{t("팀 빌더에서 열기")}</Button></Dock>
          <Button variant="second" disabled={!sheet.length||imageBusy} onClick={()=>saveImage(p,sheet)} loading={imageBusy}>{t("이미지 저장")}</Button>
          <Button variant="second" onClick={()=>share(p)}>{t("링크 공유")}</Button>
        </div>;
          const failed=display==="error"&&<ErrorNote>{t("배틀 데이터를 불러오지 못해 세팅을 표시하지 못했습니다. 팀 빌더에서 열면 확인됩니다.")}</ErrorNote>;
          // a sample: its one Pokémon large at the left, the actions and its whole set at the right (draft A, 2026-11-23)
          if(one) return <>{failed||(!display||!sheet[0]?<><Loader small/>{bar}</>:<SampleCase row={sheet[0]} actions={bar}/>)}
            {p.body&&<div className="bd-body"><p className="t12 dim bd-words-h">{t("글쓴이의 말")}</p><Prose text={p.body}/></div>}</>;
          return <>{bar}
            {p.body&&<div className="bd-body"><Prose text={p.body}/></div>}
            <section className="sc-post-sheet" aria-label={t("포켓몬별 세팅")}>
              <SectionHead id={"bd-sets-"+p.id} title={t("포켓몬별 세팅")}/>
              {failed||(!display?<Loader small/>:<TeamSheet sheet={sheet} idPrefix={`bd-case-${p.id}-`}/>)}
            </section></>;
        })()}
        <section className="bd-cmts" aria-labelledby={"bd-cmts-"+p.id}>
          <SectionHead id={"bd-cmts-"+p.id} title={cc>0?t("댓글 {0}",[cc]):t("댓글")}/>
          <Comments second comments={p.comments} admin={admin} accountName={accountName} onAdd={c=>addComment(p,c)} onEdit={c=>editComment(p,c)} onDel={c=>delComment(p,c)}/>
        </section>
      </article>
      {editing&&<EditSheet {...editing} onClose={()=>setEditing(null)} onSave={saveEdit}/>}
      {reporting&&<ReportSheet onClose={()=>setReporting(null)} onSend={async reason=>{ await reportCommunityItem(reporting.id,reason); flash(t("신고했습니다. 운영진이 확인합니다.")); setReporting(null); }}/>}
    </section>);
  }

  return (<section className="bd">
    <h1 className="page-title">{t("게시판")}</h1>
    {tabs}
    <div className="bd-tools stack"><ListSearch q={q} setQ={setQ} placeholder={t("제목, 포켓몬, 글쓴이")} count={list.length}/><Button variant="main" icon="plus" onClick={()=>setPicking(true)}>{t("{0} 올리기",[label])}</Button></div>
    {loadError&&<ErrorNote action={t("다시 불러오기")} onRetry={reload}>{loadError}</ErrorNote>}
    {!posts?(!loadError&&<Loader/>):<div className="stack opens bd-list">
      {list.length===0&&(kw
        ? <Empty title={t("검색 결과가 없습니다.")}/>
        : <Empty title={t("아직 {0} {1} 글이 없습니다.",[FORMAT_LABEL[format],label])}/>)}
      {shown.map(post=>{ const cc=(post.comments||[]).length; const d=dotDay(post.createdAt);
        const by=[nickOf(post),kind==="party"?REGULATIONS[post.team?.regulationId]?.shortName:post.names?.[0]].filter(Boolean).join(sep());
        // 기록의 파티 줄과 같은 꼴: 제목과 회색 줄, 그리고 그림(파티는 여섯, 샘플은 한 마리를 앞에)
        return <button type="button" className={"pn bd-post"+(kind==="sample"?" one":"")} key={post.id} onClick={()=>openPost(post.id)} aria-label={[post.title,by,d&&`${d.day} ${d.weekday}`,cc>0&&t("댓글 {0}",[cc])].filter(Boolean).join(sep())}>
          <span className="bd-post-top"><b className="t15" data-vt={"s-"+post.id}>{post.title}</b><span className="t12 dim reg">{by}{by&&d&&sep()}{d&&<><span className="num">{d.day}</span> {d.weekday}</>}</span></span>
          <span className="bd-minis" aria-hidden="true">{(post.team?.members||[]).map((m,i)=><span className="stand bd-mini" key={i}><i className="floor"/><Mon src={spriteUrl(m.pokemonName)} small/></span>)}</span>
          {cc>0&&<span className="bd-post-cc"><span className="t12 dim">{t("댓글 {0}",[cc])}</span></span>}
        </button>; })}
    </div>}
    <div className="bd-pager"><Pager page={cur} pages={pages} onGo={setPage}/></div>
    {picking&&<TeamPicker kind={kind} go={go} onClose={()=>setPicking(false)} onPick={team=>{setPicking(false);setComposeTeam(team);}}/>}
    {composeTeam&&<ShowcaseCompose team={composeTeam} kind={kind} format={format} onClose={()=>setComposeTeam(null)} onPosted={post=>{ setComposeTeam(null); flash(t("글을 올렸습니다.")); void reload(); if(post.format!==format) setFormat(post.format); if(post.kind!==kind) go?.("board",{tab:post.kind,format:post.format}); }}/>}
  </section>);
}

export default function BoardPage(props){
  const [tab,setTab]=useState(()=>{ const asked=new URLSearchParams(window.location.search).get("tab"); return BOARD_TABS.some(([k])=>k===asked)?asked:"free"; });
  const [format,setFormat]=useState(()=>formatOf({format:new URLSearchParams(window.location.search).get("format")}));
  const replaceUrl=(key,value)=>{ const url=new URL(window.location.href); if(value)url.searchParams.set(key,value); else url.searchParams.delete(key); url.searchParams.delete("post"); window.history.replaceState(window.history.state,"",url); };
  const changeTab=next=>{ setTab(next); replaceUrl("tab",next==="free"?"":next); };
  const changeFormat=f=>{ setFormat(f); replaceUrl("format",f==="double"?f:""); };
  const tabs=<div className="bd-tabs"><TabsLine value={tab} onChange={changeTab} label={t("게시판 종류")} options={BOARD_TABS}/>
    {tab!=="free"&&<div className="bd-format"><Chips value={format} onChange={changeFormat} label={t("배틀 형식")} options={FORMAT_TABS}/></div>}</div>;
  return tab==="free"?<FreeBoard {...props} tabs={tabs}/>:<ShowcaseBoard key={tab} kind={tab} format={format} setFormat={changeFormat} {...props} tabs={tabs}/>;
}
