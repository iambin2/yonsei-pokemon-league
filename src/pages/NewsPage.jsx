import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Fig from "../components/common/Fig.jsx";
import { BackLink, Chips, Choice, Counter, Dock, Mon, OptionRows, Question, Row, SectionHead, Six, SpecRow, Toast } from "../components/common/Board.jsx";
import { light } from "../components/common/motion.js";
import Button from "../components/common/Button.jsx";
import { isNewNotice, markNoticeSeen } from "../components/common/seenNotices.js";
import { NoticeRow } from "../components/common/NoticeRows.jsx";
import { useEventWinners } from "../components/common/useEventWinners.js";
import { eventGroup, eventTitle, lastGroup } from "../services/eventWinners.js";
import { Dropdown, Empty, ErrorNote, FoldOut, Icon, ListSearch, Loader, Modal, Pager, Prose, siteAlert, siteConfirm, transition } from "../components/index.js";
import { backWith, popHandlers, pushHistory } from "../components/layout/history.js";
import { daysUntil, dotDate, formatDate } from "../services/dateFormat.js";
import { downloadText } from "../services/recordsExport.js";
import { applicationsClosed, eventOver, partyDeadlines } from "../services/announcementTimes.js";
import { calendarFile, calendarFileOf, noticeDays } from "../services/calendarFile.js";
import { shareLink } from "../services/communityStore.js";
import { GoogleMark } from "../components/layout/SiteHeader.jsx";
import { VISITOR_EVENT, accountsReady, myPlayerLink, requestPlayerLink, signInWithGoogle, signOutVisitor, takePendingForm, visitorSignedIn } from "../services/visitorAuth.js";
import { builderRouteSearch, editEventApplication, findApplicantNameRecord, listEventApplications, openEventApplication, playerNameKey, tidyApplicantName, listEventRegistrationSubmissionStatuses, loadPrivateAnswers, resetSubmissionPin, deleteEventRegistration, resolveChampionshipSubmissionEvents } from "../services/index.js";
import { useItemTitle } from "../components/layout/title.js";
import { useSearchPagination } from "../components/common/useSearchPagination.js";
import { useDetailRoute } from "../components/common/useDetailRoute.js";
import { lang } from "../i18n/lang.js";
import { sep, t } from "../i18n/t.js";

/* the sign-up key's words: an operator may write their own, but the admin fills in 참가 신청 by default, and that default is said in the
   reader's language; words the operator wrote stay as written */
const DEFAULT_BUTTON="참가 신청"; // i18n-keep: the default the admin stores, compared as data
const formButton=f=>(!f?.buttonLabel||f.buttonLabel===DEFAULT_BUTTON?t("참가 신청"):f.buttonLabel);

const fmtDT=iso=>formatDate(iso,{time:true});
/* a tight row's time: digits and dots on one line (10.28 수 17:18), so a list of applicants keeps one height */
const rowDT=iso=>{ const d=dotDate(iso); return d?`${d.day} ${d.weekday}${d.clock?" "+d.clock:""}`:fmtDT(iso); };

const PAGE_SIZE=8;
const daysTo = daysUntil;
const BATTLE={singles:()=>t("싱글 배틀"),doubles:()=>t("더블 배틀")};

/* 대회 공지의 판과 표(DESIGN.md "Notices"): 공지의 대회 정보(eventDraft)만 읽는다. */
const sameMinute=(a,b)=>/T/.test(String(a))&&/T/.test(String(b))&&new Date(a).getTime()===new Date(b).getTime();
function eventFacts(a){
  const d=a.form?.eventDraft; if(!d) return null;
  const champions=d.eventType==="champions";
  // each day with its start time (announcementTimes.js); a date written with a time of its own keeps it
  const held=champions?[[t("선발전"),d.qualifierHeldOn??d.heldOn,d.qualifierStartTime],[t("본선"),d.finalHeldOn,d.finalStartTime]]:[["",d.heldOn,d.startTime]];
  const at=(raw,time)=>time&&!/\d{1,2}:\d{2}/.test(String(raw))?`${String(raw).slice(0,10)}T${time}`:raw;
  const starts=held.map(([k,raw,time])=>({k,at:at(raw,time)})).filter(x=>x.at);
  const until=when=>{ const s=starts.find(x=>sameMinute(x.at,when)); return s?(s.k?t("{0} 시작||a deadline: when that day starts",[s.k]):t("대회 시작")):formatDate(when,{time:true}); };
  const next=held.map(([k,raw,time])=>({k,raw:at(raw,time),dday:daysTo(raw)})).filter(x=>x.dday!=null&&x.dday>=0).sort((p,q)=>p.dday-q.dday)[0]||null;
  // the second day leaves out a year the first has just said, and a date never breaks inside itself
  const first=held.find(([,raw])=>raw), sayDay=(raw,time,i)=>formatDate(at(raw,time),{time:true,...(i&&first?{now:new Date(at(first[1],first[2]))}:{})}).replace(/ /g,"\u00a0");
  const rows=[
    // a row is [label, value, kind]: the sign-up sheet and the upcoming list pick rows by kind, never by the label's words
    ...held.filter(([,raw])=>raw).map(([k,raw,time],i)=>[k?t("{0} 일시",[k]):t("일시"),sayDay(raw,time,i),"held"]),
    // what closes as the event starts says so, instead of writing the same day and time again (2026-12-23)
    ...(a.form?.closesAt?[[t("신청 마감||fact label"),t("{0}까지",[until(a.form.closesAt)]),"closes"]]:[]),
    ...(BATTLE[d.battleFormat]?[[t("형식"),BATTLE[d.battleFormat]()]]:[]),
    [t("단위"),d.isTeamEvent?t("팀전"):t("개인전")],
    // 파티 제출은 대회 시작까지다(announcementTimes.js partyDeadlines)
    ...partyDeadlines(d).map((due,i)=>[champions?(i?t("본선 제출"):t("선발전 제출")):t("파티 제출"),due]).filter(([,due])=>due).map(([k,due])=>[k,t("{0}까지",[until(due)])]),
  ];
  return {next,rows,days:held.filter(([,raw])=>raw).map(([,raw],i)=>formatDate(String(raw).slice(0,10),i?{now:new Date(first[1])}:{})),closes:a.form?.closesAt?until(a.form.closesAt):"",atStart:starts.some(x=>sameMinute(x.at,a.form?.closesAt))};
}

/* 공지의 큰 숫자(연감의 가는 숫자): 작은 이름 아래 대회까지의 날, 신청한 사람. 읽는 중이면(null) 숫자 자리는 흐린 줄표다.
   오늘 진행 중이면 이름 앞에 앰버 램프가 켜지고 숫자는 시작 시각이다. */
function Count({ label, value, unit, live=false, h=136 }){
  const lit=value!=null&&value!=="";
  return <div className="nw-count" aria-label={lit?t("{0} {1}{2}||a count read aloud: label, number, unit",[label,value,unit]):label}>
    <span className="t12 dim nw-count-label">{live&&<i className="lamp sig" aria-hidden="true"/>}{label}</span>
    <span className="nw-count-fig"><Fig value={lit?String(value):""} h={h} label={lit?t("{0}{1}||a number and its unit",[value,unit]):""}/><span className="t20">{unit}</span></span>
  </div>;
}
const LEAGUE_WON={master:()=>t("마스터 리그 우승"),rookie:()=>t("루키 리그 우승")};
const wonLabel=w=>LEAGUE_WON[w.division]?.()||t("우승");
/* the last event as the page's opening (the owner's draft B, 2026-12-23): its name at the page name's size, then who won each league
   with the Pokémon that led the party, each on the lit rule and each a door to its bracket */
function LastEvent({ won, go }){
  const [name,rest]=eventTitle(won[0].event);
  return <section className="nw-hero" aria-labelledby="nw-hero-h">
    <p className="t12 dim">{t("지난 대회")}{sep()}{formatDate(won[0].date)}</p>
    <h2 className="big-name" id="nw-hero-h">{name}</h2>
    {rest&&<p className="t20 reg nw-hero-rest">{rest}</p>}
    <div className={"nw-won"+(won.length>1?" two":"")}>{won.map(w=><button type="button" className="nw-winner" key={w.eventId} onClick={()=>go("bracket",{eventId:w.eventId})} aria-label={t("{0} {1}, 대진표 보기",[wonLabel(w),w.name])}>
      <span className="nw-winner-who"><span className="t12 dim">{wonLabel(w)}</span><b className="t32">{w.name}</b></span>
      {w.party[0]&&<span className="stand" aria-hidden="true"><Mon src={w.party[0].img}/></span>}
    </button>)}</div>
  </section>;
}
/* the next event as the page's opening (2026-12-24): on a desktop the page name, the event's name and the way in stand at the left and the
   days left at the right, all ending on one lit rule (.nw-lead, news.css; the four-page draft D); on a phone they follow one another.
   Under the rule when, until when and how; the events after it follow as entries of the same block */
function NextEvent({ upcoming, onOpen, onCalendar }){
  const {a,facts}=upcoming[0], d=a.form?.eventDraft, [name,rest]=eventTitle(d?.name||a.title), {next}=facts, today=next.dday===0;
  const open=a.form?.enabled&&!applicationsClosed(a.form);
  // a champions event says its battle in its own name
  const kind=[rest,d?.eventType==="champions"?"":BATTLE[d?.battleFormat]?.()].filter(Boolean).join(sep());
  const cells=[...facts.rows.filter(row=>row[2]).map(([k,v,row])=>[k,row==="closes"&&!open?t("마감"):v]),...(kind?[[t("형식"),kind]]:[])];
  return <section className="nw-hero" aria-labelledby="nw-hero-h">
    <div className="nw-next">
      <h2 className="big-name" id="nw-hero-h">{name}</h2>
      {today
        ? <Count label={t("오늘 진행 중")} live value={dotDate(next.raw)?.clock||""} unit={t("시작")}/>
        : <Count label={t("{0}까지||a countdown's name: days until the event",[next.k||t("대회")])} value={next.dday} unit={t("일||unit after a count of days",[next.dday])} h={220}/>}
    </div>
    <div className="nw-next-under">
      <dl className="nw-facts">{cells.map(([k,v])=><div key={k}><dt className="t12 dim">{k}</dt><dd className="t15">{v}</dd></div>)}</dl>
      <div className="nw-hero-keys"><Button variant="main" onClick={()=>onOpen(a)}>{open?formButton(a.form):t("공지 보기")}</Button><Button variant="second" onClick={onCalendar}>{t("캘린더에 추가")}</Button></div>
    </div>
    {upcoming.length>1&&<div className="stack nw-later">{upcoming.slice(1).map(({a:x,facts})=>{
      // the days and the closing, short enough that a phone's line holds both: 신청 마감 once it has passed, nothing while it is the start itself
      const closes=x.form?.closesAt, closed=closes&&applicationsClosed(x.form), n=facts.next.dday;
      const line=[...facts.days, closes?(closed?t("신청 마감"):facts.atStart?"":t("신청은 {0}까지",[facts.closes])):""].filter(Boolean).join(sep());
      return <Row key={x.id} title={x.form?.eventDraft?.name||x.title} line={line} onClick={()=>onOpen(x)}
        value={n===0?<b className="t15">{t("오늘")}</b>:<><span className="nw-later-n">{n}</span> <span className="t12 dim">{t("일||unit after a count of days",[n])}</span></>} label={`${x.form?.eventDraft?.name||x.title}, ${line}, ${n===0?t("오늘"):t("{0}일 남음",[n])}`}/>;
    })}</div>}
  </section>;
}
/* 공지: 목록에서 제목을 누르면 본문 화면으로 넘어간다. 신청은 공지 위에 서는 한 장이고, 파티 제출은 팀 빌더로 간다.
   연 공지는 주소(?notice=)와 기록 한 칸에 남는다. */
export default function NewsPage({ data, siteFailed = false, admin, setModal, save, submitForm, refresh, go, flash }) {
  const [fill,setFill]=useState(null); const [editing,setEditing]=useState(false); const [respId,setRespId]=useState(null);
  const [eventResponses,setEventResponses]=useState({});
  const [championshipSubmissionEvents,setChampionshipSubmissionEvents]=useState({});
  const [seen,setSeen]=useState({});
  // ?notice=<id>로 들어오면(공유한 링크) 그 공지를 바로 연다. 닫으면 주소에서도 지운다.
  const [article,openArticle,closeArticle]=useDetailRoute({param:"notice",sharedPrefix:"n-"});
  const refreshEventApplications=useCallback(async announcement=>{
    if(!announcement?.form?.eventId) return false;
    try{
      const rows=await listEventApplications(announcement.form.eventId);
      setEventResponses(previous=>({...previous,[announcement.id]:rows}));
      setSeen(previous=>({...previous,[announcement.id]:new Date()}));
      return true;
    }catch(error){
      console.error(error);
      return false;
    }
  },[]);
  const refreshPublicResponses=async announcement=>{
    if(announcement?.form?.eventId) return refreshEventApplications(announcement);
    if(!refresh) return false;
    await refresh();
    setSeen(previous=>({...previous,[announcement.id]:new Date()}));
    return true;
  };
  useEffect(()=>{
    const targets=(data.announcements||[]).filter(a=>
      a.form?.enabled&&a.form?.eventId&&(
        admin||(a.form.fields||[]).some(f=>f.public)
      )
    );
    if(!targets.length) return;
    let cancelled=false;
    Promise.all(targets.map(async a=>{
      try{ return [a.id,await listEventApplications(a.form.eventId)]; }
      catch(error){ console.error(error); return [a.id,[]]; }
    })).then(rows=>{
      if(cancelled) return;
      setEventResponses(Object.fromEntries(rows));
    });
    return ()=>{cancelled=true;};
  },[admin,data.announcements]);
  useEffect(()=>{
    const targets=(data.announcements||[]).filter(a=>a.form?.eventId&&a.form?.eventDraft?.eventType==="champions");
    if(!targets.length){ setChampionshipSubmissionEvents({}); return; }
    let cancelled=false;
    Promise.all(targets.map(async announcement=>{
      try{return [announcement.id,await resolveChampionshipSubmissionEvents(announcement.form.eventId)];}
      catch(error){ console.error(error); return [announcement.id,{error:error?.message||t("챔피언스 선발전과 본선 정보를 확인하지 못했습니다.")}]; }
    })).then(rows=>{if(!cancelled)setChampionshipSubmissionEvents(Object.fromEntries(rows));});
    return ()=>{cancelled=true;};
  },[data.announcements]);
  useEffect(()=>{ markNoticeSeen(article); },[article]);
  const href=(u)=>/^https?:\/\//.test(u)?u:"https://"+u;
  const all=[...data.announcements].sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||(a.date<b.date?1:-1));
  const {q,setQ,kw,page:cur,pages,setPage,filtered:list,shown}=useSearchPagination(all,(a,kw)=>[a.title,a.body,a.date].some(t=>String(t||"").toLowerCase().includes(kw)),PAGE_SIZE);
  const winners=useEventWinners(data,admin);
  const wonOf=x=>eventGroup(winners,x.form?.eventId);
  const respAnn=respId?data.announcements.find(a=>a.id===respId):null;
  const resetPin=async(row)=>{
    if(!(await siteConfirm({title:"제출 비밀번호 초기화",body:`${row.registrationName}의 제출 비밀번호를 지웁니다. 다음 제출 때 새로 정하며, 제출한 파티는 그대로 남습니다.`,confirmLabel:"초기화"})))return; // i18n-keep: 관리자만 봄
    try{ await resetSubmissionPin(row.id); siteAlert("제출 비밀번호를 초기화했습니다."); } // i18n-keep: 관리자만 봄
    catch(error){ siteAlert("초기화하지 못했습니다.",error?.message||"잠시 뒤 다시 시도해 주세요."); } // i18n-keep: 관리자만 봄
  };
  // a linked application with no party and no bracket place (deleteEventRegistration checks both): asked once, then the list is read again
  const delRegistration=async(row)=>{
    if(!(await siteConfirm({title:"신청 삭제",body:`${row.registrationName||"이 신청"}의 신청을 지울까요? 되돌릴 수 없고, 운영 화면의 최근 변경에 남습니다.`,confirmLabel:"삭제",danger:true})))return; // i18n-keep: 관리자만 봄
    try{ await deleteEventRegistration(row.id); await refreshEventApplications(respAnn); }
    catch(error){ siteAlert("신청을 지우지 못했습니다.",error?.message||"잠시 뒤 다시 시도해 주세요."); } // i18n-keep: 관리자만 봄
  };
  const delResp=(rid)=>{ const announcements=data.announcements.map(a=>a.id!==respId?a:{...a,form:{...(a.form||{}),responses:((a.form||{}).responses||[]).filter(r=>r.id!==rid)}}); save({...data,announcements}); };
  const a=article?data.announcements.find(x=>x.id===article):null;
  useItemTitle(a?.title);
  useEffect(()=>{ setFill(null); },[article]);
  // 주소의 공지가 지금 가진 사본에 없으면 한 번 새로 읽고 나서야 없다고 말한다(읽지 않은 목록을 비었다고 하지 않는다)
  const [sought,setSought]=useState(null);
  useEffect(()=>{ if(!article||a||sought===article) return; if(!refresh){ setSought(article); return; }
    Promise.resolve(refresh()).catch(()=>{}).then(()=>setSought(article)); },[article,Boolean(a)]);
  // back from Google sign-in that started on a form: the same form opens again (after the reset above)
  useEffect(()=>{ const form=takePendingForm(); if(form?.id&&form.id===article){ setEditing(Boolean(form.edit)); setFill(form.id); } },[]);
  const modals=<>
    {respAnn&&<FormResponsesModal ann={respAnn} responsesOverride={respAnn.form?.eventId?(eventResponses[respAnn.id]||[]):null} onClose={()=>setRespId(null)} onDeleteResp={respAnn.form?.eventId?null:delResp} onDeleteRegistration={respAnn.form?.eventId?delRegistration:null} onResetPin={respAnn.form?.eventId?resetPin:null}/>}
  </>;

  // 신청 한 장은 공지에서 들어가고 공지로 나온다: 두 방향 모두 화면 전환으로 켜진다(motion.js transition)
  const openForm=(id,edit)=>transition(()=>flushSync(()=>{ setEditing(edit); setFill(id); }));
  const fillAnn=a&&fill===a.id?a:null;
  if(fillAnn){
    return (<FormPage ann={fillAnn} edit={editing} responsesOverride={fillAnn.form?.eventId?(eventResponses[fillAnn.id]||[]):null} onBack={()=>transition(()=>flushSync(()=>setFill(null)),{dir:"back"})}
      onOpenBuilder={fillAnn.form?.eventId?()=>{if(go)go("builder",{eventId:fillAnn.form.eventId});else window.location.search=builderRouteSearch(fillAnn.form.eventId,window.location.search);}:null}
      onOpen={who=>openEventApplication({eventId:fillAnn.form.eventId,...who}).catch(error=>error?.message||t("신청을 불러오지 못했습니다."))}
      onSubmit={async payload=>{
        const ok=editing
          ? await editEventApplication(payload).then(()=>true,error=>error?.message||t("신청을 수정하지 못했습니다."))
          : await submitForm(fillAnn.id,payload);
        if(ok===true&&fillAnn.form?.eventId) await refreshEventApplications(fillAnn);
        return ok;
      }}/>);
  }

  if(article&&!a) return (<section className="nw"><BackLink to={t("공지")} onClick={closeArticle}/>
    {sought===article?<Empty title={t("공지를 찾을 수 없습니다.")} desc={t("삭제되었거나 주소가 잘못되었습니다.")}/>:<Loader/>}
    {modals}
  </section>);
  if(a){
    const hasForm=a.form&&a.form.enabled; const championshipSubmission=championshipSubmissionEvents[a.id];
    const openBuilder=(eventId)=>{if(go)go("builder",{eventId});else window.location.search=builderRouteSearch(eventId,window.location.search);};
    const facts=eventFacts(a);
    const next=facts?.next;
    const applied=a.form?.eventId&&eventResponses[a.id]?eventResponses[a.id].length:null;
    /* the 신청 counter stands switched off from the first frame where its count is on its way (the same notices the list read asks
       for), so the count lights in its place and nothing under it is pushed (2026-11-10: 86 px, CLS 0.071 on a phone) */
    const counting=applied!=null||Boolean(a.form?.enabled&&a.form?.eventId&&(admin||(a.form.fields||[]).some(f=>f.public)));
    const clock=next?.dday===0?dotDate(next.raw)?.clock:"";
    // 주 행동은 하나다: 신청을 받으면 참가 신청, 아니면 파티 제출. 나머지는 패널 버튼으로 선다.
    const submits=eventOver(a.form)?[]:[
      ...(a.form?.eventId&&a.form?.eventDraft?.eventType!=="champions"?[[t("파티 제출"),a.form.eventId]]:[]),
      ...(championshipSubmission?.isChampionship?[[t("선발전 파티 제출"),championshipSubmission.qualifierEvent.id],[t("본선 파티 제출"),championshipSubmission.finalEvent.id]]:[]),
    ];
    const open=hasForm&&!applicationsClosed(a.form);
    // a played event's notice leads to what came of it, never to a form or a party no one can send any more
    const over=eventOver(a.form), won=over?wonOf(a):[];
    // 신청을 받는 동안은 이미 신청한 사람이 같은 자리에서 답을 고친다. 다시 신청하면 다른 사람으로 들어간다.
    const editable=open&&Boolean(a.form.eventId);
    const main=open?[formButton(a.form),()=>openForm(a.id,false)]:submits[0]?[submits[0][0],()=>openBuilder(submits[0][1])]:won.length?[t("대진표 보기"),()=>go("bracket",{eventId:won[0].eventId})]:over?null:hasForm?[t("신청 마감"),null]:null;
    const seconds=open?submits:submits.slice(1);
    const others=all.filter(x=>x.id!==a.id).slice(0,5);
    /* 링크 공유 and 캘린더에 추가 (2026-11-22): the home-screen app has no address bar to copy, and a player kept the day by hand */
    const shareNotice=async()=>{ const how=await shareLink({view:"news",notice:a.id},a.title); if(how==="copied") (flash||siteAlert)(t("주소를 복사했습니다.")); };
    const days=noticeDays(a).filter(d=>d.day);
    const addToCalendar=()=>{
      const text=calendarFile({id:a.id,title:a.form?.eventDraft?.name||a.title,days,url:`${window.location.origin}/?view=news&notice=${encodeURIComponent(a.id)}`});
      if(!text) return;
      downloadText(`${String(a.form?.eventDraft?.name||a.title||"YPL").replace(/[\\/:*?"<>|]/g,"_")}.ics`,text,"text/calendar;charset=utf-8");
    };
    // 한 단 (2026-11-24, 운영자: 반반 나눈 오른쪽 고정 칸이 답답하다). 데스크톱은 제목, 사실, 행동 한 줄, 본문, 다른 공지 순.
    return (<section className="nw nw-art">
      <header className="nw-art-head">
        <BackLink to={t("공지")} onClick={closeArticle}/>
        <p className="t12 dim reg nw-date">{a.pinned&&`${t("고정")}${sep()}`}{formatDate(a.date)}</p>
        <h1 className="t32 nw-title" data-vt={"n-"+a.id}>{a.title}</h1>
      </header>
      <aside className="nw-aside">
        {won.length>0&&<div className="nw-result">{won.map(w=><button type="button" className="nw-result-one" key={w.eventId} onClick={()=>go("bracket",{eventId:w.eventId})} aria-label={t("{0} {1}, 대진표 보기",[wonLabel(w),w.name])}>
          <span className="t12 dim">{wonLabel(w)}</span><b className="t32">{w.name}</b><Six party={w.party} lit/>
        </button>)}</div>}
        {(next||counting)&&<div className="opens nw-counts">
          {next&&(next.dday===0
            ? <Count label={next.k?t("{0} 오늘 진행 중",[next.k]):t("오늘 진행 중")} live value={clock} unit={t("시작")}/>
            : <Count label={t("{0}까지||a countdown's name: days until the event",[next.k||t("대회")])} value={next.dday} unit={t("일||unit after a count of days",[next.dday])}/>)}
          {/* nobody yet is said in 신청 현황 under the notice, not as a 0 at the size of the days left */}
          {counting&&applied!==0&&<Count label={t("신청||the count of entrants")} value={applied} unit={t("명||unit after a count of entrants",[applied])}/>}
        </div>}
        {facts?.rows.length>0&&<div className={"stack nw-spec"+(next||counting||won.length?" joined":" opens")}>
          {facts.rows.map(([k,v])=><SpecRow key={k} label={k} value={v}/>)}
        </div>}
        {/* two ranks of keys (Composing a screen 28): what an entrant does next as 52 keys, what is used now and then as a row of 44;
            on desktop all of them are one bar under the facts, the main one 1.618 wide */}
        <div className="nw-keys">
        {(editable||seconds.length>0)&&<div className="stack nw-more nw-apply">
          {editable&&<Button variant="second" onClick={()=>openForm(a.id,true)}>{t("신청 수정")}</Button>}
          {seconds.map(([label,id])=><Button variant="second" key={label} onClick={()=>openBuilder(id)}>{label}</Button>)}
        </div>}
        <div className="stack nw-more nw-utils">
          {days.length>0&&next&&<Button variant="second" size="sm" onClick={addToCalendar}>{t("캘린더에 추가")}</Button>}
          <Button variant="second" size="sm" onClick={shareNotice}>{t("링크 공유")}</Button>
          {a.link&&<Button variant="second" size="sm" href={href(a.link)} target="_blank" rel="noopener noreferrer"><Icon n="ext" size={16}/>{a.linkLabel||t("링크 바로가기")}</Button>}
          {a.link2&&<Button variant="second" size="sm" href={href(a.link2)} target="_blank" rel="noopener noreferrer"><Icon n="ext" size={16}/>{a.link2Label||t("링크 바로가기")}</Button>}
        </div>
        {main&&<div className="nw-main-act"><Dock><Button variant="main" onClick={main[1]||undefined} disabled={!main[1]}>{main[0]}</Button></Dock></div>}
        </div>
        {admin&&<div className="stack nw-admin">
          {(hasForm||a.form?.eventId)&&<Button variant="second" onClick={()=>setRespId(a.id)}>응답 보기 {a.form.eventId?(eventResponses[a.id]||[]).length:(a.form.responses||[]).length}</Button>} {/* // i18n-keep: 관리자만 봄 */}
          <Button variant="second" onClick={()=>setModal({type:"ann",item:a})}>수정</Button> {/* // i18n-keep: 관리자만 봄 */}
        </div>}
        {others.length>0&&<section className="nw-others" aria-labelledby="nw-others">
          <SectionHead id="nw-others" title={t("다른 공지")}/>
          <div className="stack opens">{others.map(x=><NoticeRow key={x.id} a={x} won={wonOf(x)} onOpen={()=>openArticle(x.id)}/>)}</div>
        </section>}
      </aside>
      <div className="nw-main">
        {a.body&&<div className="nw-body"><Prose text={a.body}/></div>}
        {hasForm&&(a.form.fields||[]).some(f=>f.public)&&<div className="nw-resp"><PublicResponses
          ann={a}
          responsesOverride={a.form?.eventId?(eventResponses[a.id]||[]):null}
          onRefresh={()=>refreshPublicResponses(a)}
          updatedAt={seen[a.id]||null}
        /></div>}
      </div>
      {modals}
    </section>);
  }

  /* every notice whose event day is still ahead, the nearest first (NextEvent); 캘린더에 추가 takes them all as one .ics. Read from the
     notices alone, so it needs nothing new stored */
  const upcoming=data.announcements.map(x=>({a:x,facts:eventFacts(x)})).filter(x=>x.facts?.next).sort((p,q)=>p.facts.next.dday-q.facts.next.dday);
  const allToCalendar=()=>{
    const ics=calendarFileOf(upcoming.map(({a:x})=>({id:x.id,title:x.form?.eventDraft?.name||x.title,days:noticeDays(x).filter(d=>d.day),url:`${window.location.origin}/?view=news&notice=${encodeURIComponent(x.id)}`})));
    if(!ics) return;
    downloadText(`${t("YPL 대회 일정")}.ics`,ics,"text/calendar;charset=utf-8");
  };

  const last=upcoming.length?[]:lastGroup(winners);
  return (<section className="nw">
    <div className="nw-lead">
    <header className="nw-head">
      <h1 className="page-title">{t("공지")}</h1>
      <span className="nw-tools">
        {admin&&<Button variant="link" onClick={()=>setModal({type:"ann"})}>공지 작성</Button>} {/* // i18n-keep: 관리자만 봄 */}
      </span>
    </header>
    {upcoming.length>0?<NextEvent upcoming={upcoming} onOpen={x=>openArticle(x.id)} onCalendar={allToCalendar}/>
      :last.length>0?<LastEvent won={last} go={go}/>:!winners&&<div className="nw-hero wait" aria-hidden="true"/>}
    </div>
    {/* the search heads the list, and what is over it stays while it is typed in, so typing never moves it (2026-11-23 audit, Q-08) */}
    <div className="nw-search"><ListSearch q={q} setQ={setQ} placeholder={t("공지 제목과 내용 검색")} count={list.length}/></div>
    {list.length===0?(kw
      ? <>
        <Empty className="search-none" title={t("맞는 공지가 없습니다.")}/>
        {all.length>0&&<section className="nw-recent"><SectionHead title={t("최근 공지")}/><div className="stack opens nw-list">{all.slice(0,3).map(a=><NoticeRow key={a.id} a={a} won={wonOf(a)} onOpen={()=>openArticle(a.id)}/>)}</div></section>}
      </>
      /* the notices could not be read (the seed stands in for the site's copy): a failed read, not an empty list (T-110) */
      : siteFailed ? <ErrorNote action={t("다시 불러오기")} onRetry={refresh}>{t("공지를 불러오지 못했습니다.")}</ErrorNote>
      : <Empty title={t("등록된 공지가 없습니다.")}/>)
    : <div className="stack opens nw-list">{shown.map(a=><NoticeRow key={a.id} a={a} won={wonOf(a)} onOpen={()=>openArticle(a.id)}/>)}</div>}
    <div className="nw-pager"><Pager page={cur} pages={pages} onGo={setPage}/></div>
    {modals}
  </section>);
}

/* ===== 공개 응답 목록 (예: 실시간 밴 리스트) ===== */
function PublicResponses({ ann, compact, onRefresh, updatedAt, responsesOverride=null }){
  const form=ann.form||{};
  const fields=(form.fields||[]).filter(f=>f.public);
  const [open,setOpen]=useState(false); // 기본은 접힘 — 응답이 쌓여도 화면이 길어지지 않도록
  const [refreshing,setRefreshing]=useState(false);
  const [refreshErr,setRefreshErr]=useState(false);
  if(!fields.length) return null;
  const resp=[...(responsesOverride??form.responses??[])].sort((a,b)=>(a.createdAt<b.createdAt?-1:1));
  const val=(r,f)=>{ const v=(r.answers||{})[f.id]; return Array.isArray(v)?v.join(", "):String(v||""); };
  const doRefresh=async e=>{
    e.stopPropagation();
    if(refreshing||!onRefresh) return;
    setRefreshing(true); setRefreshErr(false);
    try{ const ok=await onRefresh(); if(ok===false) setRefreshErr(true); }
    catch{ setRefreshErr(true); }
    finally{ setRefreshing(false); }
  };
  return (<div className={"pr-wrap fold"+(open?" open":"")+(compact?" compact":"")}>
    <button type="button" className="fold-head pr-fold-head" onClick={e=>{e.stopPropagation();setOpen(v=>!v);}}>
      <span className="pr-title">{form.publicTitle||t("현재까지 신청 현황")}</span>
      {/* on the notice the count already stands as the page's figure over it */}
      {(compact||resp.length===0)&&<span className="pr-n">{t("{0}명",[resp.length])}</span>}
      <span className="fold-chev" aria-hidden="true"><Icon n="chev" size={16}/></span>
    </button>
    {open&&<FoldOut className="pr-body swap">
      {resp.length===0
        ? <div className="pr-empty">{t("아직 신청자가 없습니다.")}</div>
        : <div className="pr-list">
            {resp.map((r,i)=>(<div className="pr-row" key={r.id}>
              <span className="pr-name">{i+1}</span>
              <div className="pr-vals">
                {fields.map(f=>{ const v=val(r,f); if(!v) return null;
                  return (<div className="pr-val" key={f.id}>
                    {fields.length>1&&<span className="pr-flabel">{f.label||t("응답")}</span>}
                    <span className="pr-vtext">{v}</span>
                  </div>); })}
              </div>
            </div>))}
          </div>}
      <div className="pr-foot">
        {onRefresh&&<button type="button" className="pr-refresh" disabled={refreshing} onClick={doRefresh} aria-label={t("공개 응답 새로고침")}><Icon n="refresh" size={16}/></button>}
        {refreshErr?<span className="t12">{t("새로고침하지 못했습니다.")}</span>:refreshing?<span>{t("불러오는 중")}</span>:updatedAt&&<span>{t("마지막 확인 {0}",[updatedAt.toLocaleTimeString(lang(),{hour:"2-digit",minute:"2-digit",second:"2-digit"})])}</span>}
      </div>
    </FoldOut>}
  </div>);
}


/* ===== 참가 신청: 공지 위에 서는 한 장. 신청은 화면 아래에 붙은 한 버튼이고, 빠진 답은 그 칸 아래에서 알린다. ===== */
/* 신청 수정(edit)은 같은 한 장이다: 먼저 자기 신청을 불러오고(held), 그 답이 채워진 질문을 고쳐 보낸다. 본인 확인은 구글 계정이면
   그 로그인으로 끝나 바로 불러오고, 이름으로 한 신청이면 이름과 제출 비밀번호다.
   이름은 선수와 리그를 정하므로 고치지 않는다. */
function FormPage({ ann, responsesOverride=null, onBack, onOpenBuilder=null, onSubmit, onOpen, edit=false }){
  const form=ann.form||{}; const fields=form.fields||[];
  /* 쓰던 답은 이 탭에 공지마다 남는다: 폰의 뒤로 가기나 새로고침 뒤에 신청을 다시 열면 그대로 있고, 접수되면 지운다.
     신청 수정은 서버의 답을 불러와 고치므로 남기지 않는다(제출 비밀번호도 남기지 않는다). */
  const draftKey=`ypl-form-draft:${ann.id}`;
  const [draft]=useState(()=>{ if(edit) return null; try{ const d=JSON.parse(sessionStorage.getItem(draftKey)); return d&&typeof d==="object"?d:null; }catch{ return null; } });
  const [ans,setAns]=useState(()=>draft?.ans&&typeof draft.ans==="object"?draft.ans:{}); const [registrationName,setRegistrationName]=useState(()=>typeof draft?.name==="string"?draft.name:""); const [done,setDone]=useState(false);
  useEffect(()=>{ if(edit||done) return; try{ sessionStorage.setItem(draftKey,JSON.stringify({ans,name:registrationName})); }catch{ /* 남기지 못해도 신청은 된다 */ } },[ans,registrationName,done]); const [busy,setBusy]=useState(false);
  const [errors,setErrors]=useState({}); const [failed,setFailed]=useState("");
  const [pin,setPin]=useState(""); const [held,setHeld]=useState(null);
  /* 구글 계정 (docs/db/player_accounts.sql): 희망자만 쓴다. 계정에 승인된 트레이너 이름(owned)이 있으면 이름 칸 없이 그 이름으로
     신청하고, 없으면 이름으로 신청하면서 그 이름을 계정의 이름으로 정한다(기록이 있는 이름은 운영진이 본인인지 확인한 뒤 이어진다).
     신청 수정도 같은 계정으로 본인임을 보인다: 계정과 이어진 신청은 서버가 그 계정의 로그인만 받는다. */
  const accountForm=Boolean(form.eventId);
  const [acct,setAcct]=useState({ready:false,signedIn:false,row:null});
  useEffect(()=>{
    if(!accountForm) return undefined;
    let on=true;
    accountsReady().then(async ok=>{
      if(!on||!ok) return;
      const signed=visitorSignedIn(); let row=null;
      if(signed){ try{ row=await myPlayerLink(); }catch(error){ if(on) setAcct({ready:true,signedIn:!error.signedOut,row:null}); return; } }
      if(!on) return;
      setAcct({ready:true,signedIn:signed,row});
      if(row?.status==="pending") setRegistrationName(n=>n||row.requested_name);
    });
    return ()=>{ on=false; };
  },[accountForm]);
  // signing out from the top bar turns the form back to a named application
  useEffect(()=>{ const sync=()=>{ if(!visitorSignedIn()) setAcct(a=>({...a,signedIn:false,row:null})); }; window.addEventListener(VISITOR_EVENT,sync); return ()=>window.removeEventListener(VISITOR_EVENT,sync); },[]);
  const owned=acct.row?.status==="approved"?acct.row:null;
  // 로그인한 계정을 읽는 동안: 이름과 비밀번호 칸을 세웠다가 거두지 않는다
  const checking=accountForm&&!acct.ready&&visitorSignedIn();
  const signOut=()=>{ signOutVisitor(); setAcct({ready:true,signedIn:false,row:null}); };
  // 신청 수정은 공지 아래쪽에서 열린다: 한 장과 그 단계마다 맨 위에서 시작한다
  useLayoutEffect(()=>{ window.scrollTo(0,0); },[held,done]);
  const title=edit?t("신청 수정"):formButton(form);
  const find=async()=>{
    const next={};
    if(!owned&&!registrationName.trim()) next.name=t("참가자 이름을 입력해 주세요.");
    if(!owned&&!/^\d{4}$/.test(pin)) next.pin=t("제출 비밀번호를 숫자 4자리로 입력해 주세요.");
    setErrors(next); setFailed("");
    const first=Object.keys(next)[0];
    if(first){ document.getElementById(`ff-${first}`)?.focus(); return; }
    setBusy(true);
    const found=await onOpen(owned?{registrationName:owned.requested_name,playerId:owned.player_id}:{registrationName:registrationName.trim(),pin}); setBusy(false);
    if(typeof found==="string"){ setFailed(found); return; }
    setAns(found.answers||{}); setHeld(found);
  };
  // 계정이 본인 확인이므로 더 물을 것이 없다: 신청 수정을 열거나 로그인하고 돌아오면 바로 불러온다
  useEffect(()=>{ if(edit&&owned&&!held) find(); },[owned?.requested_name]);
  // 같은 이름의 기록: 이름 칸을 떠나면 읽고, 기록이 있으면 그 기록을 보이고 본인인지 묻는다. 동명이인은 다음 글자의 이름(이제빈 B)으로
  // 신청해 남의 기록에 합쳐지지 않는다. 읽지 못하면 묻지 않고 예전처럼 신청한다(DB가 이름 하나에 선수 한 명을 지킨다).
  const [record,setRecord]=useState(null); const [who,setWho]=useState(""); const [alias,setAlias]=useState("");
  const lookups=useRef(new Map()), latest=useRef(""), recordRef=useRef(null);
  // 같음은 선수 이름의 규칙대로: 띄어쓰기만 바꿔 다시 쳐도 같은 확인이고, 블록이 꺼졌다 켜지지 않는다.
  const lookup=typed=>{ const key=playerNameKey(typed); if(!lookups.current.has(key)) lookups.current.set(key,findApplicantNameRecord(typed).catch(()=>null)); return lookups.current.get(key); };
  const checkName=()=>{ const key=playerNameKey(registrationName); latest.current=key; if(form.eventId&&!edit&&key) lookup(registrationName).then(r=>{ if(latest.current===key) setRecord(r&&{key,...r}); }); };
  const current=form.eventId&&record&&record.key===playerNameKey(registrationName)?record:null;
  const shown=current?.player?current:null;
  // 같은 이름은 없고 비슷한 이름의 기록이 있으면(문장부호, 한 글자, 덧붙인 말) 그 이름인지 묻는다. 누르면 그 이름으로 바꾸고 같은 이름의 확인으로 간다.
  const similar=current&&!current.player?current.similar||[]:[];
  const useName=n=>{ setRegistrationName(n); setWho(""); setErrors(x=>({...x,name:"",who:""})); const key=playerNameKey(n); latest.current=key; lookup(n).then(r=>{ if(latest.current===key) setRecord(r&&{key,...r}); }); };
  useLayoutEffect(()=>{ if(shown) light(recordRef.current); },[shown?.key]);
  const set=(id,v)=>{ setAns(a=>({...a,[id]:v})); setErrors(e=>({...e,[id]:""})); };
  const person=form.eventId&&!edit;
  const submit=async()=>{
    const next={}; const typed=tidyApplicantName(registrationName);
    if(form.eventId&&!edit&&!owned&&!typed) next.name=t("참가자 이름을 입력해 주세요.");
    setBusy(true); setFailed("");
    // 이름 칸에서 바로 신청하기를 누르면 확인이 아직 읽는 중이다. 같은 읽기를 기다린다.
    const looked=form.eventId&&!edit&&!owned&&typed?await lookup(typed):null;
    const found=looked?.player?looked:null;
    if(found){ latest.current=playerNameKey(typed); setRecord({key:latest.current,...found}); if(!who) next.who=t("본인인지 선택해 주세요."); }
    if(person&&!owned&&!/^\d{4}$/.test(pin)) next.pin=t("제출 비밀번호를 숫자 4자리로 입력해 주세요.");
    for(const f of fields){ if(f.required){ const v=ans[f.id]; const empty=Array.isArray(v)?v.length===0:!String(v||"").trim(); if(empty) next[f.id]=t("‘{0}’ 항목에 답해 주세요.",[f.label||t("질문")]); } }
    // 막 읽은 기록의 본인 확인이 그려진 뒤에 그 칸으로 간다
    flushSync(()=>setErrors(next));
    const first=Object.keys(next)[0];
    // 신청하기가 다시 켜진 다음 프레임에 옮긴다. 꺼진 버튼이 포커스를 body로 떨어뜨린 뒤여야 남는다.
    // 본인 확인의 입력은 화면에 보이지 않는 칸이라, 그 질문을 화면 가운데로 가져온 뒤 포커스만 옮긴다.
    if(first){ setBusy(false); requestAnimationFrame(()=>{ if(first!=="who"){ document.getElementById(first==="name"?"ff-name":`ff-${first}`)?.focus(); return; }
      const input=document.querySelector('input[name="ff-who"]'); input?.closest(".q")?.scrollIntoView({block:"center"}); input?.focus({preventScroll:true}); }); return; }
    let name=owned?owned.requested_name:found&&who==="other"?found.alias:typed;
    // 로그인했고 계정의 이름이 아직 없으면 이 이름을 계정의 이름으로 정한다. 바로 승인되면(기록이 없는 이름) 계정으로 신청한다.
    let viaAccount=Boolean(owned);
    if(accountForm&&acct.signedIn&&!owned){
      try{ const row=await requestPlayerLink(name); setAcct(a=>({...a,row})); viaAccount=row?.status==="approved"; if(viaAccount) name=row.requested_name; }
      catch(error){ setBusy(false); setFailed(error?.message||t("구글 계정의 이름을 정하지 못했습니다.")); if(error?.signedOut) setAcct(a=>({...a,signedIn:false,row:null})); return; }
    }
    // 수정은 질문마다 답을 보낸다: 비운 답도 빈 값으로 가야 예전 답이 남지 않는다
    const ok=await onSubmit(edit
      ? {registrationId:held.id,registrationName:held.registrationName,pin,answers:{...ans,...Object.fromEntries(fields.filter(f=>ans[f.id]==null).map(f=>[f.id,f.type==="multi"?[]:""]))}}
      : {registrationName:name,answers:ans,account:viaAccount,pin}); setBusy(false);
    if(typeof ok==="string"){ setFailed(ok); return; }
    if(ok===false){ setFailed(t("신청 저장을 확인하지 못했습니다.")); return; }
    if(!edit) try{ sessionStorage.removeItem(draftKey); }catch{ /* 없음 */ }
    setAlias(edit||name===typed?"":name); setDone(true);
  };
  const required=form.eventId||fields.some(f=>f.required);
  /* 한 장의 틀(DESIGN.md "Notices", 2026-11-06): 공지와 같은 두 단. 머리(돌아가기, 제목 32, 회색 줄 하나), 옆 단에 대회의 사실(일시, 신청 마감,
     리그)과 주 행동과 신청 현황, 본 단에 섹션(20)마다 칸. 폰은 머리, 사실, 섹션, 현황 순서이고 주 행동은 아래에 붙는다.
     컴포넌트가 아니라 함수로 부른다: 그릴 때마다 새 컴포넌트가 되면 입력 칸이 다시 만들어져 포커스를 잃는다. */
  const facts=(eventFacts(ann)?.rows||[]).filter(row=>row[2]==="held"||row[2]==="closes");
  const both=form.eventDraft?.division==="both";
  const sheet=({line,act,toast,children})=>(<section className="nw nw-form" data-enter>
    <header className="nw-form-head">
      <BackLink to={ann.title} onClick={onBack}/>
      <h1 className="t32 nw-form-title">{title}</h1>
      {line&&<p className="t12 dim reg nw-form-line">{line}</p>}
    </header>
    <aside className="nw-form-aside">
      {(facts.length>0||both)&&<div className="nw-form-facts">
        <div className="stack opens">
          {facts.map(([k,v])=><SpecRow key={k} label={k} value={v}/>)}
          {both&&<SpecRow label={t("리그")} value={t("루키와 마스터 함께 접수")}/>}
        </div>
        {both&&<p className="t12 dim reg" data-rise>{t("개인 마스터 참가 또는 개인 루키나 라이트 우승 이력이 있으면 마스터로 배정됩니다.")}</p>}
      </div>}
      {!done&&fields.some(f=>f.public)&&<div className="nw-form-resp"><PublicResponses ann={ann} compact responsesOverride={responsesOverride}/></div>}
      <div className="nw-form-act"><Dock toast={toast}>{act}</Dock></div>
    </aside>
    <div className="nw-form-main">{children}</div>
  </section>);
  if(done) return sheet({
    act:<>{onOpenBuilder&&<Button variant="second" onClick={onOpenBuilder}>{t("파티 제출")}</Button>}<Button variant="main" onClick={onBack}>{t("공지 보기")}</Button></>,
    children:<div className="opens nw-done"><Icon n="check" size={20}/><div><b className="t15">{edit?t("신청을 수정했습니다."):t("신청을 접수했습니다.")}</b>{alias&&<p className="t12 reg">{t("{0} 이름으로 접수했습니다.",[alias])}</p>}</div></div>,
  });
  // 참가자는 대회 신청에서만 따로 선다(계정, 이름, 같은 이름의 기록). 운영진의 질문은 신청 내용 한 섹션이다.
  /* 구글 계정 칸: 로그인 전, 계정의 이름으로 신청, 로그인했지만 이름이 아직 계정의 것이 아닌 때. 줄 하나에 설명 한 줄. */
  const accountRow=accountForm&&acct.ready&&<Question id="ff-account" label={t("구글 계정")} group>
    <div className="stack">{!acct.signedIn
      ? <Row title={edit?t("구글 계정으로 불러오기"):t("구글 계정으로 신청")}
          value={<Button variant="second" size="sm" onClick={()=>signInWithGoogle("",undefined,{id:ann.id,edit})}><GoogleMark/>{t("구글 로그인")}</Button>}/>
      : <Row title={owned?owned.requested_name:acct.row?.email||t("구글 계정으로 로그인했습니다.")} line={owned?owned.email||undefined:acct.row?.status==="pending"?t("본인 확인 중"):undefined}
          value={<Button variant="link" onClick={signOut}>{t("로그아웃")}</Button>}/>}</div>
    {!edit&&acct.signedIn&&<p className="t12 dim reg">{owned?null
      :acct.row?.status==="pending"?t("운영진의 본인 확인이 끝나면 구글 계정으로 신청됩니다. 이번 신청은 이름으로 접수됩니다.")
      :t("신청하면 입력한 이름이 이 계정의 트레이너 이름으로 등록됩니다. 기존 기록이 있는 이름은 운영진의 본인 확인 후 연결됩니다.")}</p>}
  </Question>;
  const pinField=hint=><Question id="ff-pin" label={t("제출 비밀번호")} required error={errors.pin}>
    <input id="ff-pin" className="in" aria-required="true" aria-invalid={errors.pin?true:undefined} aria-describedby={errors.pin?"ff-pin-error":undefined} type="password" inputMode="numeric" autoComplete="off" placeholder={t("숫자 4자리")} value={pin} onChange={e=>{setPin(e.target.value.replace(/[^0-9]/g,"").slice(0,4));setErrors(x=>({...x,pin:""}));}}/>
    {!errors.pin&&<p className="t12 dim reg">{hint}</p>}
  </Question>;
  if(edit&&!held) return sheet({
    toast:failed&&<Toast error action={t("다시 시도")} onAction={find}>{failed}</Toast>,
    act:<Button variant="main" onClick={find} loading={busy||checking}>{t("신청 불러오기")}</Button>,
    children:<section className="nw-form-sec" aria-labelledby="ff-who-h">
      <SectionHead id="ff-who-h" title={t("본인 확인")}/>
      {accountRow}
      {!owned&&!checking&&<><Question id="ff-name" label={t("참가자 이름||one entrant")} required error={errors.name}>
        <input id="ff-name" className="in" aria-required="true" aria-invalid={errors.name?true:undefined} aria-describedby={errors.name?"ff-name-error":undefined} type="text" value={registrationName} onChange={e=>{setRegistrationName(e.target.value);setErrors(x=>({...x,name:""}));}} placeholder={t("예: 지나가던트레이너")} autoComplete="name"/>
      </Question>
      {pinField(t("신청하거나 파티를 제출할 때 정한 숫자 4자리입니다."))}</>}
    </section>,
  });
  return sheet({
    line:[held?t("{0}님의 신청입니다. 이름을 바꾸려면 운영진에게 문의해 주세요.",[held.registrationName]):""].filter(Boolean).join(" "),
    toast:failed&&<Toast error action={t("다시 시도")} onAction={submit}>{failed}</Toast>,
    act:<><Button variant="main" icon="check" onClick={submit} loading={busy||checking}>{edit?t("수정||save an edited entry"):t("신청||send an entry")}</Button>
</>,
    children:<>
    {person&&<section className="nw-form-sec" aria-labelledby="ff-who-h">
      <SectionHead id="ff-who-h" title={t("참가자||one entrant")}/>
      {accountRow}
      {!owned&&!checking&&<Question id="ff-name" label={t("참가자 이름||one entrant")} required error={errors.name}>
        <input id="ff-name" className="in" aria-required="true" aria-invalid={errors.name?true:undefined} aria-describedby={errors.name?"ff-name-error":undefined} type="text" value={registrationName} onChange={e=>{ if(playerNameKey(e.target.value)!==playerNameKey(registrationName)) setWho(""); setRegistrationName(e.target.value);setErrors(x=>({...x,name:"",who:""}));}} onBlur={checkName} autoComplete="name"/>
      </Question>}
      {similar.length>0&&<Question id="ff-similar" label={t("비슷한 이름의 기록")} group>
        <div className="stack">
          {similar.map(n=><Row key={n} title={n} onClick={()=>useName(n)}/>)}
        </div>
        <p className="t12 dim reg">{t("기존 기록과 이어지려면 같은 이름으로 신청해 주세요.")}</p>
      </Question>}
      {/* 같은 이름의 기록은 기록 화면의 최근 대회 줄 그대로, 최근 세 번. 그 아래 본인 확인이 두 줄의 선택지로 선다. */}
      {shown&&<div ref={recordRef}>
        <Question id="ff-record" label={t("같은 이름의 기록")} group>
          <div className="stack">
            {shown.events.slice(0,3).map((e,i)=><Row key={i} title={e.name} line={formatDate(e.date)||undefined}
              value={<span className={"rc-place t12"+(e.placement==="champion"?" inv":" dim")}>{e.label}</span>}/>)}
          </div>
          {shown.events.length>3&&<p className="t12 dim reg" data-rise>{t("모두 {0}회 참가했습니다.",[shown.events.length])}</p>}
        </Question>
        <Question id="ff-who" label={t("본인 확인")} required group error={errors.who}>
          <OptionRows name="ff-who" value={who} onChange={v=>{setWho(v);setErrors(x=>({...x,who:""}));}} options={[
            {value:"self",title:t("본인"),line:t("{0} 기록에 이어서 신청합니다.",[shown.player.display_name])},
            ...(shown.alias?[{value:"other",title:t("동명이인"),line:t("{0} 이름으로 새로 신청합니다.",[shown.alias])}]:[]),
          ]}/>
        </Question>
      </div>}
      {!owned&&!checking&&pinField(t("신청 수정과 파티 제출에 쓰는 숫자 4자리입니다."))}
    </section>}
    {(fields.length>0||!form.eventId)&&<section className="nw-form-sec" aria-labelledby="ff-ans-h">
      <SectionHead id="ff-ans-h" title={t("신청 내용")}/>
      {fields.length===0&&<Empty title={t("등록된 질문이 없습니다.")}/>}
      {fields.map((f,i)=>{ const label=f.label||t("질문 {0}",[i+1]), id=`ff-${f.id}`, error=errors[f.id];
        const text={id,className:"in","aria-required":f.required||undefined,"aria-invalid":error?true:undefined,"aria-describedby":error?`${id}-error`:undefined,value:ans[f.id]||"",onChange:e=>set(f.id,e.target.value)};
        return (<Question key={f.id} id={id} label={label} required={f.required} error={error} group={f.type==="single"||f.type==="multi"}>
          {f.type==="short"&&<input type="text" {...text}/>}
          {f.type==="long"&&<textarea {...text}/>}
          {(f.type==="single"||f.type==="multi")&&<Choice name={f.id} options={f.options||[]} value={ans[f.id]} onChange={v=>set(f.id,v)} multiple={f.type==="multi"}/>}
          {f.type==="dropdown"&&<Dropdown id={id} value={ans[f.id]||""} onChange={v=>set(f.id,v)} options={(f.options||[]).map(o=>({value:o,label:o}))} placeholder={t("선택해 주세요.")}/>}
        </Question>);
      })}
    </section>}
    </>,
  });
}
function FormResponsesModal({ ann, onClose, onDeleteResp, onDeleteRegistration, responsesOverride, onResetPin }){
  const form=ann.form||{}; const fields=form.fields||[]; const normalized=Array.isArray(responsesOverride); const base=normalized?responsesOverride:(form.responses||[]);
  // 공개 표시가 없는 질문의 답은 운영진만 읽는 표에서 따로 온다(docs/db/private_answers.sql)
  const [hidden,setHidden]=useState(()=>new Map());
  const ids=base.map(r=>r.id).join(",");
  useEffect(()=>{ let on=true; loadPrivateAnswers(ids.split(",")).then(m=>{ if(on) setHidden(m); }); return ()=>{ on=false; }; },[ids]);
  const resp=base.map(r=>hidden.has(r.id)?{...r,answers:{...r.answers,...hidden.get(r.id)}}:r).sort((a,b)=>(a.createdAt<b.createdAt?-1:1));
  const unified=normalized&&form.eventDraft?.division==="both";
  const divisionLabel=r=>r.division==="master"?"마스터":r.division==="rookie"?"루키":"확인 필요"; // i18n-keep: 관리자만 봄
  const cell=(v)=>Array.isArray(v)?v.join(", "):(v==null?"":String(v));
  const csv=()=>{
    const esc=(s)=>{ s=String(s==null?"":s); return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s; };
    const header=["번호","제출 시각",...(normalized?["참가자 이름"]:[]),...(unified?["리그"]:[]),...fields.map(f=>f.label||"질문")]; // i18n-keep: 관리자만 봄
    const rows=resp.map((r,i)=>[i+1,fmtDT(r.createdAt),...(normalized?[r.registrationName||""]:[]),...(unified?[divisionLabel(r)]:[]),...fields.map(f=>cell(r.answers&&r.answers[f.id]))]);
    const text="\ufeff"+[header,...rows].map(row=>row.map(esc).join(",")).join("\r\n");
    const blob=new Blob([text],{type:"text/csv;charset=utf-8;"}); const url=URL.createObjectURL(blob);
    const a=document.createElement("a"); a.href=url; a.download=`${String(ann.title||"응답").replace(/[\\/:*?"<>|]/g,"_")}_응답.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),1500); // i18n-keep: 관리자만 봄
  };
  /* 신청자: the counts lit (신청, 파티 제출, 미제출), a name search and CSV in one row, chips for who has submitted, each entry a row
     with its answers in a grey line and the lit lamp beside 제출. The submission state is read only, for an event-linked notice. */
  const [q,setQ]=useState(""), [filter,setFilter]=useState("all"), [subs,setSubs]=useState(null);
  useEffect(()=>{
    if(!normalized||!form.eventId) return undefined;
    let on=true;
    listEventRegistrationSubmissionStatuses(form.eventId).then(rows=>{ if(on) setSubs(new Map(rows.map(x=>[x.registrationId,x]))); }).catch(error=>console.warn("submission statuses read failed",error));
    return ()=>{ on=false; };
  },[normalized,form.eventId]);
  const sent=r=>Boolean(subs?.get(r.id)?.hasSubmission);
  const nameOf=r=>r.registrationName||(fields[0]?cell(r.answers&&r.answers[fields[0].id]):"");
  const sentCount=subs?resp.filter(sent).length:0;
  const shown=resp.filter(r=>(!q.trim()||nameOf(r).includes(q.trim()))&&(filter==="all"||(filter==="sent")===sent(r)));
  return (<Modal title="신청자" hint={ann.title} onClose={onClose}> {/* // i18n-keep: 관리자만 봄 */}
    <div className="stack fr-counters"><Counter label="신청" value={resp.length}/> {/* // i18n-keep: 관리자만 봄 */}
      {subs&&<Counter label="파티 제출" value={sentCount}/>}</div> {/* // i18n-keep: 관리자만 봄 */}
    {subs&&<SpecRow label="미제출" value={resp.length-sentCount}/>} {/* // i18n-keep: 관리자만 봄 */}
    {unified&&<p className="t12 reg dim">마스터 {resp.filter(row=>row.division==="master").length}명, 루키 {resp.filter(row=>row.division==="rookie").length}명</p>} {/* // i18n-keep: 관리자만 봄 */}
    {resp.length>0&&<div className="stack fr-bar">
      <ListSearch q={q} setQ={setQ} placeholder="이름 검색" inputProps={{ "aria-label": "이름 검색" }} /> {/* // i18n-keep: 관리자만 봄 */}
      <button type="button" className="pn fr-csv" onClick={csv}><Icon n="download" size={16}/>CSV</button>
    </div>}
    {resp.length>0&&subs&&<div className="fr-chips"><Chips value={filter} onChange={setFilter} label="제출 여부" options={[["all",`전체 ${resp.length}`],["sent",`파티 제출 ${sentCount}`],["unsent",`미제출 ${resp.length-sentCount}`]]}/></div>} {/* // i18n-keep: 관리자만 봄 */}
    {resp.length===0?<Empty title="아직 접수된 신청이 없습니다."/>: // i18n-keep: 관리자만 봄
      <div className="stack fr-rows">{shown.map(r=>(<div className="pn fr-row" key={r.id}>
        <span className="t12 dim fr-no num">{resp.indexOf(r)+1}</span>
        <div className="fr-main">
          <div className="fr-name"><b className="t15">{nameOf(r)||"이름 없음"}</b>{unified&&<span className="t12 dim">{divisionLabel(r)}</span>}<span className="t12 reg dim num fr-when">{rowDT(r.createdAt)}</span></div> {/* // i18n-keep: 관리자만 봄 */}
          {fields.length>0&&<span className="t12 reg dim fr-answers">{fields.map(f=>`${f.label||"질문"} ${cell(r.answers&&r.answers[f.id])||"없음"}`).join(", ")}</span>} {/* // i18n-keep: 관리자만 봄 */}
        </div>
        <div className="fr-actions">
          {subs&&(sent(r)?<span className="t12 fr-sent">제출</span>:<span className="t12 dim">미제출</span>)} {/* // i18n-keep: 관리자만 봄 */}
          {/* the PIN is set by a first party submission or a first 신청 수정, so any row may hold one */}{onResetPin&&<Button variant="link" onClick={()=>onResetPin(r)}>비밀번호 초기화</Button>} {/* // i18n-keep: 관리자만 봄 */}
          {onDeleteResp&&<button type="button" className="fr-del" onClick={async()=>{if(await siteConfirm({title:"응답 삭제",body:"이 응답을 삭제할까요? 삭제한 응답은 되돌릴 수 없습니다.",confirmLabel:"삭제",danger:true}))onDeleteResp(r.id);}} aria-label="삭제"><Icon n="trash" size={16}/></button>} {/* // i18n-keep: 관리자만 봄 */}
          {onDeleteRegistration&&subs&&!sent(r)&&<button type="button" className="fr-del" onClick={()=>onDeleteRegistration(r)} aria-label={`${nameOf(r)||"이 신청"} 삭제`}><Icon n="trash" size={16}/></button>} {/* // i18n-keep: 관리자만 봄 */}
        </div>
      </div>))}
      {!shown.length&&<Empty title={q.trim()?"이 이름의 신청이 없습니다.":"해당하는 신청이 없습니다."}/>}</div>} {/* // i18n-keep: 관리자만 봄 */}
  </Modal>);
}
