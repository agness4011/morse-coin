"use client";

import { useLanguage } from "./Language";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { track } from "@/lib/analytics";
import { logger } from "@sentry/nextjs";
import type { Difficulty } from "@/lib/duel";
import { Button } from "@/components/ui";
import Link from "next/link";

function subscribe(onLoad:()=>void) {
  window.addEventListener("load",onLoad);
  return ()=>window.removeEventListener("load",onLoad);
}

export function InitialLoading() {
  const ready=useSyncExternalStore(subscribe,()=>document.readyState==="complete",()=>false);
  return ready ? null : <LoadingOverlay/>;
}

export function MatchWait({difficulty,busy,onLeave,onQuick,children}:{difficulty?:Difficulty;busy:boolean;onLeave:()=>void;onQuick?:()=>void;children:ReactNode}) {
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
      logger.warn("Match wait exceeded 20 seconds",difficulty ? {mode:"duel",difficulty} : {mode:"chat"});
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
      {difficulty && <small>{t({quick:"빠른 매칭",easy:"난이도 하",medium:"난이도 중",hard:"난이도 상"}[difficulty])}</small>}
      <h1 className="match-search-title" aria-live="polite">
        {delayed ? t("매칭이 지연되고 있어요") : t("상대를 찾고 있어요")}
        <SosSignal/>
      </h1>
    </div>
    <div className="my-5">
      <p>{t("모스 부호를 연습하면서 기다려 보세요. 상대가 연결되면 알려드릴게요.")}</p>
      <div className="flex flex-wrap gap-x-6">
        <Link className="inline-flex min-h-11 items-center text-brass" href="/lesson">{t("레슨")} →</Link>
        <Link className="inline-flex min-h-11 items-center text-brass" href="/practice">{t("입력 연습")} →</Link>
        <Link className="inline-flex min-h-11 items-center text-brass" href="/">{t("홈")} →</Link>
      </div>
    </div>
    {onQuick && difficulty!=="quick" && <Button type="button" size="match" variant="primary" className="quick-match"
      disabled={busy || refreshing} onClick={onQuick}>{t("모든 난이도로 빠른 매칭")}</Button>}
    {delayed ? <>
      <p>{t("계속 상대를 찾고 있어요. 연결 상태를 다시 확인하려면 새로고침해 주세요.")}</p>
      <div className="match-actions flex gap-2.5">
        <Button type="button" variant="primary" size="match" disabled={busy || refreshing} onClick={refresh}>{t("새로고침")}</Button>
        <Button type="button" size="match" disabled={busy || refreshing} onClick={onLeave}>{t("나가기")}</Button>
      </div>
      <MatchInvite/>
    </> : children}
  </>;
}

function MatchInvite() {
  const {t}=useLanguage();
  const [status,setStatus]=useState<"idle"|"copied"|"manual">("idle");
  const url="https://morse-coin.vercel.app/";
  useEffect(()=>{
    if (status!=="copied") return;
    const timer=window.setTimeout(()=>setStatus("idle"),2000);
    return ()=>window.clearTimeout(timer);
  },[status]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }

  return <div className="match-invite my-3 flex flex-col items-start text-left text-[13px]">
    <p>
      {t("모스부호 덕후들에게 모스 코인을 추천해 주세요!")}<br/>
      {t("함께하는 사람이 많을수록 더 빨리 상대를 만날 수 있어요.")}
    </p>
    <div aria-live="polite">
      {status==="manual" ? <label>{t("주소를 직접 복사해 주세요.")}
        <input readOnly value={url} onFocus={e=>e.currentTarget.select()}/>
      </label> : <button type="button" onClick={copyLink} title={t("링크 복사")}
        aria-label={status==="copied"?t("복사 완료"):t("링크 복사")}>
        {status==="copied"?t("복사 완료"):"morse-coin.vercel.app"}
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
          <rect x="8" y="8" width="13" height="13" rx="2"/>
          <path d="M16 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h1"/>
        </svg>
      </button>}
    </div>
  </div>;
}

export function SosSignal() {
  return <span aria-hidden="true" className="sos-signal">
    {[..."...---..."].map((mark,i)=><i key={i} className={mark==="-"?"dash":"dot"}/>)}
  </span>;
}

export function LoadingOverlay() {
  const {t}=useLanguage();
  return <div className="loading-overlay fixed inset-0 z-100 grid place-items-center bg-paper text-ink text-[clamp(5px,0.65vw,9px)]" role="status" aria-label={t("페이지 로딩 중")}>
    <SosSignal/>
  </div>;
}
