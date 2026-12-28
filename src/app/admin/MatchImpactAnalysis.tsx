"use client";

import { useEffect, useState } from "react";
import type { MatchImpact } from "../api/admin/matchImpact";
import { LiveAIRates, type LiveState } from "./LiveEvents";

const key="morse-coin.admin.match-launch";
const today=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Seoul"});
function savedDate() {
  try { return localStorage.getItem(key)??""; } catch { return ""; }
}
type Stats=MatchImpact["prior"];
type Mode="duel"|"chat";
type Value=number|null;
const ratio=(n:number,d:number)=>d?100*n/d:null;
const rate=(v:Stats[Mode]["retry"])=>v?ratio(v.again,v.users):null;
const fmt=(v:Value,percent=false)=>v===null?"—":v.toLocaleString("ko-KR",{maximumFractionDigits:1})+(percent?"%":"");
function change(a:Value,b:Value,percent:boolean) {
  if (a===null || b===null) return "—";
  const delta=b-a;
  const amount=(delta>0?"+":"")+fmt(delta);
  if (percent) return amount+"%p";
  if (!a) return amount;
  return <>{amount} <small>({delta>0?"+":""}{fmt(100*delta/a,true)})</small></>;
}

function Comparison({data,mode}:{data:MatchImpact;mode:Mode}) {
  const {prior,next}=data;
  const action=mode==="duel"?"대결 완료":"메시지 전송";
  const rows:[string,(s:Stats[Mode],visitors:number)=>Value,boolean?][]=[
    ["신청 건수",s=>s.starts],
    ["신청자",s=>s.users],
    ["방문자 중 신청자",(s,v)=>ratio(s.users,v),true],
    ["1인당 신청",s=>s.users?s.starts/s.users:null],
    ["재신청자",s=>s.retry?.again??null],
    ["재신청률",s=>rate(s.retry),true],
    ["대기 취소",s=>s.cancels],
    ["대기 취소율",s=>ratio(s.cancels,s.starts),true],
    ["전체 연결",s=>s.human+s.ai],
    ["사람 연결",s=>s.human],
    ["AI 연결",s=>s.ai],
    ["AI 연결 비중",s=>ratio(s.ai,s.ai+s.human),true],
    ["재연결자",s=>s.returning?.again??null],
    ["재연결률",s=>rate(s.returning),true],
    ["AI 이후 재연결자",s=>s.afterAI?.again??null],
    ["AI 이후 재연결률",s=>rate(s.afterAI),true],
    ["AI 이후 사람 재매칭자",s=>s.afterAIHuman?.again??null],
    ["AI 이후 사람 재매칭률",s=>rate(s.afterAIHuman),true],
    [action,s=>s.actions],
    ["AI "+action,s=>s.aiActions],
  ];
  if (mode==="duel") rows.push(
    ["AI 상대 승리",s=>s.results?.wins??null],
    ["AI 상대 패배",s=>s.results?.losses??null],
    ["AI 상대 승률",s=>s.results?ratio(s.results.wins,s.results.wins+s.results.losses):null,true],
    ["AI 상대 패배율",s=>s.results?ratio(s.results.losses,s.results.wins+s.results.losses):null,true],
  );
  return <div>
    <h3>{mode==="duel"?"1:1 대결":"랜덤 채팅"}</h3>
    <table>
      <thead><tr><th>지표</th><th>{data.launch?"도입 전":"기준선"}</th><th>도입 후</th><th>증감</th></tr></thead>
      <tbody>{rows.map(([name,get,percent=false])=>{
        const a=prior.visitors?get(prior[mode],prior.visitors):null;
        const b=next?.visitors?get(next[mode],next.visitors):null;
        return <tr key={name}><th scope="row">{name}</th>
          <td>{fmt(a,percent)}</td><td>{fmt(b,percent)}</td><td>{change(a,b,percent)}</td></tr>;
      })}</tbody>
    </table>
  </div>;
}

function Results({data,requested}:{data:MatchImpact;requested:number}) {
  const {prior,next,launch,days}=data;
  const period=(v:Stats)=>v.period.startDate+" ~ "+v.period.endDate+" · 방문 "+fmt(v.visitors)+"명 · 기록 "+fmt(v.covered)+"일";
  const incomplete=[prior,next].some(v=>v && v.covered!=null && v.covered<(days||requested));
  return <>
    {!launch && <p>최근 90일간 AI 연결 기록이 없어 {data.includeToday?"오늘":"어제"}까지 {requested}일을 기준선으로 표시합니다. 실제 도입일을 입력하면 해당 날짜로 비교합니다.</p>}
    {launch && <p>도입일 {launch} · {days?`전후 각 ${days}일 비교`:"도입 다음 날의 데이터가 쌓이면 비교가 시작됩니다."}
      {days>0 && days<requested && " 도입 후 경과한 일수에 맞춰 기간을 줄였습니다."}</p>}
    <div className="ops-row"><small>{launch?"도입 전":"기준선"} {period(prior)}</small>
      {next && <small>도입 후 {period(next)}</small>}</div>
    {data.includeToday && <p>{launch===data.today?"오늘은 도입 전후 기록이 섞일 수 있습니다. ":""}오늘은 집계 중입니다. {launch && "도입 직전과 오늘까지의 최근 기간을 비교합니다."}</p>}
    {incomplete && <p>방문 기록이 없는 날짜가 있습니다. 실제 방문이 없었거나 수집이 누락됐을 수 있어요. 한 기간 전체에 방문 기록이 없으면 증감을 표시하지 않습니다.</p>}
    <div className="grid grid-cols-1 gap-x-8 xl:grid-cols-2">
      <Comparison data={data} mode="duel"/><Comparison data={data} mode="chat"/>
    </div>
    <p>재신청률과 재연결률은 각 기간에 신청 또는 연결한 GA4 활성 사용자 중 같은 기능에서 해당 행동을 두 번 이상 한 비율입니다. 같은 날의 반복도 포함합니다.</p>
    <p>AI 이후 재연결률은 AI와 연결한 사용자 중 같은 기간에 다시 사람이나 AI와 연결한 비율입니다. 한 건의 사람 간 대결이나 채팅은 양쪽에서 기록될 수 있습니다.</p>
    <p>AI 이후 사람 재매칭률은 AI와 연결된 뒤 같은 기간에 실제 사용자와 연결된 사람의 비율입니다. 대기 취소율은 기간 내 취소 건수 ÷ 신청 건수이며, 승패는 결과가 기록된 AI 대결의 사용자 기준입니다.</p>
    <small>{!data.includeToday && "도입일과 오늘은 제외합니다. "}GA4 집계 지연, 기기 변경, 분석 제외 설정에 따라 실제 인원과 다를 수 있습니다. —는 비교 기준이 없거나 조회할 수 없는 값입니다.</small>
    {(prior.threshold || next?.threshold) && <p>GA4에서 소규모 사용자 집단의 데이터 일부를 제외했을 수 있습니다.</p>}
  </>;
}

export function MatchImpactAnalysis({token,live}:{token:string;live:LiveState}) {
  const [open,setOpen]=useState(false);
  const [days,setDays]=useState(7);
  const [launch,setLaunch]=useState(savedDate);
  const [refresh,setRefresh]=useState(0);
  const [includeToday,setIncludeToday]=useState(false);
  const [result,setResult]=useState<{query:string;data:MatchImpact|null;failed:boolean}>();
  const query=new URLSearchParams({impact:"1",days:String(days),launch,today:includeToday?"1":"0"}).toString();
  useEffect(()=>{
    if (!open) return;
    const controller=new AbortController();
    let busy=false;
    async function load() {
      if (document.hidden || busy) return;
      busy=true;
      try {
        const response=await fetch("/api/admin?"+query,{headers:{Authorization:"Bearer "+token},
          cache:"no-store",signal:AbortSignal.any([controller.signal,AbortSignal.timeout(50000)])});
        if (!response.ok) throw Error();
        const data:MatchImpact=await response.json();
        if (!controller.signal.aborted) setResult({query,data,failed:false});
      } catch {
        if (!controller.signal.aborted) setResult(prev=>({query,data:prev?.query===query?prev.data:null,failed:true}));
      } finally { busy=false; }
    }
    void load();
    const timer=setInterval(load,60000);
    document.addEventListener("visibilitychange",load);
    return ()=>{
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange",load);
    };
  },[token,query,open,refresh]);
  return <section className="ops-ga signup-analysis match-impact">
    <h2><button className="signup-toggle" aria-expanded={open} onClick={()=>setOpen(!open)}>
      AI 매칭 도입 전후 분석 <small>{open?"접기 −":"대결 · 채팅 · 재사용률 ＋"}</small>
    </button></h2>
    {open && <>
      <h3>실시간 AI 매칭 · 최근 30분</h3>
      <small>10초 갱신 · 승패는 사용자 기준 {live.failed && "· 조회 실패, 자동 재시도 중"}</small>
      <LiveAIRates data={live.data}/>
      <div className="ops-bar">
        <div className="ops-tabs" role="group" aria-label="도입 전후 비교 기간">
          {[7,14,30].map(n=><button key={n} aria-pressed={days===n} onClick={()=>setDays(n)}>{n}일</button>)}
        </div>
        <label><input type="checkbox" checked={includeToday} onChange={e=>setIncludeToday(e.target.checked)}/> 오늘 포함</label>
        <form onSubmit={e=>{
          e.preventDefault();
          const date=String(new FormData(e.currentTarget).get("launch")??"");
          try { localStorage.setItem(key,date); } catch { /* session only */ }
          setLaunch(date);
          setRefresh(v=>v+1);
        }}>
          <label>AI 도입일 <input type="date" name="launch" defaultValue={launch} min="2000-01-01" max={today()}/></label>
          <button>조회 ↻</button>
        </form>
      </div>
      <small>1분 자동 갱신 {result?.query===query && result.data && "· 마지막 조회 "+new Date(result.data.time).toLocaleTimeString("ko-KR")} · 도입일을 비워 두면 최근 90일 중 첫 AI 매칭 기록을 기준으로 조회합니다.</small>
      {result?.query!==query?<p role="status">GA4 매칭 기록을 조회하고 있습니다…</p>:<>
        {result.failed && <p role="alert">GA4 조회 실패 · {result.data && "마지막 조회값을 표시합니다. "}자동으로 다시 시도합니다.</p>}
        {result.data && <Results data={result.data} requested={days}/>}
      </>}
    </>}
  </section>;
}
