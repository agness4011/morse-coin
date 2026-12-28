import { useMembership } from "./study";
import { latestVersion } from "./releases";
import { isFunnelEvent, versionEvent } from "./versionFunnels";
import type { Conversation, Difficulty, Match } from "./duel";

export const exclusionKey = "morse-coin.analytics-off";
export const exclusionPath = "/analytics-off";

export function requestAddress(headerList:Headers) {
  const raw=headerList.get("x-vercel-forwarded-for") || headerList.get("x-forwarded-for") || headerList.get("x-real-ip") || "";
  return raw.split(",")[0]?.trim().replace(/^\[|\]$/g,"") ?? "";
}

export function excludedAddress(address:string) {
  if (!address) return false;
  return (process.env.GA_EXCLUDED_IPS??"").split(",").some(item=>item.trim()===address);
}

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

// gtag.js expects an Arguments object and a global gtag() stub before the tag loads.
export function gtag(...args:unknown[]) {
  const w=window as AnalyticsWindow;
  w.dataLayer??=[];
  w.gtag??=function(){
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer?.push(arguments);
  };
  if (args.length) w.gtag(...args);
}

export function audienceContext() {
  const {member,group}=useMembership.getState();
  if (member===undefined) return;
  return {site_version:latestVersion,content_group:member?"member":"guest",experiment_group:member?"none":group??"none"};
}

export function pageGroup(pathname=typeof window==="undefined"?"":window.location.pathname) {
  const group=pathname.split("/")[1] || "home";
  return ["home","lesson","practice","duel","chat","guide","coin"].includes(group)?group:"other";
}

export function canMeasure() {
  if (typeof window === "undefined") return false;
  const {hostname,pathname}=window.location;
  if (pathname==="/admin" || pathname===exclusionPath || /^(localhost|.*\.localhost|127\..*|0\.0\.0\.0|\[::1\])$/.test(hostname)) return false;
  try { return localStorage.getItem(exclusionKey)!=="1"; }
  catch { return false; }
}

type Mode = {difficulty:Difficulty};
type Release = {release_version:string};
export type PromptSource = "home_progress"|"lesson_result"|"record_preview"|"coin_save";
type Prompt = {prompt_source:PromptSource};
export type SignupField="username"|"password"|"nick"|"country";
type SignupContext={prompt_source:PromptSource|"header"};
type Streak = {streak_days:number};
type Events = {
  signup_form_view:{prompt_source:PromptSource|"header"};
  signup_form_start:SignupContext & {field_name:SignupField};
  signup_field_complete:SignupContext & {field_name:SignupField};
  signup_validation_error:SignupContext & {field_name:SignupField;error_type:"required"|"length"|"format"|"bytes"};
  signup_form_abandon:SignupContext & {last_field:SignupField|"none";abandon_reason:"close"|"login"|"leave"};
  signup_api_error:SignupContext & {error_type:"session"|"rate_limit"|"rejected"|"server"|"network"};
  signup_password_toggle:SignupContext & {toggle_action:"show"|"hide"};
  signup_submit_click:SignupContext;
  signup_form_submit:{prompt_source:PromptSource|"header"};
  login_prompt_view:Prompt;
  login_prompt_click:Prompt;
  signup_conversion:Prompt;
  login_conversion:Prompt;
  record_preview_open:{preview_source:"home_progress"|"lesson_result"|"header"};
  streak_view:Streak & {streak_location:"home"|"activity"|"record"};
  streak_continue_click:Streak;
  streak_extended:Streak;
  updates_open:Release;
  updates_feature_click:Release & {feature_name:"glossary"|"abbreviation_practice"|"morse_converter"|"quick_match"|"bot_match"|"languages"|"station_guide"};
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
  duel_ai_match:Mode;
  duel_ai_complete:Mode & {outcome:"win"|"loss"};
  duel_cancel:Mode;
  duel_complete:Mode & {outcome:"win"|"loss"};
  guide_section:{guide_section:"glossary"|"licensing"|"history"};
  guide_country:{guide_region:string};
  feedback_submit:{feedback_type:"issue"|"suggestion"};
};
type SimpleEvent = "coin_download"|"cw_settings_open"|"lesson_replay"|"practice_hint"
  |"page_view"|"signup_exposure_a"|"signup_exposure_b"
  |"chat_start"|"chat_match"|"chat_ai_match"|"chat_ai_send"|"chat_cancel"|"chat_send"|"chat_play"|"chat_preview"
  |"sign_up"|"login"|"guide_listen"|"guide_search"|"contact_click"|"creator_message_play";

// The room page and background notice can both observe the same transition.
// Distinguish the two seats without persisting names or forwarding IDs to GA.
const reportedRooms=new Set<string>();
export function trackHumanMatch(state:Match|Conversation) {
  const room=state.room;
  if (!room || state.bot || state.phase!=="live") return;
  if (process.env.NODE_ENV!=="production" || !canMeasure() || !audienceContext()) return;
  // Chat supplies a seat. Duel nicknames are unique and stable within the room.
  const seat="side" in state ? "chat:"+state.side : "duel:"+((state.nick??"")<state.opponent?"a":"b");
  const id=seat+":"+room;
  const report=()=>{
    if (reportedRooms.has(id)) return;
    const key="morse-coin.last-match."+seat;
    try {
      if (localStorage.getItem(key)===room) return;
      localStorage.setItem(key,room);
    } catch { /* The in-memory guard still covers page transitions. */ }
    reportedRooms.add(id);
    if (reportedRooms.size>64) reportedRooms.delete(reportedRooms.values().next().value!);
    if ("side" in state) track("chat_match");
    else if (state.difficulty) track("duel_match",{difficulty:state.difficulty});
  };
  if (navigator.locks) void navigator.locks.request(id,report).catch(report);
  else report();
}

// Only predefined, non-content parameters. Never forward form or chat values.
export function track(name:SimpleEvent):void;
export function track<K extends keyof Events>(name:K,params:Events[K]):void;
export function track(name:"match_wait_refresh",params:Partial<Mode>,onSent:()=>void):void;
export function track(name:string,params:Record<string,string|number>={},onSent?:()=>void) {
  if (process.env.NODE_ENV!=="production" || !canMeasure()) return onSent?.();
  const audience=audienceContext();
  if (!audience) return onSent?.();
  const context={page_group:pageGroup(),...audience};
  // Automatic page_view hits ignore config/set groups, so the app sends page_view itself.
  const page=name==="page_view"?{page_title:document.title,page_location:window.location.href}:{};
  gtag("event",name,{...context,...page,...params,...(onSent && {event_callback:onSent})});
  if (isFunnelEvent(name)) gtag("event",versionEvent(latestVersion,name),context);
  // Realtime reports only expose the event name for this breakdown.
  if (name==="duel_ai_complete" && (params.outcome==="win" || params.outcome==="loss")) {
    gtag("event","duel_ai_"+params.outcome,context);
  }
  // The Data API cannot filter unregistered custom parameters. Keep the original
  // funnel events and use separate, bounded event names for source breakdowns.
  if (name==="login_prompt_view" || name==="login_prompt_click" || name==="signup_conversion") {
    gtag("event",name+"_"+params.prompt_source,context);
  }
  if (name==="signup_field_complete" || name==="signup_validation_error" || name==="signup_form_abandon") {
    gtag("event",name+"_"+(params.field_name??params.last_field),context);
  }
}
