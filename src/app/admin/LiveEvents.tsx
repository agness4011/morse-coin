"use client";

import { useEffect, useState } from "react";
import type { LiveReport } from "../api/admin/liveEvents";

export function useLiveEvents(token:string,refresh:number) {
  const [state,setState]=useState<{token:string;data?:LiveReport;failed:boolean}>();
  useEffect(()=>{
    if (!token) return;
    const controller=new AbortController();
    let busy=false;
    async function load() {
      if (document.hidden || busy) return;
      busy=true;
      try {
        const response=await fetch("/api/admin?events=live",{
          headers:{Authorization:"Bearer "+token},cache:"no-store",
          signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10000)]),
        });
        if (!response.ok) throw Error();
        const result:LiveReport=await response.json();
        if (!controller.signal.aborted) setState({token,data:result,failed:false});
      } catch {
        if (!controller.signal.aborted) setState(previous=>({
          token,data:previous?.token===token?previous.data:undefined,failed:true,
        }));
      } finally { busy=false; }
    }
    void load();
    const timer=setInterval(load,10000);
    document.addEventListener("visibilitychange",load);
    return ()=>{
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange",load);
    };
  },[token,refresh]);
  return {data:state?.token===token?state.data:undefined,failed:state?.token===token && state.failed};
}

export type LiveState=ReturnType<typeof useLiveEvents>;

const count=(value?:number)=>value?.toLocaleString("ko-KR")??"—";
const rate=(part:number,total:number)=>total?(100*part/total).toFixed(1)+"%":"—";

export function LiveAIRates({data,minutes=30}:{data?:LiveReport;minutes?:5|30}) {
  const activity=data?.activity[minutes];
  const {wins=0,losses=0}=activity??{};
  return <div className="ops-stats">
    {(["duel","chat"] as const).map(mode=>{
      const v=activity?.[mode];
      const total=v?v.ai+v.human:0;
      return <div key={mode}>{mode==="duel"?"대결":"채팅"} AI 연결 비중
        <b>{v?rate(v.ai,total):"—"}</b><small>{v?`AI ${count(v.ai)} / 전체 ${count(total)}건`:"조회 중"}</small>
      </div>;
    })}
    <div>AI 상대 승률<b>{rate(wins,wins+losses)}</b><small>{count(activity?.wins)}승</small></div>
    <div>AI 상대 패배율<b>{rate(losses,wins+losses)}</b><small>{count(activity?.losses)}패</small></div>
  </div>;
}

export function LiveMatches({data,failed}:LiveState) {
  const [minutes,setMinutes]=useState<5|30>(30);
  return <section className="ops-ga live-matches" aria-label="실시간 대결과 채팅">
    <div className="ops-bar">
      <h2>실시간 대결 · 채팅</h2>
      <div className="ops-tabs" role="group" aria-label="매칭 집계 기간">
        {([5,30] as const).map(value=><button key={value} aria-pressed={minutes===value}
          onClick={()=>setMinutes(value)}>최근 {value}분</button>)}
      </div>
      <small>GA4 · 10초 갱신 {data && "· 마지막 조회 "+new Date(data.time).toLocaleTimeString("ko-KR")}</small>
    </div>
    {failed && <p role="status">실시간 조회 실패 · {data && "마지막 조회값을 표시합니다. "}자동으로 다시 시도합니다.</p>}
    <LiveAIRates data={data} minutes={minutes}/>
    <div className="grid grid-cols-1 gap-x-8 lg:grid-cols-2">
      {(["duel","chat"] as const).map(mode=>{
        const values=data?.activity[minutes][mode];
        const duel=mode==="duel";
        return <table key={mode}>
          <caption>{duel?"1:1 대결":"랜덤 채팅"}</caption>
          <thead><tr><th>행동</th><th>전체</th><th>사람</th><th>AI</th></tr></thead>
          <tbody>
            <tr><th scope="row">매칭 신청</th><td>{count(values?.starts)}</td><td colSpan={2}/></tr>
            <tr><th scope="row">상대 연결</th>
              <td className="text-brass">{count(values && values.human+values.ai)}</td>
              <td>{count(values?.human)}</td><td>{count(values?.ai)}</td></tr>
            <tr><th scope="row">{duel?"대결 완료":"메시지 전송"}</th>
              <td>{count(values && values.humanActions+values.aiActions)}</td>
              <td>{count(values?.humanActions)}</td><td>{count(values?.aiActions)}</td></tr>
            <tr><th scope="row">대기 취소</th><td>{count(values?.cancels)}</td><td colSpan={2}/></tr>
          </tbody>
        </table>;
      })}
    </div>
    <small>승패는 결과가 기록된 AI 대결의 사용자 기준입니다. 참여자별 이벤트로 사람 간 매칭은 양쪽에서 집계될 수 있으며 GA4 반영에는 지연이 있을 수 있습니다. 채팅 내용은 수집하지 않습니다.</small>
  </section>;
}
