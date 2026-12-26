"use client";

import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";
import { useMembership } from "@/lib/study";
import { GoogleAnalytics } from "@next/third-parties/google";
import { canMeasure, exclusionKey } from "@/lib/analytics";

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
  const member=useMembership(s=>s.member);
  useLayoutEffect(()=>{
    if(!enabled || member===undefined) return;
    // Queue before the initial automatic page_view. Do not send another config event.
    const w=window as Window & {dataLayer?:unknown[]};
    w.dataLayer ??= [];
    function queue(...args:unknown[]) {
      // eslint-disable-next-line prefer-rest-params -- gtag reads Arguments objects from the data layer.
      if(args.length) w.dataLayer?.push(arguments);
    }
    queue("set",{content_group:member?"member":"guest"});
  },[member,enabled]);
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
  return enabled && member!==undefined ? <GoogleAnalytics gaId={gaId}/> : null;
}
