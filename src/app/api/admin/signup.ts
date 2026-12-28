import { gaClient } from "./analytics";
import type { PromptSource } from "@/lib/analytics";

const sources:PromptSource[]=["home_progress","lesson_result","record_preview","coin_save"];
export const seoulToday=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Seoul"});
export function offset(day:string,n:number) {
  const date=new Date(day+"T00:00:00Z");
  date.setUTCDate(date.getUTCDate()+n);
  return date.toISOString().slice(0,10);
}
export function validDay(day:string) {
  return /^20\d\d-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) && offset(day,0)===day;
}
type Period={startDate:string;endDate:string};
type Row={dimensionValues:{value:string}[];metricValues:{value:string}[]};
type Funnel={funnelTable:{rows?:Row[]}};

export async function liveSignupReport() {
  const report=await gaClient();
  if (!report) return null;
  const events=["signup_form_view","signup_form_start","signup_submit_click","signup_form_submit","sign_up"];
  const data:{rows?:Row[]}=await report("runRealtimeReport",{
    dimensions:[{name:"eventName"}],metrics:[{name:"eventCount"}],
    dimensionFilter:{filter:{fieldName:"eventName",inListFilter:{values:events}}},
    minuteRanges:[{startMinutesAgo:29,endMinutesAgo:0}],
  });
  const totals=new Map(data.rows?.map(row=>[row.dimensionValues[0].value,Number(row.metricValues[0].value)]));
  return {
    time:Date.now(),views:totals.get("signup_form_view")??0,starts:totals.get("signup_form_start")??0,
    clicks:totals.get("signup_submit_click")??0,submitted:totals.get("signup_form_submit")??0,
    completed:totals.get("sign_up")??0,
  };
}
export type LiveSignupReport=NonNullable<Awaited<ReturnType<typeof liveSignupReport>>>;

function step(name:string) {
  const event={funnelEventFilter:{eventName:name==="guest"?"page_view":name}};
  const filterExpression=name==="guest" ? {andGroup:{expressions:[
    event,{funnelFieldFilter:{fieldName:"contentGroup",stringFilter:{matchType:"EXACT",value:"guest"}}}
  ]}} : event;
  return {name,filterExpression};
}

// GA omits rows for unreached steps. An unavailable report stays null.
export function counts(data:Funnel,size:number,rangeName?:string) {
  const values=Array<number>(size).fill(0);
  for (const row of data.funnelTable.rows??[]) {
    if (rangeName && row.dimensionValues[1]?.value!==rangeName) continue;
    const index=parseInt(row.dimensionValues[0].value,10)-1;
    if (index>=0 && index<size) values[index]=Number(row.metricValues[0].value);
  }
  return values;
}

export async function signupReport(days:number,launch:string) {
  const client=await gaClient();
  if (!client) return null;
  const report=client;
  const today=seoulToday();
  const period={startDate:offset(today,1-days),endDate:today};
  async function funnel(names:string[],range:Period=period) {
    try {
      const result:Funnel=await report("runFunnelReport",{
        dateRanges:[range],funnel:{isOpenFunnel:false,steps:names.map(step)},
      });
      return counts(result,names.length);
    } catch { return null; }
  }
  const overallSteps=["guest","sign_up"];
  const prompts=["login_prompt_view","login_prompt_click","signup_conversion"];
  const [a,b,prompt,overall]=await Promise.all([
    funnel(["signup_exposure_a","sign_up"]),funnel(["signup_exposure_b","sign_up"]),
    funnel(["page_view",...prompts]),funnel(overallSteps),
  ]);
  if (!a && !b && !prompt && !overall) return null;
  const breakdown=await Promise.all(sources.map(async source=>({
    source,values:await funnel(prompts.map(name=>name+"_"+source)),
  })));
  // A period funnel counts each visitor once. Query independent one-day
  // funnels so a returning visitor counts on every day they visited.
  const dates=(range:Period)=>Array.from({length:days},(_,i)=>offset(range.startDate,i));
  const prior=launch?{startDate:offset(launch,-days),endDate:offset(launch,-1)}:null;
  const next=launch?{startDate:offset(launch,1),endDate:offset(launch,days)}:null;
  const unique=new Set(dates(period));
  for (const range of [prior,next]) {
    if (range && range.endDate<today) dates(range).forEach(date=>unique.add(date));
  }
  const dailyCounts=new Map<string,number[]>();
  const remaining=[...unique];
  async function loadDays() {
    while (remaining.length) {
      const batch=remaining.splice(0,4);
      try {
        const result:Funnel=await report("runFunnelReport",{
          dateRanges:batch.map(date=>({name:date,startDate:date,endDate:date})),
          funnel:{isOpenFunnel:false,steps:overallSteps.map(step)},
        });
        // GA omits the dateRange dimension for a single range.
        for (const date of batch) dailyCounts.set(date,counts(result,2,batch.length>1?date:undefined));
      } catch { /* Missing dates stay unavailable, not zero. */ }
    }
  }
  await Promise.all(Array.from({length:4},loadDays));
  async function compare(range:Period) {
    if (range.endDate>=today) return {...range,pending:true,values:null,covered:0};
    const covered=dates(range).filter(date=>(dailyCounts.get(date)?.[0]??0)>0).length;
    return {...range,pending:false,values:await funnel(overallSteps,range),covered};
  }
  async function diagnostics() {
    const fields=["username","password","nick","country"];
    const events=["signup_api_error","signup_password_toggle","signup_validation_error","signup_form_abandon","signup_form_abandon_none",
      ...fields.flatMap(field=>["signup_field_complete_","signup_validation_error_","signup_form_abandon_"].map(prefix=>prefix+field))];
    try {
      const result:{rows?:Row[]}=await report("runReport",{
        dateRanges:[period],dimensions:[{name:"eventName"}],metrics:[{name:"activeUsers"}],
        dimensionFilter:{filter:{fieldName:"eventName",inListFilter:{values:events}}},
      });
      const users:Record<string,number>=Object.fromEntries(events.map(event=>[event,0]));
      for (const row of result.rows??[]) users[row.dimensionValues[0].value]=Number(row.metricValues[0].value);
      return users;
    } catch {return null;}
  }
  const [form,before,after,journey,details]=await Promise.all([
    funnel(["signup_form_view","signup_form_submit","sign_up"]),
    prior?compare(prior):null,
    next?compare(next):null,
    funnel(["signup_form_view","signup_form_start","signup_submit_click","signup_form_submit","sign_up"]),
    diagnostics(),
  ]);
  const daily=dates(period).map(date=>({date,values:dailyCounts.get(date)??null}));
  return {period,daily,before,after,breakdown,overall,a,b,prompt,form,journey,details};
}
export type SignupReport=NonNullable<Awaited<ReturnType<typeof signupReport>>>;
