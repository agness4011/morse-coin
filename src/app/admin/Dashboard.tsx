"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { exclusionKey } from "@/lib/analytics";
import { visitorPages, type LiveCounts, type Audience } from "@/lib/presence";
import type { Point, Range, Snapshot } from "./types";
import { Button } from "@/components/ui";
import { LiveMatches, useLiveEvents } from "./LiveEvents";
import { SignupAnalysis } from "./SignupAnalysis";
import { VersionAnalysis } from "./VersionAnalysis";
import { MatchImpactAnalysis } from "./MatchImpactAnalysis";
import { NewsAnalysis } from "./NewsAnalysis";
import { QueryPerformance } from "./QueryPerformance";

const clock=(t:number)=>new Date(t).toLocaleTimeString("ko-KR",{hour12:false,hour:"2-digit",minute:"2-digit"});
const date=(t:number)=>new Date(t).toLocaleDateString("ko-KR",{month:"numeric",day:"numeric"})+" "+clock(t);
const n=(v?:number|null)=>v==null || !Number.isFinite(v)?"—":v.toLocaleString("ko-KR",{maximumFractionDigits:1});
const periods={"1h":"1시간","24h":"24시간","7d":"7일"};
const pages:Record<string,string>={"/":"홈","/lesson":"레슨","/practice":"입력 연습","/duel":"대결","/chat":"랜덤 채팅","/guide":"가이드","/coin":"동전"};
const missing="연결 확인 필요";

type PerformanceReport={
  routes:{endpoint:string;requests:number;client_errors:number;failures:number;
    latency:number[];db_p95:number|null}[];
  trend:(Point & {requests:number})[];
};

function ApiPerformance({token}:{token:string}) {
  const [open,setOpen]=useState(false);
  const [hours,setHours]=useState(1);
  const [revision,setRevision]=useState(0);
  return <section className="ops-ga signup-analysis">
    <h2><button className="signup-toggle" aria-expanded={open} onClick={()=>setOpen(!open)}>
      API 성능 <small>{open?"접기 −":"응답 시간 · 처리량 · 오류율 ＋"}</small>
    </button></h2>
    {open && <>
      <div className="ops-bar">
        <div className="ops-tabs">{[1,24,168].map(h=><button key={h} aria-pressed={hours===h}
          onClick={()=>setHours(h)}>{h===168?"7일":h+"시간"}</button>)}</div>
        <button onClick={()=>setRevision(v=>v+1)}>다시 조회 ↻</button>
      </div>
      <ApiResults key={hours+"-"+revision} token={token} hours={hours}/>
    </>}
  </section>;
}

function ApiResults({token,hours}:{token:string;hours:number}) {
  const [data,setData]=useState<PerformanceReport|null>();
  const [rate,setRate]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/admin?performance="+hours,{
      headers:{Authorization:"Bearer "+token},cache:"no-store",signal:controller.signal,
    }).then(r=>r.ok?r.json():null).then(setData).catch(()=>{
      if (!controller.signal.aborted) setData(null);
    });
    return ()=>controller.abort();
  },[hours,token]);
  if (!data) return <p role="status">{data===null?"성능 지표 조회에 실패했습니다. 다시 조회해 주세요.":"성능 지표 조회 중…"}</p>;
  if (!data.routes.length) return <p>선택한 기간에 기록된 API 요청이 없습니다.</p>;
  const seconds=hours===1?60:hours===24?1800:10800;
  return <>
    <div className="ops-tabs">
      <button aria-pressed={!rate} onClick={()=>setRate(false)}>전체 p95</button>
      <button aria-pressed={rate} onClick={()=>setRate(true)}>초당 요청</button>
    </div>
    <Plot key={String(rate)} points={rate?data.trend.map(p=>({...p,value:p.requests/seconds})):data.trend}
      unit={rate?"RPS":"ms"} empty="기록 없음"/>
    <small>{seconds/60}분 단위 · 기록이 있는 구간만 표시 · 구간 시작 시각 기준</small>
    <div className="overflow-x-auto">
      <table className="min-w-[760px]" aria-label="API별 서버 처리 시간과 오류율">
        <thead><tr>{["API","요청","평균 RPS","p50","p95","p99","DB p95","4xx","5xx","5xx 비율"].map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{data.routes.map(r=><tr key={r.endpoint}>
          <th scope="row">/api/{r.endpoint}</th><td>{n(r.requests)}</td>
          <td>{(r.requests/(3600*hours)).toFixed(4)}</td>
          {r.latency.map((ms,i)=><td key={i}>{n(ms)}</td>)}
          <td>{n(r.db_p95)}</td><td>{n(r.client_errors)}</td><td>{n(r.failures)}</td>
          <td>{(100*r.failures/r.requests).toFixed(2)}%</td>
        </tr>)}</tbody>
      </table>
    </div>
    <small>시간 단위 ms · DB는 요청별 Supabase REST 왕복 시간 합계이며 인증 호출은 제외합니다.
      평균 RPS는 선택 기간 전체 기준입니다. 수집 시작 전 기간도 포함됩니다.</small>
  </>;
}

function Plot({points,unit,empty}:{points:Point[];unit:string;empty:string}) {
  const [hover,setHover]=useState<number>();
  if (!points.length) return <div className="ops-empty">{empty}</div>;
  const peak=Math.max(...points.map(p=>p.value));
  const high=peak||1;
  const format=unit==="RPS"?(value:number)=>value.toFixed(4):n;
  const first=points[0].time, last=points.at(-1)!.time;
  const x=(p:Point)=>last===first?500:1000*(p.time-first)/(last-first);
  const y=(p:Point)=>165-p.value/high*150;
  const focus=points[hover??-1]??points.at(-1)!;
  const line=points.map(p=>x(p)+","+y(p)).join(" ");
  const label=unit==="명"?(t:number)=>new Date(t).toTimeString().slice(0,8):last-first>86400000?date:clock;
  return <div className="ops-chart">
    <div className="ops-row"><b>{format(focus.value)} {unit}</b><span>{unit==="명"?label(focus.time):date(focus.time)}</span></div>
    <svg viewBox="0 0 1000 175" preserveAspectRatio="none" role="img" aria-label={label(first)+"부터 "+label(last)+"까지 최대 "+format(peak)+unit}
      onPointerLeave={()=>setHover(undefined)} onPointerMove={e=>{
        const rect=e.currentTarget.getBoundingClientRect();
        const cursor=1000*(e.clientX-rect.left)/rect.width;
        setHover(points.reduce((best,p,i)=>Math.abs(x(p)-cursor)<Math.abs(x(points[best])-cursor)?i:best,0));
      }}>
      {[15,65,115,165].map(v=><line key={v} x1="0" x2="1000" y1={v} y2={v} stroke="var(--rule)" strokeDasharray="4 5"/>)}
      {points.length>1 && <polygon points={"0,165 "+line+" 1000,165"} fill="var(--metal)" opacity=".22"/>}
      <polyline points={line} fill="none" stroke="var(--brass)" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>
      <line x1={x(focus)} x2={x(focus)} y1="5" y2="165" stroke="currentColor" vectorEffect="non-scaling-stroke"/>
      <circle cx={x(focus)} cy={y(focus)} r="5" fill="currentColor"/>
    </svg>
    <div className="ops-row"><span>{label(first)}</span><span>MAX {format(peak)} {unit}</span><span>{label(last)}</span></div>
  </div>;
}

function Meter({label,value,detail}:{label:string;value?:number|null;detail?:string}) {
  const level=value??0;
  return <div className="ops-meter">
    <div className="ops-row"><span>{label}</span><b>{detail??(value==null?"—":n(value)+"%")}</b></div>
    <div><i style={{width:Math.max(0,Math.min(100,level))+"%",background:level>=90?"var(--danger-meter)":level>=70?"var(--warn)":"var(--ink)"}}/></div>
  </div>;
}

type Segment = "all" | Audience;
const segments={all:"전체",member:"가입 회원",guest:"비회원"};
type VisitorSample={time:number;all:number;member?:number;guest?:number};
function LiveVisitors({token,segment,onSample,onRooms}:{token:string;segment:Segment;onSample:(counts:LiveCounts)=>void;onRooms:(rooms:Snapshot["rooms"])=>void}){
  const [counts,setCounts]=useState<LiveCounts|null>();
  useEffect(()=>{
    const controller=new AbortController();
    let busy=false;
    async function load(){
      if(document.hidden || busy) return;
      busy=true;
      try{
        const response=await fetch("/api/admin?live=1",{
          headers:{Authorization:"Bearer "+token},cache:"no-store",
          signal:AbortSignal.any([controller.signal,AbortSignal.timeout(8000)]),
        });
        const result=response.ok?await response.json():null;
        if(!controller.signal.aborted) {
          setCounts(result?.counts??null);
          onRooms(result?.rooms??null);
          if(result?.counts) onSample(result.counts);
        }
      }catch{if(!controller.signal.aborted) {setCounts(null);onRooms(null);}}
      finally{busy=false;}
    }
    void load();
    const timer=setInterval(load,5000);
    document.addEventListener("visibilitychange",load);
    return ()=>{
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange",load);
    };
  },[token,onSample,onRooms]);
  const selected=segment==="all"?counts:counts?.[segment];
  return <section className="ops-live grid grid-cols-[2fr_3fr] items-center gap-[4vw] border-t border-solid border-b-0 border-x-0 pt-[22px] pb-7" aria-label="실시간 접속 현황">
    <div>
      <div className="ops-bar"><h2>Live visitors</h2><small>5초 갱신</small></div>
      <div className="ops-live-totals">
        <div>{segments[segment]} 접속자<b>{n(selected?.total)}<small>명</small></b></div>
        <div>오늘 최고 · 전체<b>{n(counts?.peak)}<small>명</small></b></div>
      </div>
      <small>{counts===null?"집계 연결 확인 필요 · 012 SQL": counts && !counts.member?"회원 구분 · 015 SQL 적용 필요":
        `가입 회원 ${n(counts?.member?.total)}명 · 비회원 ${n(counts?.guest?.total)}명`}</small>
    </div>
    <div className="ops-live-pages">
      {visitorPages.map(path=>{
        const value=selected?.pages?.[path]??0;
        return <Meter key={path} label={pages[path]} detail={selected?.pages?n(value)+"명":"—"}
          value={selected?.total?100*value/selected.total:0}/>;
      })}
    </div>
  </section>;
}

const countryNames=new Intl.DisplayNames(["ko"],{type:"region"});
type MemberPage={members:{username:string;country:string}[];more:boolean};

function MemberList({token,total}:{token:string;total?:number|null}) {
  const [page,setPage]=useState<number|null>(null);
  const [data,setData]=useState<MemberPage|null>();
  function show(next:number|null) {
    setData(undefined);
    setPage(next);
  }
  useEffect(()=>{
    if(page===null) return;
    const controller=new AbortController();
    async function load() {
      try {
        const response=await fetch("/api/admin?members=1&offset="+Number(page)*10,{
          headers:{Authorization:"Bearer "+token},cache:"no-store",signal:controller.signal
        });
        const result=response.ok?await response.json():null;
        if(!controller.signal.aborted) setData(result);
      } catch {
        if(!controller.signal.aborted) setData(null);
      }
    }
    void load();
    return ()=>controller.abort();
  },[page,token]);
  return <>
    <div className="ops-row">
      <button className="ops-members-toggle" aria-expanded={page!==null} onClick={()=>show(page===null?0:null)}>
        가입 회원 {page===null?"보기 ↓":"접기 ↑"}
      </button>
      <b>{n(total)}</b>
    </div>
    {page!==null && <div aria-live="polite">
      {data===undefined ? <small>회원 목록을 불러오는 중…</small> :
        data===null ? <p role="alert">회원 목록을 불러오지 못했어요. 017 SQL 적용 여부를 확인해 주세요.</p> :
        !data.members.length ? <p>{page?"이 페이지에 회원이 없습니다.":"가입한 회원이 없습니다."}</p> :
        <table className="ops-members" aria-label="가입 회원">
          <thead><tr><th>아이디</th><th>선택 국가</th></tr></thead>
          <tbody>{data.members.map(({username,country})=><tr key={username}>
            <td>{username}</td><td>{countryNames.of(country)??country}</td>
          </tr>)}</tbody>
        </table>}
      {(page>0 || data?.more) && <div className="ops-row">
        <button disabled={!page || data===undefined} onClick={()=>show(page-1)}>← 이전</button>
        <span>{page+1}</span>
        <button disabled={!data?.more} onClick={()=>show(page+1)}>다음 →</button>
      </div>}
    </div>}
  </>;
}

export default function Dashboard(){
  const [key,setKey]=useState("");
  const [error,setError]=useState("");
  const [data,setData]=useState<Snapshot>();
  const [period,setPeriod]=useState<Range>("1h");
  const [segment,setSegment]=useState<Segment>("all");
  const [chart,setChart]=useState<"visitors"|"API"|"Web"|"views"|"db">("visitors");
  const [visitors,setVisitors]=useState<VisitorSample[]>([]);
  const [liveRooms,setLiveRooms]=useState<Snapshot["rooms"]>();
  const recordVisitors=useCallback((counts:LiveCounts)=>{
    const time=Date.now();
    setVisitors(list=>[...list.filter(p=>p.time>time-3600000),{
      time,all:counts.total,member:counts.member?.total,guest:counts.guest?.total,
    }]);
  },[]);
  const [offset,setOffset]=useState(0);
  const [refresh,setRefresh]=useState(0);
  const [pending,setPending]=useState(false);
  const [saving,setSaving]=useState("");
  const [cpu,setCpu]=useState<number>();
  const [history,setHistory]=useState<Point[]>([]);
  const previous=useRef<Snapshot|undefined>(undefined);
  function logout(){
    setLiveRooms(undefined);
    setVisitors([]);
    setKey(""); setData(undefined); setOffset(0); setCpu(undefined); setHistory([]);
    previous.current=undefined; setError(""); setPending(false);
  }
  useEffect(()=>{
    if(!key) return;
    const controller=new AbortController();
    let timer:ReturnType<typeof setTimeout>, busy=false;
    async function load(){
      if(document.hidden || busy) return;
      clearTimeout(timer);
      busy=true;
      setPending(true);
      try {
        const res=await fetch("/api/admin?range="+period+"&offset="+offset,{
          headers:{Authorization:"Bearer "+key},cache:"no-store",
          signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])
        });
        if (controller.signal.aborted) return;
        if(res.status===401){logout();setError("관리자 키와 서버 설정을 확인하세요.");return;}
        if(!res.ok) throw Error();
        const next:Snapshot=await res.json();
        if(controller.signal.aborted) return;
        try{localStorage.setItem(exclusionKey,"1");}catch{ /* Storage unavailable */ }
        const old=previous.current;
        const db=next.db;
        if(!db) setCpu(undefined);
        if(db && old?.db && next.time-old.time>=10000){
          const delta=db.cpu-old.db.cpu;
          if(delta>0 && db.idle!=null && old.db.idle!=null)
            setCpu(Math.max(0,Math.min(100,100*(1-(db.idle-old.db.idle)/delta))));
          if(db.transactions!=null && old.db.transactions!=null && db.transactions>=old.db.transactions){
            const value=(db.transactions-old.db.transactions)*1000/(next.time-old.time);
            setHistory(items=>[...items.filter(p=>p.time>next.time-3600000),{time:next.time,value}]);
          }
        }
        if(!old || next.time-old.time>=10000) previous.current=next;
        setData(next);setError("");
      }catch{if(!controller.signal.aborted)setError("갱신 실패 · 잠시 후 다시 시도합니다.");}
      finally{
        busy=false;
        if(!controller.signal.aborted){setPending(false);timer=setTimeout(load,30000);}
      }
    }
    const onFocus=()=>{if(!document.hidden) void load();};
    document.addEventListener("visibilitychange",onFocus);
    void load();
    return ()=>{controller.abort();clearTimeout(timer);document.removeEventListener("visibilitychange",onFocus);};
  },[key,period,offset,refresh]);

  async function review(id:string,reviewed:boolean){
    setSaving(id);
    try{
      const res=await fetch("/api/admin",{method:"PATCH",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},
        body:JSON.stringify({id,reviewed}),signal:AbortSignal.timeout(10000)});
      if(!res.ok) throw Error();
      setData(d=>d && ({...d,feedback:d.feedback?.map(item=>item.id===id?{...item,reviewed}:item)??null}));
    }catch{setError("피드백 상태를 저장하지 못했습니다.");}
    finally{setSaving("");}
  }
  const monitors=data?.uptime;
  const api=monitors?.find(m=>m.name==="API");
  const online=monitors?.length===2 && monitors.every(m=>m.status===2);
  const rooms=liveRooms===undefined?data?.rooms:liveRooms;
  const waiting=rooms?.duelQueueByDifficulty;
  const db=data?.db;
  const ga=data?.analytics;
  const live=useLiveEvents(data?key:"",refresh);
  const samples=chart==="visitors"?visitors.flatMap(p=>{
    const value=p[segment];
    return value==null?[]:[{time:p.time,value}];
  }):chart==="views"?ga?.trend:chart==="db"?history:monitors?.find(m=>m.name===chart)?.samples;
  const incidents=monitors?.flatMap(m=>m.incidents.map(i=>({...i,name:m.name}))).sort((a,b)=>b.time-a.time);
  return <main className="ops">
    <header><Link href="/">Morse Coin</Link><span>Operations / 01</span>{key && <button onClick={logout}>잠금</button>}</header>
    {!key ? <form className="ops-login mx-auto my-[12vh] grid max-w-[430px] gap-4" onSubmit={e=>{
      e.preventDefault();setError("");setKey(String(new FormData(e.currentTarget).get("key")).trim());e.currentTarget.reset();
    }}>
      <h1>Operations</h1><label htmlFor="admin-key">관리자 키</label>
      <input type="password" id="admin-key" name="key" autoComplete="current-password" required/>
      <Button variant="primary">대시보드 열기 →</Button>
    </form> : null}
    {error && <p role="alert">{error}</p>}
    {key && !data && <p>{pending?"운영 지표를 확인하고 있습니다…":""}</p>}
    {key && data && <>
      <div className="ops-bar">
        <h1>Overview</h1>
        <div><span className={online?"ops-ok":"ops-warn"}>● {online?"정상":monitors?.some(m=>m.status===9)?"장애":"상태 확인 필요"}</span>
        <span>{clock(data.time)} · 30초 갱신</span>
        <button onClick={()=>setRefresh(v=>v+1)} disabled={pending}>{pending?"조회 중":"새로고침 ↻"}</button></div>
      </div>
      <VersionAnalysis token={key}/>
      <ApiPerformance token={key}/>
      <QueryPerformance token={key}/>
      <SignupAnalysis token={key} live={live}/>
      <MatchImpactAnalysis token={key} live={live}/>
      <NewsAnalysis token={key} refresh={refresh}/>
      <div className="ops-tabs" role="group" aria-label="실시간 접속자 및 GA4 기간별 통계 필터">
        {(Object.keys(segments) as Segment[]).map(id=><button key={id} aria-pressed={id===segment}
          onClick={()=>setSegment(id)}>{segments[id]}</button>)}
      </div>
      <LiveVisitors token={key} segment={segment} onSample={recordVisitors} onRooms={setLiveRooms}/>
      <section className="ops-ga">
        <div className="ops-bar"><h2>GA4 · {segments[segment]}</h2><small>오늘 포함 · 집계 지연 가능</small></div>
        <table aria-label="GA4 기간별 조회수와 전체 사용자 수">
          <thead><tr><th>기간</th><th>조회수</th><th>전체 사용자</th></tr></thead>
          <tbody>{["오늘","최근 7일","최근 28일"].map((label,i)=>{
            const item=ga?.totalsByPeriod?.[i]?.[segment];
            return <tr key={label}><th scope="row">{label}</th>
              <td>{item?n(item.views)+"회":"—"}</td><td>{item?n(item.users)+"명":"—"}</td></tr>;
          })}</tbody>
        </table>
        {!ga?.totalsByPeriod && <small>GA4 기간별 보고서를 불러오지 못했습니다.</small>}
        <small>로그인 상태 기준 · 구분 전 기록은 전체에만 포함됩니다. 로그인 전후로 방문한 사용자는 양쪽에 표시될 수 있습니다.</small>
      </section>
      <div className="ops-stats">
        {([["활성 사용자",ga?.active,"GA4 · 최근 30분"],["대결 진행",rooms?.duels,"대기 "+n(rooms?.duelQueue)+"명"],
          ["채팅 연결",rooms?.chats,"대기 "+n(rooms?.chatQueue)+"명"],["API 응답",api?.samples.at(-1)?.value,"최근 구간 평균 · ms"]] as const)
          .map(([label,v,hint])=><div key={label}><span>{label}</span><b>{n(v)}</b><small>{hint}</small></div>)}
      </div>
      <section aria-label="매칭 대기 인원">
        <div className="ops-bar"><h2>매칭 대기</h2><span>빠른 매칭 <b>{n(waiting?.quick)}명</b></span><small>최근 30초 내 응답 · 본인 포함 · 5초 갱신</small></div>
        <div className="ops-stats">
          {([["대결 · 쉬움",waiting?.easy],["대결 · 보통",waiting?.medium],
            ["대결 · 어려움",waiting?.hard],["랜덤 채팅",rooms?.chatQueue]] as const)
            .map(([label,value])=><div key={label}><span>{label}</span><b>{n(value)}<small>명</small></b></div>)}
        </div>
        {rooms && !waiting && <small>난이도별 집계 · 021 SQL 적용 필요</small>}
      </section>
      <LiveMatches {...live}/>
      <div className="ops-grid">
        <div>
          <div className="ops-bar"><h2>Traffic</h2>
          {chart==="visitors"?<span>{segments[segment]} · 5초 갱신</span>:chart!=="db" && <div>{(Object.keys(periods) as Range[]).map(r=><button key={r} disabled={pending} aria-pressed={period===r} onClick={()=>setPeriod(r)}>{periods[r]}</button>)}</div>}</div>
          <div className="ops-tabs">{(["visitors","API","Web","views","db"] as const).map((id,i)=><button key={id} aria-pressed={id===chart} onClick={()=>setChart(id)}>{["현재 접속자","API 응답","홈 응답","페이지 조회","DB 처리량"][i]}</button>)}</div>
          <Plot key={chart+segment} points={samples??[]} unit={chart==="visitors"?"명":chart==="views"?"PV":chart==="db"?"TX/s":"ms"}
            empty={chart==="visitors"?"아직 접속자 집계가 없습니다.":chart==="db"&&db?"다음 갱신부터 표시합니다.":chart==="views"?"GA4 보고서 연결 확인 필요":"선택 구간의 응답 기록이 없습니다."}/>
          <small>{chart==="visitors"?"현재 탭에서 수집한 최근 1시간 · 새로고침 시 초기화":chart==="db"?"현재 탭에서 수집한 최근 1시간 · 커밋과 롤백 합계":chart==="views"?"GA4 집계 지연 가능 · "+periods[period]:"UptimeRobot · 5분 간격 검사"}</small>
        </div>
        <div><h2>Database</h2>
          <Meter label="CPU" value={cpu} detail={db && cpu==null?"측정 중":undefined}/>
          <Meter label="메모리" value={db?.memory}/>
          <Meter label="DB 연결" value={db?.max?db.connections/db.max*100:null} detail={n(db?.connections)+" / "+n(db?.max)}/>
          <MemberList token={key} total={rooms?.members}/>
          {!db && <small>Supabase Metrics · {missing}</small>}
          {!rooms && <small>방 집계 · 011 SQL 적용 확인</small>}
        </div>
      </div>
      <div className="ops-grid">
        <div><div className="ops-bar"><h2>Pages</h2><span>{periods[period]} · {n(ga?.views)} PV</span></div>
          {!ga?<p>GA4 보고서 연결 확인 필요</p>:ga.pages.length?ga.pages.map(p=><Meter key={p.name} label={pages[p.name]??p.name} detail={n(p.count)+" PV"} value={100*p.count/(ga.views||1)}/>):<p>조회 기록 없음</p>}
        </div>
        <div><h2>Incidents</h2>
          <a href="https://dashboard.uptimerobot.com/" target="_blank" rel="noreferrer">UptimeRobot ↗</a>
          <p>{!monitors?.length?missing:incidents?.length?"":"선택 기간에 감지된 장애 없음"}</p>
          {incidents?.slice(0,5).map(i=><p key={i.name+i.time}>{i.name} · {date(i.time)} · {i.duration?i.duration+"초":"진행 중"}</p>)}
          <a href="https://agness4011.sentry.io/issues/" target="_blank" rel="noreferrer">Sentry ↗</a>
          {data.issues?.length?data.issues.map(i=><p key={i.url}><a href={i.url}>{i.title} · {i.count}회</a></p>):<p>{data.issues?"미해결 운영 오류 없음":"오류 내역 연결 확인 필요"}</p>}
        </div>
      </div>
      <div className="ops-bar"><h2>Feedback</h2><div>
        <button disabled={!offset||pending} onClick={()=>setOffset(offset-10)}>← 이전</button>
        <span>{offset/10+1}</span>
        <button disabled={pending||(data.feedback?.length??0)<=10} onClick={()=>setOffset(offset+10)}>다음 →</button></div></div>
      {!data.feedback?.length && <p>{data.feedback?"접수된 피드백 없음":missing}</p>}
      {data.feedback?.slice(0,10).map(f=><div className="ops-note" key={f.id}>
        <small>{date(Date.parse(f.created_at))}<br/>{f.category==="issue"?"불편 사항":"개선 제안"} · {f.page}</small>
        <p>{f.message}</p><button disabled={!!saving} aria-pressed={f.reviewed} onClick={()=>review(f.id,!f.reviewed)}>{f.reviewed?"확인 완료 ✓":"미확인"}</button>
      </div>)}
    </>}
  </main>;
}
