"use client";

import { useLanguage } from "./Language";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { track } from "@/lib/analytics";
import type { Difficulty } from "@/lib/duel";

function subscribe(onLoad:()=>void) {
  window.addEventListener("load",onLoad);
  return ()=>window.removeEventListener("load",onLoad);
}

export function InitialLoading() {
  const ready=useSyncExternalStore(subscribe,()=>document.readyState==="complete",()=>false);
  return ready ? null : <LoadingOverlay/>;
}

export function MatchWait({difficulty,busy,onLeave,children}:{difficulty?:Difficulty;busy:boolean;onLeave:()=>void;children:ReactNode}) {
  const {t}=useLanguage();
  const [delayed,setDelayed]=useState(false);
  const [refreshing,setRefreshing]=useState(false);
  const pending=useRef<number|null>(null);

  useEffect(()=>{
    function showPrompt() {
      if (document.hidden) {
        document.addEventListener("visibilitychange",showPrompt,{once:true});
        return;
      }
      setDelayed(true);
      track("match_wait_prompt",difficulty ? {difficulty} : {});
    }
    const timer=window.setTimeout(showPrompt,20_000);
    return ()=>{
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange",showPrompt);
      if (pending.current!==null) window.clearTimeout(pending.current);
      pending.current=null;
    };
  },[difficulty]);

  function refresh() {
    if (pending.current!==null) return;
    setRefreshing(true);
    function reload() {
      if (pending.current===null) return;
      window.clearTimeout(pending.current);
      pending.current=null;
      window.location.reload();
    }
    // Continue even when an analytics blocker suppresses the callback.
    pending.current=window.setTimeout(reload,700);
    track("match_wait_refresh",difficulty ? {difficulty} : {},reload);
  }

  return <>
    <div className="match-search">
      {difficulty && <small>{t({easy:"난이도 하",medium:"난이도 중",hard:"난이도 상"}[difficulty])}</small>}
      <h1 className="match-search-title" aria-live="polite">
        {delayed ? t("매칭이 지연되고 있어요") : t("상대를 찾고 있어요")}
        <SosSignal/>
      </h1>
    </div>
    {delayed ? <>
      <p>{t("계속 상대를 찾고 있어요. 연결 상태를 다시 확인하려면 새로고침해 주세요.")}</p>
      <div className="match-actions">
        <button type="button" className="match-action primary" disabled={busy || refreshing} onClick={refresh}>{t("새로고침")}</button>
        <button type="button" className="match-action" disabled={busy || refreshing} onClick={onLeave}>{t("나가기")}</button>
      </div>
      <p className="match-invite">
        {t("모스부호 덕후들에게 모스 코인을 추천해 주세요!")}<br/>
        {t("함께하는 사람이 많을수록 더 빨리 상대를 만날 수 있어요.")}
      </p>
    </> : children}
  </>;
}

export function SosSignal() {
  return <span aria-hidden="true" className="sos-signal">
    {[..."...---..."].map((mark,i)=><i key={i} className={mark==="-"?"dash":"dot"}/>)}
  </span>;
}

export function LoadingOverlay() {
  const {t}=useLanguage();
  return <div className="loading-overlay" role="status" aria-label={t("페이지 로딩 중")}>
    <SosSignal/>
  </div>;
}
