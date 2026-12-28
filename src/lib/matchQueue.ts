import type { Conversation, Match } from "./duel";
import { useEffect, useSyncExternalStore } from "react";

export type Mode="duel"|"chat";
const key=(mode:Mode)=>"morse-coin.queue."+mode;
const fallback:Partial<Record<Mode,string>>={};

export function queuedRoom(mode:Mode) {
  try { return localStorage.getItem(key(mode)); }
  catch { return fallback[mode]??null; }
}

function subscribeQueue(notify:()=>void) {
  window.addEventListener("storage",notify);
  window.addEventListener("match-queue",notify);
  return ()=>{
    window.removeEventListener("storage",notify);
    window.removeEventListener("match-queue",notify);
  };
}

export function useQueue(mode:Mode) {
  return useSyncExternalStore(subscribeQueue,()=>queuedRoom(mode),()=>null);
}

// Share only a room ID and the time of an unanswered match across tabs.
export function recordQueue(mode:Mode,state:Pick<Match|Conversation,"phase"|"room">,away=false) {
  const next=state.phase==="waiting" ? state.room :
    away && state.phase==="live" ? "live:"+Date.now()+":"+state.room : null;
  if (queuedRoom(mode)===next) return;
  try {
    if (next) localStorage.setItem(key(mode),next);
    else localStorage.removeItem(key(mode));
    if (state.phase==="waiting") localStorage.setItem(key(mode)+".since",String(Date.now()));
    else localStorage.removeItem(key(mode)+".since");
  } catch { fallback[mode]=next??undefined; }
  window.dispatchEvent(new Event("match-queue"));
}

// Keep looking for a person while studying. Start practice only in the visible room.
export function usePracticeFallback(mode:Mode,room:string|null|undefined,busy:boolean,
  request:(action:"fallback")=>Promise<unknown>) {
  useEffect(()=>{
    if (!room || busy) return;
    let since=Date.now();
    try { since=Number(localStorage.getItem(key(mode)+".since")) || since; } catch { /* memory only */ }
    let timer:number;
    function schedule(){
      window.clearTimeout(timer);
      if (document.hidden) return;
      timer=window.setTimeout(()=>{
        if (!document.hidden && queuedRoom(mode)===room) void request("fallback");
      },Math.max(500,since+12000-Date.now()));
    }
    schedule();
    document.addEventListener("visibilitychange",schedule);
    return ()=>{
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange",schedule);
    };
  },[mode,room,busy,request]);
}
