"use client";

import { useEffect, useState } from "react";
import { releases } from "@/lib/releases";
import { versionFunnels } from "@/lib/versionFunnels";
import { offset, seoulToday } from "@/lib/reportDates";
import type { VersionComparison } from "../api/admin/versions";

type Row=number[]|null;
const count=(n:number)=>n.toLocaleString("ko-KR");
const percent=(n:number)=>n.toFixed(1)+"%";
function rate(row:Row,i:number,base=0) {
  return row?.[base]?100*row[i]/row[base]:null;
}
function delta(a:number|null,b:number|null) {
  if (a===null || b===null) return "—";
  const change=Math.round((b-a)*10)/10;
  return (change>0?"+":"")+change.toFixed(1)+"%p";
}

function Results({data}:{data:VersionComparison}) {
  const [a,b]=data;
  const titles=[a.version??"기준 기간",b.version??"비교 기간"];
  const pair=(i:number)=>[a.rows[i],b.rows[i]];
  const head=(name:string)=><thead><tr><th>{name}</th><th>{titles[0]}</th><th>{titles[1]}</th><th>증감</th></tr></thead>;
  return <>
    <div className="ops-row">
      {data.map(({startDate,endDate,rows},i)=><div key={i}>
        <h3>{titles[i]} · {rows[0]===null?"조회 실패":rows[0][0]?count(rows[0][0])+"명 방문":"방문 기록 없음"}</h3>
        <small>{startDate} ~ {endDate}</small>
      </div>)}
    </div>
    {data.some(side=>side.rows.some(row=>row===null)) && <p role="alert">일부 퍼널을 불러오지 못했습니다. 잠시 후 다시 조회해 주세요.</p>}
    {a.version && data.some(side=>side.rows[0]?.[0]===0) &&
      <p>버전별 기록은 추적 적용 후부터 쌓입니다. 이전 기록은 ‘기간 비교’에서 배포 전후 날짜를 지정해 확인하세요.</p>}
    <h3>최종 전환율</h3>
    <p>각 퍼널의 첫 단계에서 마지막 단계까지 도달한 비율입니다. 아래 숫자는 도달 인원 / 시작 인원입니다.</p>
    <table>{head("퍼널")}<tbody>
      {versionFunnels.map((flow,i)=>{
        const last=flow.steps.length-1;
        const rates=pair(i).map(row=>rate(row,last));
        return <tr key={flow.title}>
          <th scope="row">{flow.title}<small>{flow.labels[last]}</small></th>
          {pair(i).map((row,j)=><td key={j}>{rates[j]===null?"—":<>
            {percent(rates[j])}
            <span className="version-rate" aria-hidden="true"><i style={{width:rates[j]+"%"}}/></span>
          </>}
            {row && row[0]>0 && <small>{count(row[last])} / {count(row[0])}</small>}</td>)}
          <td>{delta(rates[0],rates[1])}</td>
        </tr>;
      })}
    </tbody></table>
    <h3>단계별 전환과 이탈</h3>
    <p>인원 아래에 직전 단계 대비 전환율과 이탈 인원을 표시합니다.</p>
    <div className="grid grid-cols-1 gap-x-8 xl:grid-cols-2">
      {versionFunnels.map((flow,i)=><details key={flow.title}>
        <summary>{flow.title} · {flow.labels[0]} → {flow.labels.at(-1)}</summary>
        <table>{head("단계")}<tbody>
          {flow.labels.map((label,k)=>{
            const rates=pair(i).map(row=>rate(row,k,k-1));
            return <tr key={label}><th scope="row">{label}</th>
              {pair(i).map((row,j)=><td key={j}>
                {row?.[0]?count(row[k])+"명":"—"}
                {row && rates[j]!==null && <small>{percent(rates[j])} · 이탈 {count(row[k-1]-row[k])}명</small>}
              </td>)}
              <td>{delta(rates[0],rates[1])}</td></tr>;
          })}
        </tbody></table>
      </details>)}
    </div>
    <p>전체 이용은 레슨·입력 연습·대결·채팅 중 하나를 두 번 이상 시작한 방문자를 집계합니다. 같은 날의 반복과 다른 기능으로의 이동도 포함합니다. 대결·채팅은 사람과 AI 연결을 모두 포함합니다.</p>
    <p>버전 비교는 GA4의 vf_ 보조 이벤트만, 기간 비교는 기존 이벤트만 사용합니다. GA4 전체 이벤트 수에는 두 종류가 모두 포함됩니다.</p>
    <small>GA4 활성 사용자 기준으로 순서대로 도달한 사람을 퍼널별로 한 번씩 셉니다. 같은 사람도 두 비교 대상에 각각 포함될 수 있습니다. 집계 지연과 소규모 데이터 제한이 적용될 수 있으며, —는 조회 실패 또는 분모가 없는 경우입니다.</small>
  </>;
}

function Controls({token}:{token:string}) {
  const today=seoulToday();
  const [dates,setDates]=useState(false);
  const [query,setQuery]=useState("");
  const [result,setResult]=useState<{data:VersionComparison|null;query:string}>();
  const [error,setError]=useState("");
  useEffect(()=>{
    if (!query) return;
    const controller=new AbortController();
    async function load() {
      let data=null;
      try {
        const response=await fetch("/api/admin?"+query,{
          headers:{Authorization:"Bearer "+token},cache:"no-store",signal:controller.signal,
        });
        if (response.ok) data=await response.json();
      } catch { /* Show the retry state below. */ }
      if (!controller.signal.aborted) setResult({query,data});
    }
    void load();
    return ()=>controller.abort();
  },[query,token]);
  const loading=!!query && result?.query!==query;
  return <>
    <div className="ops-tabs" role="group" aria-label="비교 방식">
      {["버전 비교","기간 비교"].map((label,i)=><button key={label} aria-pressed={dates===!!i}
        onClick={()=>{setDates(!!i);setQuery("");setError("");}}>{label}</button>)}
    </div>
    <p>{dates?"버전 정보가 없는 과거 기록도 비교할 수 있습니다. 두 기간의 시작일과 일수를 지정하세요. 모든 버전이 포함되므로 배포 당일은 피하는 것이 좋습니다.":
      "오늘까지 같은 조회 기간에 각 버전에서 발생한 행동만 비교합니다. v1.1.0 추적 적용 전의 기록은 ‘기간 비교’로 확인하세요."}</p>
    <form key={String(dates)} className="ops-bar" onChange={()=>{setQuery("");setError("");}} onSubmit={e=>{
      e.preventDefault();
      const fields=new FormData(e.currentTarget);
      const [a,b,days]=["a","b","days"].map(name=>String(fields.get(name)));
      if (dates && (offset(a,+days)>b || offset(b,+days-1)>today)) {
        setError("기준 기간이 끝난 뒤 비교 기간이 시작되고, 두 기간 모두 오늘까지 끝나도록 선택해 주세요.");
        return;
      }
      if (!dates && a===b) {setError("서로 다른 버전을 선택해 주세요.");return;}
      setError("");
      setResult(undefined);
      setQuery(new URLSearchParams({versions:"1",mode:dates?"dates":"versions",a,b,days,refresh:String(Date.now())}).toString());
    }}>
      {["a","b"].map((name,i)=><label key={name}>{i?"비교":"기준"}{dates?" 시작일":" 버전"}{" "}
        {dates?<input type="date" name={name} required min="2000-01-01" max={today} defaultValue={offset(today,i?-7:-14)}/>:
          <select name={name} defaultValue={releases[1-i].version}>
            {releases.map(r=><option key={r.version}>{r.version}</option>)}
          </select>}
      </label>)}
      <label>일수 <input name="days" required type="number" min={1} max={90} defaultValue={dates?7:30}/></label>
      <button disabled={loading}>{loading?"조회 중…":"비교하기 ↻"}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {query && result?.query===query && (result.data?<Results data={result.data}/>:<p role="alert">GA4 조회에 실패했습니다. 연결과 조회 한도를 확인한 뒤 다시 시도해 주세요.</p>)}
  </>;
}

export function VersionAnalysis({token}:{token:string}) {
  const [open,setOpen]=useState(false);
  return <section className="ops-ga signup-analysis match-impact version-analysis">
    <h2><button className="signup-toggle" aria-expanded={open} onClick={()=>setOpen(!open)}>
      버전별 전환 퍼널 <small>{open?"접기 −":"전체 · 회원가입 · 학습 · 대결 · 채팅 ＋"}</small>
    </button></h2>
    {open && <Controls token={token}/>}
  </section>;
}
