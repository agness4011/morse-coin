"use client";

import { useEffect, useState } from "react";

type Query={
  rpc:string; since:string; calls:number; total_ms:number; mean_ms:number; max_ms:number;
  hit_pct:number|null; temp_blocks:number;
};
type Report={observed_at:string;queries:Query[]};
const orders={total_ms:"누적 시간",mean_ms:"평균 시간",max_ms:"최대 시간",calls:"호출 수"};
type Order=keyof typeof orders;
const number=new Intl.NumberFormat("ko-KR",{maximumFractionDigits:3});
const date=(value:string)=>new Date(value).toLocaleString("ko-KR",{timeZone:"Asia/Seoul",hour12:false});

export function QueryPerformance({token}:{token:string}) {
  const [open,setOpen]=useState(false);
  const [order,setOrder]=useState<Order>("total_ms");
  const [revision,setRevision]=useState(0);
  return <section className="ops-ga signup-analysis query-performance">
    <h2><button className="signup-toggle" aria-expanded={open} onClick={()=>setOpen(!open)}>
      PostgreSQL 쿼리 성능 <small>{open?"접기 −":"RPC 실행 시간 · 호출 수 · 캐시 ＋"}</small>
    </button></h2>
    {open && <>
      <div className="ops-bar">
        <div className="ops-tabs" role="group" aria-label="내림차순 정렬 기준">
          {(Object.keys(orders) as Order[]).map(key=><button key={key} aria-pressed={order===key}
            onClick={()=>setOrder(key)}>{orders[key]}</button>)}
        </div>
        <button onClick={()=>setRevision(v=>v+1)}>다시 조회 ↻</button>
      </div>
      <Results key={revision} token={token} order={order}/>
    </>}
  </section>;
}

function Results({token,order}:{token:string;order:Order}) {
  const [report,setReport]=useState<Report|null>();
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/admin?queries=1",{headers:{Authorization:"Bearer "+token},cache:"no-store",signal:controller.signal})
      .then(r=>r.ok?r.json():null).then(setReport)
      .catch(()=>{if (!controller.signal.aborted) setReport(null);});
    return ()=>controller.abort();
  },[token]);
  if (!report) return <p role="status">{report===null?"DB 통계를 불러오지 못했습니다. 다시 조회해 주세요.":"DB 통계 조회 중…"}</p>;
  if (!report.queries.length) return <p>아직 집계된 RPC 호출이 없습니다.</p>;
  const rows=[...report.queries].sort((a,b)=>b[order]-a[order]);
  const total=rows.reduce((sum,row)=>sum+row.total_ms,0);
  return <>
    <p>{date(report.observed_at)} KST 조회 · 표시된 RPC의 누적 실행 시간 {number.format(total/1000)}초</p>
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="RPC별 누적 실행 통계">
      <table className="min-w-[1080px]">
        <thead><tr>{["RPC / 최초 집계 (KST)","호출 수","누적 (초)","시간 비중","평균 (ms)","최대 (ms)","버퍼 적중률","임시 블록 쓰기"].map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map(row=>{
          const share=total?row.total_ms/total*100:0;
          return <tr key={row.rpc}>
            <th scope="row">{row.rpc}<br/><small>{date(row.since)}</small></th>
            <td>{number.format(row.calls)}</td><td>{number.format(row.total_ms/1000)}</td>
            <td>{share.toFixed(1)}%<span className="block h-1 bg-[var(--brass)]" style={{width:share+"%"}}/></td>
            <td>{number.format(row.mean_ms)}</td><td>{number.format(row.max_ms)}</td>
            <td>{row.hit_pct===null?"—":row.hit_pct.toFixed(2)+"%"}</td><td>{number.format(row.temp_blocks)}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    <small>pg_stat_statements 기준 · 주요 RPC의 최상위 SQL 실행 시간입니다. 네트워크 시간은 제외됩니다.
      통계 초기화나 항목 교체에 따라 집계 시작 시각이 달라집니다. 시간 비중은 표시된 RPC 합계 기준입니다.</small>
  </>;
}
