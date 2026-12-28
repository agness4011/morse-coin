"use client";

import { useEffect, useState } from "react";
import type { MatchImpact } from "../api/admin/matchImpact";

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
    ["전체 연결",s=>s.human+s.ai],
    ["사람 연결",s=>s.human],
    ["AI 연결",s=>s.ai],
    ["AI 연결 비중",s=>ratio(s.ai,s.ai+s.human),true],
    ["재연결자",s=>s.returning?.again??null],
    ["재연결률",s=>rate(s.returning),true],
    ["AI 이후 재연결자",s=>s.afterAI?.again??null],
    ["AI 이후 재연결률",s=>rate(s.afterAI),true],
    [action,s=>s.actions],
    ["AI "+action,s=>s.aiActions],
  ];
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
    {!launch && <p>최근 90일간 AI 연결 기록이 없어 어제까지 {requested}일을 기준선으로 표시합니다. 실제 도입일을 입력하면 해당 날짜로 비교합니다.</p>}
    {launch && <p>도입일 {launch} · {days?`전후 각 ${days}일 비교`:"도입 다음 날의 데이터가 쌓이면 비교가 시작됩니다."}
      {days>0 && days<requested && " 도입 후 경과한 일수에 맞춰 기간을 줄였습니다."}</p>}
    <div className="ops-row"><small>{launch?"도입 전":"기준선"} {period(prior)}</small>
      {next && <small>도입 후 {period(next)}</small>}</div>
    {incomplete && <p>방문 기록이 없는 날짜가 있습니다. 실제 방문이 없었거나 수집이 누락됐을 수 있어요. 한 기간 전체에 방문 기록이 없으면 증감을 표시하지 않습니다.</p>}
    <div className="grid grid-cols-1 gap-x-8 xl:grid-cols-2">
      <Comparison data={data} mode="duel"/><Comparison data={data} mode="chat"/>
    </div>
    <p>재신청률과 재연결률은 각 기간에 신청 또는 연결한 GA4 활성 사용자 중 같은 기능에서 해당 행동을 두 번 이상 한 비율입니다. 같은 날의 반복도 포함합니다.</p>
    <p>AI 이후 재연결률은 AI와 연결한 사용자 중 같은 기간에 다시 사람이나 AI와 연결한 비율입니다. 한 건의 사람 간 대결이나 채팅은 양쪽에서 기록될 수 있습니다.</p>
    <small>도입일과 오늘은 제외합니다. GA4 집계 지연, 기기 변경, 분석 제외 설정에 따라 실제 인원과 다를 수 있습니다. —는 비교 기준이 없거나 조회할 수 없는 값입니다.</small>
    {(prior.threshold || next?.threshold) && <p>GA4에서 소규모 사용자 집단의 데이터 일부를 제외했을 수 있습니다.</p>}
  </>;
}

export function MatchImpactAnalysis({token}:{token:string}) {
  const [open,setOpen]=useState(false);
  const [days,setDays]=useState(7);
  const [launch,setLaunch]=useState(savedDate);
  const [refresh,setRefresh]=useState(0);
  const [result,setResult]=useState<{query:string;data:MatchImpact|null}>();
  const query=new URLSearchParams({impact:"1",days:String(days),launch,refresh:String(refresh)}).toString();
  useEffect(()=>{
    if (!open) return;
    const controller=new AbortController();
    async function load() {
      try {
        const response=await fetch("/api/admin?"+query,{headers:{Authorization:"Bearer "+token},
          cache:"no-store",signal:controller.signal});
        if (!response.ok) throw Error();
        const data:MatchImpact=await response.json();
        if (!controller.signal.aborted) setResult({query,data});
      } catch {
        if (!controller.signal.aborted) setResult({query,data:null});
      }
    }
    void load();
    return ()=>controller.abort();
  },[token,query,open]);
  return <section className="ops-ga signup-analysis match-impact">
    <h2><button className="signup-toggle" aria-expanded={open} onClick={()=>setOpen(!open)}>
      AI 매칭 도입 전후 분석 <small>{open?"접기 −":"대결 · 채팅 · 재사용률 ＋"}</small>
    </button></h2>
    {open && <>
      <div className="ops-bar">
        <div className="ops-tabs" role="group" aria-label="도입 전후 비교 기간">
          {[7,14,30].map(n=><button key={n} aria-pressed={days===n} onClick={()=>setDays(n)}>{n}일</button>)}
        </div>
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
      <small>도입일을 비워 두면 최근 90일 중 첫 AI 매칭 기록을 기준으로 조회합니다.</small>
      {result?.query!==query?<p role="status">GA4 매칭 기록을 조회하고 있습니다…</p>:
        result.data?<Results data={result.data} requested={days}/>:<p role="alert">GA4 조회에 실패했습니다. 연결과 조회 한도를 확인하세요.</p>}
    </>}
  </section>;
}
