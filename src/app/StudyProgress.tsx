"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import { track, type PromptSource } from "@/lib/analytics";
import { localDay, studyStreak, useStudy, useMembership } from "@/lib/study";
import type { AccountHandle } from "./Account";
import { useLanguage } from "./Language";

export function useToday() {
  const [today,setToday]=useState("");
  useEffect(()=>{
    const refresh=()=>setToday(localDay());
    refresh();
    const timer=setInterval(refresh,60000);
    window.addEventListener("focus",refresh);
    return ()=>{
      clearInterval(timer);
      window.removeEventListener("focus",refresh);
    };
  },[]);
  return today;
}

export function useImpression<T extends HTMLElement=HTMLDivElement>(key:string, send:()=>void) {
  const ref=useRef<T>(null);
  const seen=useRef("");
  const report=useEffectEvent(send);
  useEffect(()=>{
    if (!ref.current || seen.current===key || !window.IntersectionObserver) return;
    const observer=new IntersectionObserver(entries=>{
      if (entries.some(entry=>entry.isIntersecting) && seen.current!==key) {
        seen.current=key;
        report();
        observer.disconnect();
      }
    });
    observer.observe(ref.current);
    return ()=>observer.disconnect();
  },[key]);
  return ref;
}

export function Streak({location}:{location:"home"|"activity"|"record"}) {
  const {t}=useLanguage();
  const activity=useStudy(s=>s.activity);
  const today=useToday();
  const days=today ? studyStreak(activity,today) : 0;
  const done=!!activity[today];
  const ref=useImpression(today+":"+days,()=>track("streak_view",{streak_location:location,streak_days:days}));
  if (!today || (!days && location!=="home")) return null;
  return <div ref={ref} className="study-actions">
    {days>0 && <strong>{t(done ? "auth.streak" : "auth.previousStreak",{days})}</strong>}
    {location==="home" && <Link href="/lesson" onClick={()=>track("streak_continue_click",{streak_days:days})}>
      {t(!days ? "auth.startLesson" : done ? "auth.practiceMore" : "auth.continue")} ↗
    </Link>}
  </div>;
}

export function GuestPrompt({source,onJoin,onPreview}:{
  source:Exclude<PromptSource,"coin_save">;
  onJoin:()=>void;
  onPreview?:()=>void;
}) {
  const {t}=useLanguage();
  const ref=useImpression(source,()=>track("login_prompt_view",{prompt_source:source}));
  return <>
    {source==="home_progress" && <div className="mt-4 text-sm">{t("auth.keepSignal")}</div>}
    <div className="study-actions" ref={ref}>
      {onPreview && <button type="button" onClick={onPreview}>{t("auth.preview")}</button>}
      <button type="button" onClick={onJoin}>
        {t(source==="home_progress" ? "auth.finishCoin" : "auth.saveProgress")} ↗
      </button>
    </div>
  </>;
}

export function StudyProgress({source,account}:{source:"home_progress"|"lesson_result";account:RefObject<AccountHandle|null>}) {
  const {ready,profile}=useStudy();
  const group=useMembership(s=>s.group);
  if (!ready) return null;
  if (profile) return source==="home_progress" ? <Streak location="home"/> : null;
  if (group!=="B") return null;
  return <>
    {source==="home_progress" && <Streak location="home"/>}
    <GuestPrompt source={source} onJoin={()=>account.current?.join(source)}
      onPreview={()=>account.current?.preview(source)}/>
  </>;
}
