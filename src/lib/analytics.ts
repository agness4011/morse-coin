import { sendGAEvent } from "@next/third-parties/google";
import type { Difficulty } from "./duel";

export const exclusionKey = "morse-coin.analytics-off";
export const exclusionPath = "/analytics-off";

export function canMeasure() {
  if (typeof window === "undefined") return false;
  const {hostname,pathname}=window.location;
  if (pathname==="/admin" || pathname===exclusionPath || /^(localhost|.*\.localhost|127\..*|0\.0\.0\.0|\[::1\])$/.test(hostname)) return false;
  try { return localStorage.getItem(exclusionKey)!=="1"; }
  catch { return false; }
}

type Mode = {difficulty:Difficulty};
type Release = {release_version:string};
type Events = {
  updates_open:Release;
  updates_feature_click:Release & {feature_name:"glossary"|"abbreviation_practice"|"morse_converter"};
  updates_contact_click:Release;
  match_wait_prompt:Partial<Mode>;
  match_wait_refresh:Partial<Mode>;
  coin_click:{letter:string;control:"wordmark"|"coin"|"alphabet"|"next"|"previous"|"replay"};
  lesson_start:{lesson_level:number;wpm:number};
  lesson_submit:{lesson_level:number;wpm:number;accuracy:number};
  practice_start:{practice_mode:"random"|"review"|"retry"|"abbreviation"};
  practice_complete:{accuracy:number};
  duel_start:Mode;
  duel_match:Mode;
  duel_cancel:Mode;
  duel_complete:Mode & {outcome:"win"|"loss"};
  guide_section:{guide_section:"glossary"|"licensing"|"history"};
  guide_country:{guide_region:string};
  feedback_submit:{feedback_type:"issue"|"suggestion"};
};
type SimpleEvent = "coin_download"|"cw_settings_open"|"lesson_replay"|"practice_hint"
  |"chat_start"|"chat_match"|"chat_cancel"|"chat_send"|"chat_play"|"chat_preview"
  |"sign_up"|"login"|"guide_listen"|"guide_search"|"contact_click"|"creator_message_play";

// Only predefined, non-content parameters. Never forward form or chat values.
export function track(name:SimpleEvent):void;
export function track<K extends keyof Events>(name:K,params:Events[K]):void;
export function track(name:"match_wait_refresh",params:Partial<Mode>,onSent:()=>void):void;
export function track(name:string,params:Record<string,string|number>={},onSent?:()=>void) {
  if (process.env.NODE_ENV!=="production" || !canMeasure() || !("dataLayer" in window)) return onSent?.();
  const group=window.location.pathname.split("/")[1] || "home";
  const page_group=["home","lesson","practice","duel","chat","guide","coin"].includes(group)?group:"other";
  sendGAEvent("event",name,{page_group,...params,...(onSent && {event_callback:onSent})});
}
