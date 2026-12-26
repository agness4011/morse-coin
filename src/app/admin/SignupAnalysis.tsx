"use client";

import { useEffect, useState } from "react";
import type { SignupReport } from "../api/admin/signup";

const labels={home_progress:"홈 진도",lesson_result:"레슨 결과",record_preview:"내 기록",coin_save:"동전 저장"};
const count=(n?:number)=>n==null?"—":n.toLocaleString("ko-KR");
const rate=(n?:number,d?:number)=>d && n!=null ? n/d*100 : null;
const percent=(n:number|null)=>n==null?"—":n.toFixed(2)+"%";
const conversion=(v:number[]|null)=>rate(v?.at(-1),v?.[0]);
function difference(a:number[]|null,b:number[]|null) {
  const x=conversion(a),y=conversion(b);
  if (x==null || y==null) return "비교할 방문 데이터가 부족합니다.";
  const delta=y-x;
  const sign=delta>0?"+":"";
  return sign+delta.toFixed(2)+"%p"+(x>0?" · 상대 변화 "+sign+percent(delta/x*100):"");
}

function Funnel({title,steps,values}:{title:string;steps:string[];values:number[]|null}) {
  return <div>
    <h3>{title}</h3>
    {!values ? <small>GA4 조회 실패</small> : steps.map((step,i)=>{
      const previous=values[i-1];
      const value=values[i];
      return <div key={step} className="ops-meter">
        <div className="ops-row"><span>{step} · {count(value)}명</span>
          {i>0 && <small>전환 {percent(rate(value,previous))} · 이탈 {percent(rate(previous-value,previous))}</small>}
        </div>
        <div><i style={{width:(rate(value,values[0])??0)+"%"}}/></div>
      </div>;
    })}
  </div>;
}

function Comparison({rows}:{rows:{label:string;values:number[]|null}[]}) {
  return <table><thead><tr><th>구분</th><th>방문자</th><th>가입자</th><th>가입률</th></tr></thead>
    <tbody>{rows.map(({label,values})=><tr key={label}><th scope="row">{label}</th>
      <td>{count(values?.[0])}</td><td>{count(values?.[1])}</td><td>{percent(conversion(values))}</td></tr>)}</tbody>
  </table>;
}

function Daily({daily}:{daily:SignupReport["daily"]}) {
  const [selected,setSelected]=useState("");
  const active=daily.find(d=>d.date===selected)??daily.at(-1)!;
  const peak=Math.max(1,...daily.map(d=>conversion(d.values)??0));
  return <>
    <h3>일별 가입률</h3>
    <div className="ops-row"><small>{active.date} · 방문 {count(active.values?.[0])}명 · 가입 {count(active.values?.[1])}명</small>
      <b>{percent(conversion(active.values))}</b></div>
    <div className="signup-days">{daily.map(({date,values})=>{
      const value=conversion(values);
      return <button key={date} type="button" aria-label={date+" "+percent(value)} aria-current={date===active.date}
        onMouseEnter={()=>setSelected(date)} onFocus={()=>setSelected(date)} onClick={()=>setSelected(date)}>
        {value!==null && <i style={{height:Math.max(2,value/peak*100)+"%"}}/>}
      </button>;
    })}</div>
    <div className="ops-row"><small>{daily[0].date}</small><small>최종 집계 전 수치는 달라질 수 있습니다.</small><small>{daily.at(-1)?.date}</small></div>
  </>;
}

function Results({data}:{data:SignupReport}) {
  const {a,b,overall,prompt,form,breakdown,before,after,daily}=data;
  const complete=before && after && before.covered===daily.length && after.covered===daily.length;
  return <>
    <small>{data.period.startDate} – {data.period.endDate} · GA4 활성 사용자 기준 · 오늘 포함 · 미수집 구간은 — 표시</small>
    <div className="ops-stats">
      <div>비회원 방문 → 가입<b>{percent(conversion(overall))}</b></div>
      <div>안내 클릭률<b>{percent(rate(prompt?.[2],prompt?.[1]))}</b></div>
      <div>클릭 → 가입<b>{percent(rate(prompt?.[3],prompt?.[2]))}</b></div>
      <div>가입 폼 → 가입<b>{percent(conversion(form))}</b></div>
    </div>
    <h3>A/B 테스트 · 비회원 50:50</h3>
    <Comparison rows={[{label:"A · 기존",values:a},{label:"B · 가입 유도",values:b}]}/>
    <p>B − A　{difference(a,b)}</p>
    <small>브라우저별 무작위 배정 후 가입한 사용자 기준입니다. 실제 인원 비율은 다를 수 있습니다.</small>
    <div className="ops-grid">
      <Funnel title="가입 유도 경로" steps={["전체 방문","안내 노출","버튼 클릭","유도 후 가입"]} values={prompt}/>
      <Funnel title="전체 가입 폼" steps={["폼 열기","입력 검증 후 제출","회원가입 완료"]} values={form}/>
    </div>
    <h3>유도 위치별 전환 · 클릭 후 가입률 순</h3>
    <table><thead><tr><th>위치</th><th>노출</th><th>클릭</th><th>가입</th><th>가입률</th></tr></thead>
      <tbody>{[...breakdown].sort((x,y)=>(rate(y.values?.[2],y.values?.[1])??-1)-(rate(x.values?.[2],x.values?.[1])??-1))
        .map(({source,values:v})=><tr key={source}><th scope="row">{labels[source]}</th>
          <td>{count(v?.[0])}</td><td>{count(v?.[1])}</td><td>{count(v?.[2])}</td><td>{percent(rate(v?.[2],v?.[1]))}</td></tr>)}</tbody>
    </table>
    <small>한 사용자가 여러 위치에 포함될 수 있습니다. 각 경로는 표시된 순서대로 진행한 사용자만 집계합니다.</small>
    <Daily daily={daily}/>
    <h3>UX 도입 전후 · 각 {daily.length}일</h3>
    {before && after ? <>
      <Comparison rows={[{label:"도입 전",values:before.values},{label:"도입 후",values:after.values}]}/>
      {[before,after].map(r=><div key={r.startDate}><small>{r.startDate} – {r.endDate} · {r.pending?"집계 기간 진행 전 또는 진행 중":!r.values?"조회 실패":"방문 확인 "+r.covered+"일"}</small></div>)}
      <p>{complete ? difference(before.values,after.values) : "양쪽 기간 모두 매일 비회원 방문이 확인되면 증감을 표시합니다."}</p>
      <small>도입 당일 제외 · 도입 후에는 A와 B 모두 포함됩니다. 실험 효과는 위 A/B 표에서 비교하세요.</small>
    </> : <small>위에서 실제 배포일을 선택하세요. 도입 전후 모두 비회원 방문 후 가입한 사용자로 비교합니다.</small>}
  </>;
}

export function SignupAnalysis({token}:{token:string}) {
  const [open,setOpen]=useState(false);
  const [days,setDays]=useState(14);
  const [launch,setLaunch]=useState("");
  const [refresh,setRefresh]=useState(0);
  const [result,setResult]=useState<{query:string;data:SignupReport|null}>();
  const query=new URLSearchParams({signup:"1",days:String(days),launch,refresh:String(refresh)}).toString();
  useEffect(()=>{
    if (!open) return;
    const controller=new AbortController();
    async function load() {
      try {
        const response=await fetch("/api/admin?"+query,{headers:{Authorization:"Bearer "+token},
          signal:controller.signal,cache:"no-store"});
        if (!response.ok) throw Error();
        const data:SignupReport=await response.json();
        if (!controller.signal.aborted) setResult({query,data});
      } catch {
        if (!controller.signal.aborted) setResult({query,data:null});
      }
    }
    void load();
    return ()=>controller.abort();
  },[token,query,open]);
  return <section className="ops-ga signup-analysis">
    <div className="ops-bar"><h2>회원가입 전환 분석</h2>
      <button aria-expanded={open} onClick={()=>setOpen(!open)}>{open?"접기 −":"퍼널 및 A/B 테스트 보기 +"}</button>
    </div>
    {open && <>
      <div className="ops-bar">
        <div className="ops-tabs" role="group" aria-label="가입 분석 기간">
          {[7,14,30].map(n=><button key={n} aria-pressed={days===n} onClick={()=>setDays(n)}>{n}일</button>)}
        </div>
        <form onSubmit={e=>{
          e.preventDefault();
          setLaunch(String(new FormData(e.currentTarget).get("launch")||""));
          setRefresh(v=>v+1);
        }}>
          <label>UX 도입일 <input type="date" name="launch" defaultValue={launch} max={new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Seoul"})}/></label>
          <button>조회 ↻</button>
        </form>
      </div>
      {result?.query!==query ? <p role="status">GA4 가입 경로를 조회하고 있습니다…</p> :
        result.data ? <Results data={result.data}/> : <p role="alert">GA4 퍼널을 불러오지 못했습니다. 연결과 조회 한도를 확인하세요.</p>}
    </>}
  </section>;
}
