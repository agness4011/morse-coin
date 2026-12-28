"use client";

import { useEffect, useState } from "react";
import type { LiveSignupReport, SignupReport } from "../api/admin/signup";

const labels={home_progress:"홈 진도",lesson_result:"레슨 결과",record_preview:"내 기록",coin_save:"동전 저장"};
const launchKey="morse-coin.admin.signup-launch";
const today=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Seoul"});
function savedLaunch() {
  try {
    const value=localStorage.getItem(launchKey);
    return value && /^20\d\d-\d\d-\d\d$/.test(value) && value<=today() ? value : "";
  } catch { return ""; }
}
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

function SourceRanking({items}:{items:SignupReport["breakdown"]}) {
  const [base,setBase]=useState<0|1>(1);
  const score=(v:number[]|null)=>rate(v?.[2],v?.[base]);
  const sorted=[...items].sort((x,y)=>(score(y.values)??-1)-(score(x.values)??-1));
  return <>
    <div className="ops-bar">
      <h3>가입 유도 위치별 순위</h3>
      <div className="ops-tabs" role="group" aria-label="가입률 계산 기준">
        <button aria-pressed={base===0} onClick={()=>setBase(0)}>노출 대비</button>
        <button aria-pressed={base===1} onClick={()=>setBase(1)}>클릭 대비</button>
      </div>
    </div>
    <table aria-label="가입 유도 위치별 사용자 수와 전환율">
      <thead><tr><th>위치</th><th>노출</th><th>클릭</th><th>가입</th><th>가입률</th></tr></thead>
      <tbody>{sorted.map(({source,values:v})=>{
        const value=score(v);
        const rank=value===null ? null : sorted.findIndex(item=>score(item.values)===value)+1;
        return <tr key={source}><th scope="row">{rank && <span className="text-brass">{rank}. </span>}{labels[source]}</th>
          <td>{count(v?.[0])}</td><td>{count(v?.[1])}</td><td>{count(v?.[2])}</td><td>{percent(value)}</td></tr>;
      })}</tbody>
    </table>
    <small>동전 저장은 비회원 미리보기의 저장 아이콘입니다. 한 사용자가 여러 위치에 포함될 수 있습니다.</small>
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
    <div className="ops-grid">
      <Funnel title="가입 폼 상세" steps={["폼 열기","입력 시작","가입 버튼 클릭","검증 통과","가입 완료"]} values={data.journey}/>
      <div>
        <h3>입력 항목별 활성 사용자</h3>
        {!data.details ? <small>GA4 조회 실패</small> : <>
          <table className="w-full text-right">
            <thead><tr><th className="text-left">항목</th><th>완료</th><th>검증 오류</th><th>마지막 입력 후 이탈</th></tr></thead>
            <tbody>{Object.entries({username:"아이디",password:"비밀번호",nick:"닉네임",country:"나라 변경"}).map(([key,label])=>
              <tr key={key}><th className="text-left">{label}</th>
                {["signup_field_complete_","signup_validation_error_","signup_form_abandon_"].map(prefix=>
                  <td key={prefix}>{count(data.details?.[prefix+key])}</td>)}
              </tr>)}</tbody>
          </table>
          <p>전체 이탈 {count(data.details.signup_form_abandon)}명 · 입력 전 이탈 {count(data.details.signup_form_abandon_none)}명</p>
          <p>검증 오류 {count(data.details.signup_validation_error)}명 · API 오류 {count(data.details.signup_api_error)}명 · 비밀번호 표시 전환 {count(data.details.signup_password_toggle)}명</p>
          <small>상세 추적 도입 이후의 데이터입니다. 항목별 중복이 가능하며 이탈은 마지막으로 수정한 항목 기준입니다.</small>
        </>}
      </div>
    </div>
    <SourceRanking items={breakdown}/>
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

function LiveSignup({token}:{token:string}) {
  const [data,setData]=useState<LiveSignupReport>();
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    let busy=false;
    async function load() {
      if (document.hidden || busy) return;
      busy=true;
      try {
        const response=await fetch("/api/admin?signup=live",{
          headers:{Authorization:"Bearer "+token},cache:"no-store",
          signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10000)]),
        });
        if (!response.ok) throw Error();
        const result:LiveSignupReport=await response.json();
        if (!controller.signal.aborted) {
          setData(result);
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally { busy=false; }
    }
    void load();
    const timer=setInterval(load,30000);
    document.addEventListener("visibilitychange",load);
    return ()=>{
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange",load);
    };
  },[token]);
  return <div className="pb-6">
    <div className="ops-bar">
      <h3>실시간 가입 · 최근 30분</h3>
      <small>30초마다 조회 {data && "· 마지막 조회 "+new Date(data.time).toLocaleTimeString("ko-KR")}</small>
    </div>
    <div className="ops-stats">
      <div>가입 폼 열기<b>{count(data?.views)}</b></div>
      <div>입력 시작<b>{count(data?.starts)}</b></div>
      <div>가입 요청<b>{count(data?.submitted)}</b><small>버튼 클릭 {count(data?.clicks)}건</small></div>
      <div>가입 완료<b className="text-brass">{count(data?.completed)}</b></div>
    </div>
    <small>GA4 이벤트 건수로, 반복 행동이 포함되며 반영이 지연될 수 있습니다.</small>
    {failed && <p role="status">실시간 조회 실패 · {data && "마지막 조회값을 표시합니다. "}자동으로 다시 시도합니다.</p>}
  </div>;
}

export function SignupAnalysis({token}:{token:string}) {
  const [open,setOpen]=useState(false);
  const [days,setDays]=useState(14);
  const [launch,setLaunch]=useState(savedLaunch);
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
    <h2><button className="signup-toggle" aria-expanded={open} onClick={()=>setOpen(!open)}>
      회원가입 전환 분석 <small>{open?"접기 −":"가입 퍼널 · UX 전후 · A/B 테스트 ＋"}</small>
    </button></h2>
    <LiveSignup key={token} token={token}/>
    {open && <>
      <div className="ops-bar">
        <div className="ops-tabs" role="group" aria-label="가입 분석 기간">
          {[7,14,30].map(n=><button key={n} aria-pressed={days===n} onClick={()=>setDays(n)}>{n}일</button>)}
        </div>
        <form onSubmit={e=>{
          e.preventDefault();
          const date=String(new FormData(e.currentTarget).get("launch")||"");
          setLaunch(date);
          try { localStorage.setItem(launchKey,date); } catch { /* Use this session only. */ }
          setRefresh(v=>v+1);
        }}>
          <label>UX 도입일 <input type="date" name="launch" defaultValue={launch} min="2000-01-01" max={today()}/></label>
          <button>조회 ↻</button>
        </form>
      </div>
      {result?.query!==query ? <p role="status">GA4 가입 경로를 조회하고 있습니다…</p> :
        result.data ? <Results data={result.data}/> : <p role="alert">GA4 퍼널을 불러오지 못했습니다. 연결과 조회 한도를 확인하세요.</p>}
    </>}
  </section>;
}
