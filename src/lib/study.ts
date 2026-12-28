import { create } from "zustand";
import { getSupabaseBrowserClient } from "./supabase";

export type Attempt = {level:number;score:number;speed:number;effective:number};
export const coinThreshold = 80;
type Profile = {id:string;username:string;country:string;nick:string;points:number};
export function localDay(date=new Date()) {
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
}

export function studyStreak(activity:Record<string,number>,today:string) {
  const date=new Date(today+"T12:00:00");
  if (!activity[today]) date.setDate(date.getDate()-1);
  let days=0;
  while (activity[localDay(date)]>0) {
    days++;
    date.setDate(date.getDate()-1);
  }
  return days;
}

type Progress = {activity:Record<string,number>;learned:string;history:Attempt[];lesson:number};
type State = Progress & {ready:boolean;profile?:Profile;warning:string};
const guestKey = "morse-coin.guest.v1";
const empty: Progress = {activity:{},learned:"",history:[],lesson:1};
export const useStudy = create<State>(()=>({...empty,ready:false,warning:""}));
export type SignupGroup = "A"|"B";
export const useMembership = create<{member?:boolean;group?:SignupGroup}>(()=>({}));
const experimentKey="morse-coin.signup.v1";

function previewGroup():SignupGroup|undefined {
  if (process.env.NODE_ENV!=="development") return;
  const choice=new URLSearchParams(window.location.search).get("signup");
  const key=experimentKey+".preview";
  try {
    if (choice==="reset") sessionStorage.removeItem(key);
    if (choice==="A" || choice==="B") sessionStorage.setItem(key,choice);
    const saved=sessionStorage.getItem(key);
    if (saved==="A" || saved==="B") return saved;
  } catch {
    if (choice==="A" || choice==="B") return choice;
  }
}

export function setMembership(member:boolean) {
  if (member) {
    useMembership.setState({member:true,group:undefined});
    return;
  }
  const preview=previewGroup();
  if (preview) {
    useMembership.setState({member:false,group:preview});
    return;
  }
  // Keep the same allocation across routes and repeat visits on this browser.
  let group=useMembership.getState().group;
  try {
    const saved=localStorage.getItem(experimentKey);
    if (saved==="A" || saved==="B") group=saved;
    else {
      group ??= Math.random()<0.5 ? "A" : "B";
      localStorage.setItem(experimentKey,group);
    }
  } catch {
    // Without persistent storage, show the original UI outside the experiment.
    group=undefined;
  }
  useMembership.setState({member:false,group});
}

export function guestProgress(): Progress {
  try {
    const stored = JSON.parse(localStorage.getItem(guestKey) || "null");
    if (stored) return {...empty,...stored};
    const previous = JSON.parse(localStorage.getItem("morse-coin.lesson.v1") || "null");
    return {...empty,lesson:previous?.level ?? 1,history:previous?.history ?? []};
  } catch { return empty; }
}

export const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

export async function loadStudy(id?:string) {
  if (!id) {
    useStudy.setState({...guestProgress(),ready:true,profile:undefined,warning:""});
    return;
  }
  useStudy.setState({...empty,ready:false,profile:undefined,warning:""});
  const client=getSupabaseBrowserClient();
  const {data,error}=await client.rpc("morse_study",{owner_id:id});
  const session=(await client.auth.getSession()).data.session;
  if (session?.user.id!==id) return;
  if (error || !data?.username) {
    useStudy.setState({warning:"계정 기록을 불러오지 못했습니다. 새로고침해 주세요."});
    return;
  }
  useStudy.setState({ready:true,profile:data,activity:data.activity ?? {},learned:data.learned,history:data.history,lesson:data.lesson});
}

let pending=Promise.resolve();
export function recordStudy(marks="",attempt?:Attempt,stage?:number) {
  const before=useStudy.getState();
  if (!before.ready) return;
  const additions = attempt && attempt.score >= coinThreshold
    ? [...new Set(marks.match(/[A-Z]/g))].filter(c=>!before.learned.includes(c)).join("")
    : "";
  if (!additions && !attempt && !stage) return;
  const day=localDay();
  const progress={
    activity:attempt ? {...before.activity,[day]:(before.activity[day]??0)+1} : before.activity,
    learned:before.learned+additions,
    history:attempt ? [attempt,...before.history].slice(0,50) : before.history,
    lesson:stage ?? before.lesson,
  };
  useStudy.setState(progress);
  const id=before.profile?.id;
  if (!id) {
    try { localStorage.setItem(guestKey,JSON.stringify(progress)); }
    catch { useStudy.setState({warning:"이 브라우저에서는 기록을 저장할 수 없습니다."}); }
    return;
  }
  pending=pending.then(async()=>{
    const {error}=await getSupabaseBrowserClient().rpc("morse_study",{
      ...(attempt ? {daily_counts:{[day]:1}} : {}),
      owner_id:id,marks:additions,attempts:attempt ? [attempt] : [],stage:stage ?? null,
    });
    if (error) throw error;
  }).catch(()=>{
    if (useStudy.getState().profile?.id===id)
      useStudy.setState({warning:"서버 저장에 실패했습니다. 연결을 확인하세요."});
  });
}

export async function importGuest(id:string) {
  const guest=guestProgress();
  const {error}=await getSupabaseBrowserClient().rpc("morse_study",{
    daily_counts:guest.activity,
    owner_id:id,marks:guest.learned,attempts:guest.history,stage:guest.lesson,
  });
  if (error) throw error;
  localStorage.setItem(guestKey,JSON.stringify(empty));
}

export async function logout() {
  await pending;
  const {error}=await getSupabaseBrowserClient().auth.signOut({scope:"local"});
  if (error) throw error;
  window.location.reload();
}
