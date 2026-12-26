"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { useMembership } from "@/lib/study";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { canMeasure, exclusionKey, gtag, track } from "@/lib/analytics";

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
  const pathname=usePathname();
  const initialized=useRef(false);
  const lastPage=useRef<string|null>(null);
  const exposed=useRef(false);
  useLayoutEffect(()=>{
    if(!enabled || member===undefined || !canMeasure()) return;
    if (!initialized.current) {
      gtag("js",new Date());
      gtag("config",gaId,{send_page_view:false});
      initialized.current=true;
    }
    if (lastPage.current!==pathname) {
      lastPage.current=pathname;
      track("page_view");
    }
  },[member,pathname,gaId,enabled]);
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
  return enabled && member!==undefined ?
    <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive"/> : null;
}
