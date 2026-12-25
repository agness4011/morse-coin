"use client";

import { useLanguage } from "./Language";
import { useSyncExternalStore } from "react";

function subscribe(onLoad:()=>void) {
  window.addEventListener("load",onLoad);
  return ()=>window.removeEventListener("load",onLoad);
}

export function InitialLoading() {
  const ready=useSyncExternalStore(subscribe,()=>document.readyState==="complete",()=>false);
  return ready ? null : <LoadingOverlay/>;
}

export function MatchSearchTitle() {
  const {t}=useLanguage();
  return <h1 className="match-search-title" aria-live="polite">
    {t("상대를 찾고 있어요").replace(/…$/, "")}
    <SosSignal/>
  </h1>;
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
