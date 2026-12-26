"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { useMembership } from "@/lib/study";
import Script from "next/script";
import { audienceContext, canMeasure, exclusionKey, gtag, track } from "@/lib/analytics";

function subscribe(refresh:()=>void) {
  window.addEventListener("storage",refresh);
  window.addEventListener("pageshow",refresh);
  return ()=>{
    window.removeEventListener("storage",refresh);
    window.removeEventListener("pageshow",refresh);
  };
}

export function Analytics({gaId}:{gaId:string}) {
  const enabled=useSyncExternalStore(subscribe,canMeasure,()=>false);
  const {member,group}=useMembership();
  const initialized=useRef(false);
  const exposed=useRef(false);
  const context=audienceContext();
  useLayoutEffect(()=>{
    if(!enabled || member===undefined || !canMeasure()) return;
    const next=audienceContext();
    if (!next) return;
    // The inline tag snippet sends the first config. Later membership changes only update groups.
    if (!initialized.current) {
      initialized.current=true;
      return;
    }
    gtag("set",next);
  },[member,group,enabled]);
  useEffect(()=>{
    if (!enabled || member!==false || !group || exposed.current) return;
    exposed.current=true;
    track(group==="A"?"signup_exposure_a":"signup_exposure_b");
  },[enabled,member,group]);
  useEffect(()=>{
    // Also stop the already-loaded tag in other tabs when opting out.
    function disable() {
      if (!canMeasure()) Reflect.set(window,"ga-disable-"+gaId,true);
    }
    function changed(e:StorageEvent) { if (e.key===exclusionKey) disable(); }
    window.addEventListener("storage",changed);
    window.addEventListener("pageshow",disable);
    return ()=>{
      window.removeEventListener("storage",changed);
      window.removeEventListener("pageshow",disable);
    };
  },[gaId]);
  return enabled && context ?
    <>
      <Script id="ga-init" strategy="afterInteractive">{`
        window.dataLayer = window.dataLayer || [];
        window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
        gtag("js", new Date());
        gtag("config", ${JSON.stringify(gaId)}, ${JSON.stringify(context)});
      `}</Script>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive"/>
    </> : null;
}
