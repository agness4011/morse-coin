"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { canMeasure, exclusionKey } from "@/lib/analytics";
import { browserCookie, visitorPages } from "@/lib/presence";
import { useMembership } from "@/lib/study";

function hasSession() {
  return document.cookie.split("; ").some(value=>value.startsWith(browserCookie+"="));
}

export function Presence() {
  const path=usePathname();
  const member=useMembership(s=>s.member);
  const navigate=useRef<(path:string)=>void>(()=>{});
  useEffect(()=>{
    if (!crypto.randomUUID) return;
    let page="";
    const tab=crypto.randomUUID();
    let revision=0, active=false, disposed=false;
    function send(current:string|null,focus=false) {
      if (!hasSession()) return;
      active=current!==null;
      void fetch("/api/presence",{
        method:"POST",keepalive:true,headers:{"Content-Type":"application/json"},
        body:JSON.stringify({tab,revision:++revision,page:current,focus,member:useMembership.getState().member}),
        signal:AbortSignal.timeout(8000),
      }).catch(()=>{ /* The next heartbeat retries. */ });
    }
    function leave(){ if (active) send(null); }
    function select(){
      if (disposed || !page || document.hidden || !canMeasure()) return leave();
      if (!hasSession()) document.cookie=browserCookie+"="+crypto.randomUUID()+"; Path=/; SameSite=Strict; Secure";
      send(page,true);
    }
    function update(){
      if (!page || document.hidden || !canMeasure()) return leave();
      if (hasSession() || !navigator.locks) select();
      else void navigator.locks.request(browserCookie,select);
    }
    navigate.current=(path)=>{
      const next=path.startsWith("/coin/")?"/coin":path;
      page=visitorPages.includes(next)?next:"";
      update();
    };
    function storage(event:StorageEvent){ if(event.key===exclusionKey) update(); }
    const timer=setInterval(()=>{
      if(!page || document.hidden || !canMeasure()) leave();
      else if(!active || !hasSession()) update();
      else send(page);
    },15000);
    document.addEventListener("visibilitychange",update);
    window.addEventListener("focus",update);
    window.addEventListener("pageshow",update);
    window.addEventListener("pagehide",leave);
    window.addEventListener("storage",storage);
    return ()=>{
      disposed=true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange",update);
      window.removeEventListener("focus",update);
      window.removeEventListener("pageshow",update);
      window.removeEventListener("pagehide",leave);
      window.removeEventListener("storage",storage);
      leave();
    };
  },[]);
  useEffect(()=>{if(member!==undefined) navigate.current(path);},[path,member]);
  return null;
}
