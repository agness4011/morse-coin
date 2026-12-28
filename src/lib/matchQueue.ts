import type { Conversation, Match } from "./duel";
import { useSyncExternalStore } from "react";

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
  } catch { fallback[mode]=next??undefined; }
  window.dispatchEvent(new Event("match-queue"));
}
