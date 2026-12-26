import { gaClient } from "./analytics";
import type { PromptSource } from "@/lib/analytics";

const sources:PromptSource[]=["home_progress","lesson_result","record_preview","coin_save"];
export const seoulToday=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Seoul"});
function offset(day:string,n:number) {
  const date=new Date(day+"T00:00:00Z");
  date.setUTCDate(date.getUTCDate()+n);
  return date.toISOString().slice(0,10);
}
export function validDay(day:string) {
  return /^20\d\d-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) && offset(day,0)===day;
}
type Period={startDate:string;endDate:string};
type Row={dimensionValues:{value:string}[];metricValues:{value:string}[]};
type Funnel={funnelTable:{rows?:Row[]};funnelVisualization?:{rows?:Row[]}};

function step(name:string) {
  const event={funnelEventFilter:{eventName:name==="guest"?"page_view":name}};
  const filterExpression=name==="guest" ? {andGroup:{expressions:[
    event,{funnelFieldFilter:{fieldName:"contentGroup",stringFilter:{matchType:"EXACT",value:"guest"}}}
  ]}} : event;
  return {name,filterExpression};
}

// GA omits rows for unreached steps. An unavailable report stays null.
export function counts(data:Funnel,size:number) {
  const values=Array<number>(size).fill(0);
  for (const row of data.funnelTable.rows??[]) {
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
  async function funnel(names:string[],range:Period=period,trend=false) {
    try {
      const result:Funnel=await report("runFunnelReport",{
        dateRanges:[range],funnel:{isOpenFunnel:false,steps:names.map(step)},
        funnelVisualizationType:trend?"TRENDED_FUNNEL":"STANDARD_FUNNEL",
      });
      const daily=new Map<string,number[]>();
      if (trend) for (const row of result.funnelVisualization?.rows??[]) {
        const [label,date]=row.dimensionValues;
        const values=daily.get(date.value)??[0,0];
        values[parseInt(label.value,10)-1]=Number(row.metricValues[0].value);
        daily.set(date.value,values);
      }
      return {values:counts(result,names.length),daily};
    } catch { return null; }
  }
  const overallSteps=["guest","sign_up"];
  const prompts=["login_prompt_view","login_prompt_click","signup_conversion"];
  const [a,b,prompt,overall]=await Promise.all([
    funnel(["signup_exposure_a","sign_up"]),funnel(["signup_exposure_b","sign_up"]),
    funnel(["page_view",...prompts]),funnel(overallSteps,period,true),
  ]);
  if (!a && !b && !prompt && !overall) return null;
  const breakdown=await Promise.all(sources.map(async source=>({
    source,values:(await funnel(prompts.map(name=>name+"_"+source)))?.values??null,
  })));
  async function compare(range:Period) {
    if (range.endDate>=today) return {...range,pending:true,values:null,covered:0};
    const result=await funnel(overallSteps,range,true);
    const covered=Array.from(result?.daily.values()??[]).filter(v=>v[0]>0).length;
    return {...range,pending:false,values:result?.values??null,covered};
  }
  const [form,before,after]=await Promise.all([
    funnel(["signup_form_view","signup_form_submit","sign_up"]),
    launch?compare({startDate:offset(launch,-days),endDate:offset(launch,-1)}):null,
    launch?compare({startDate:offset(launch,1),endDate:offset(launch,days)}):null,
  ]);
  const daily=Array.from({length:days},(_,i)=>{
    const date=offset(period.startDate,i);
    return {date,values:overall?.daily.get(date.replaceAll("-",""))??null};
  });
  return {period,daily,before,after,breakdown,overall:overall?.values??null,
    a:a?.values??null,b:b?.values??null,prompt:prompt?.values??null,form:form?.values??null};
}
export type SignupReport=NonNullable<Awaited<ReturnType<typeof signupReport>>>;
