"use client";

import { useEffect, useSyncExternalStore } from "react";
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
  return enabled ? <GoogleAnalytics gaId={gaId}/> : null;
}
