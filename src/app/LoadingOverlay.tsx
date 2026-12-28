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
      {difficulty && <small>{t(({quick:"duel.quick",easy:"duel.easy",medium:"duel.medium",hard:"duel.hard"} as const)[difficulty])}</small>}
      <h1 className="match-search-title" aria-live="polite">
        {delayed ? t("match.delayed") : t("match.searching")}
        <SosSignal/>
      </h1>
    </div>
    <div className="my-5">
      <p>{t("match.study")}</p>
      <div className="flex flex-wrap gap-x-6">
        <Link className="inline-flex min-h-11 items-center text-brass" href="/lesson">{t("nav.lesson")} →</Link>
        <Link className="inline-flex min-h-11 items-center text-brass" href="/practice">{t("nav.practice")} →</Link>
        <Link className="inline-flex min-h-11 items-center text-brass" href="/">{t("nav.home")} →</Link>
      </div>
    </div>
    {onQuick && difficulty!=="quick" && <Button type="button" size="match" variant="primary" className="quick-match"
      disabled={busy || refreshing} onClick={onQuick}>{t("duel.all")}</Button>}
    {delayed ? <>
      <p>{t("match.retry")}</p>
      <div className="match-actions flex gap-2.5">
        <Button type="button" variant="primary" size="match" disabled={busy || refreshing} onClick={refresh}>{t("match.refresh")}</Button>
        <Button type="button" size="match" disabled={busy || refreshing} onClick={onLeave}>{t("duel.exit")}</Button>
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
      {t("match.share")}<br/>
      {t("match.invite")}
    </p>
    <div aria-live="polite">
      {status==="manual" ? <label>{t("match.manual")}
        <input readOnly value={url} onFocus={e=>e.currentTarget.select()}/>
      </label> : <button type="button" onClick={copyLink} title={t("match.copy")}
        aria-label={status==="copied"?t("match.copied"):t("match.copy")}>
        {status==="copied"?t("match.copied"):"morse-coin.vercel.app"}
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
  return <div className="loading-overlay fixed inset-0 z-100 grid place-items-center bg-paper text-ink text-[clamp(5px,0.65vw,9px)]" role="status" aria-label={t("common.loading")}>
    <SosSignal/>
  </div>;
}
