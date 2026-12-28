"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { conversation, duel, roomUpdates } from "@/lib/duel";
import { queuedRoom, recordQueue, useQueue, type Mode } from "@/lib/matchQueue";
import { track } from "@/lib/analytics";
import { useLanguage } from "./Language";

function visibility(notify:()=>void) {
  document.addEventListener("visibilitychange",notify);
  return ()=>document.removeEventListener("visibilitychange",notify);
}

function Search({mode}:{mode:Mode}) {
  const {t}=useLanguage();
  const path=usePathname();
  const hidden=useSyncExternalStore(visibility,()=>document.hidden,()=>false);
  const entry=useQueue(mode);
  const here=path==="/"+mode;
  const away=!here || hidden;
  const matched=entry?.startsWith("live:");

  useEffect(()=>{
    if (!entry || !away) return;
    if (matched) {
      // Don't keep an unattended live session alive indefinitely.
      const expires=Number(entry.split(":")[1])+(mode==="duel"?25000:30000);
      const timer=setTimeout(()=>{
        if (queuedRoom(mode)===entry) recordQueue(mode,{phase:"idle",room:null});
      },Math.max(0,expires-Date.now()));
      return ()=>clearTimeout(timer);
    }
    let closed=false;
    // The room page already owns its realtime channel when its tab is hidden.
    const updates=roomUpdates(here?null:entry,async()=>{
      const result=mode==="duel" ? await duel("status") : await conversation("status",entry);
      if (closed || queuedRoom(mode)!==entry) return true;
      if ("error" in result || ("feedback" in result && result.feedback)) return false;
      recordQueue(mode,result,true);
      if (result.phase==="live") {
        if ("difficulty" in result && result.difficulty) track("duel_match",{difficulty:result.difficulty});
        else if (mode==="chat") track("chat_match");
      }
      return true;
    },()=>document.hidden?8000:4000,true,true);
    return ()=>{closed=true;updates.close();};
  },[entry,mode,away,matched,here]);

  if (!entry || here) return null;
  return <Link href={"/"+mode} className="match-notice" data-live={!!matched}>
    <span>{t(mode==="duel"?"1:1 대결":"랜덤 채팅")} · {t(matched?"상대가 연결됐어요":"매칭 중")}</span>
    <strong>{t(matched?"입장하기":"대기실")} →</strong>
  </Link>;
}

export function MatchNotice() {
  return <div className="match-notices" aria-live="polite">
    <Search mode="duel"/>
    <Search mode="chat"/>
  </div>;
}
