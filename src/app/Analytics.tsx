"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { useMembership } from "@/lib/study";
import { latestVersion } from "@/lib/releases";
import { hanmadiArrival } from "@/lib/hanmadi";
import { versionEvent } from "@/lib/versionFunnels";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { audienceContext, canMeasure, exclusionKey, gtag, pageGroup, track } from "@/lib/analytics";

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
  const lastPage=useRef<string|null>(null);
  const exposed=useRef(false);
  const context=audienceContext();
  useLayoutEffect(()=>{
    if(!enabled || member===undefined || !canMeasure()) return;
    const next=audienceContext();
    if (!next) return;
    // ga-init sends the first page_view after send_page_view is turned off.
    if (lastPage.current===null) {
      lastPage.current=pathname;
      return;
    }
    gtag("set",next);
    if (lastPage.current!==pathname) {
      lastPage.current=pathname;
      track("page_view");
    }
  },[member,group,pathname,enabled]);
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
  const firstView=context?{...context,page_group:pageGroup(pathname)}:null;
  const arrival=enabled && firstView ? hanmadiArrival(
    window.location.search,document.referrer,
    (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type,
  ) : null;
  return enabled && context && firstView ?
    <Script id="ga-init" strategy="afterInteractive">{`
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
      gtag("set", "send_page_view", false);
      gtag("set", ${JSON.stringify(context)});
      gtag("js", new Date());
      gtag("config", ${JSON.stringify(gaId)}, ${JSON.stringify({send_page_view:false,...context})});
      var view = ${JSON.stringify(firstView)};
      view.page_title = document.title;
      view.page_location = location.href;
      gtag("event", "page_view", view);
      var arrival = ${JSON.stringify(arrival)};
      if (arrival) gtag("event", "hanmadi_arrival", {...view, detection_method: arrival});
      gtag("event", ${JSON.stringify(versionEvent(latestVersion,"page_view"))}, view);
      if (!document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) {
        var tag = document.createElement("script");
        tag.async = true;
        tag.src = "https://www.googletagmanager.com/gtag/js?id=" + ${JSON.stringify(gaId)};
        document.head.appendChild(tag);
      }
    `}</Script> : null;
}
