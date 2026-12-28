import { gaClient } from "./analytics";
import { counts } from "./signup";
import { offset, seoulToday } from "@/lib/reportDates";

type Mode="duel"|"chat";
type Period={startDate:string;endDate:string};
type Row={dimensionValues:{value:string}[];metricValues:{value:string}[]};
type Report=NonNullable<Awaited<ReturnType<typeof gaClient>>>;
const events=(values:string[])=>({filter:{fieldName:"eventName",inListFilter:{values}}});
const names=(mode:Mode)=>["start","match","ai_match","cancel",...(mode==="duel"?["complete","ai_complete"]:["send","ai_send"])].map(s=>mode+"_"+s);

export function comparisonPeriods(launch:string,requested:number,today:string) {
  const available=Math.max(0,Math.round((Date.parse(today)-Date.parse(launch))/86400000)-1);
  const days=Math.min(requested,available);
  return {
    days,
    before:{startDate:offset(launch,-(days||requested)),endDate:offset(launch,-1)},
    after:days?{startDate:offset(launch,1),endDate:offset(launch,days)}:null,
  };
}

// A closed sequence counts each GA user once, including users who switch opponent type.
async function repeat(report:Report,period:Period,mode:Mode,kind:"start"|"match"|"ai") {
  const matches=[mode+"_match",mode+"_ai_match"];
  const steps=["first","again"].map((name,index)=>{
    const filters=matches.map(eventName=>({funnelEventFilter:{eventName}}));
    const filterExpression=kind==="start" ? {funnelEventFilter:{eventName:mode+"_start"}} :
      kind==="ai" && index===0 ? filters[1] : {orGroup:{expressions:filters}};
    return {name,filterExpression};
  });
  const data=await report("runFunnelReport",{dateRanges:[period],funnel:{isOpenFunnel:false,steps}});
  const [users,again]=counts(data,2);
  return {users,again};
}

async function periodStats(report:Report,period:Period) {
  const coverage=report("runReport",{
    dateRanges:[period],dimensions:[{name:"date"}],metrics:[{name:"eventCount"}],
    dimensionFilter:events(["page_view"]),
  }).then(data=>Number(data.rowCount??data.rows?.length??0)).catch(()=>null);
  const response:{rows?:Row[];metadata?:{subjectToThresholding?:boolean}}=await report("runReport",{
    dateRanges:[period],dimensions:[{name:"eventName"}],metrics:[{name:"eventCount"},{name:"totalUsers"}],
    dimensionFilter:events([...names("duel"),...names("chat"),"page_view"]),
  });
  const rows=new Map((response.rows??[]).map(row=>[row.dimensionValues[0].value,row.metricValues]));
  const value=(event:string,index=0)=>Number(rows.get(event)?.[index].value??0);
  async function summarize(mode:Mode) {
    const [start,human,ai,cancel,action,aiAction]=names(mode);
    const retry=await repeat(report,period,mode,"start").catch(()=>null);
    const returning=await repeat(report,period,mode,"match").catch(()=>null);
    const afterAI=value(ai)?await repeat(report,period,mode,"ai").catch(()=>null):null;
    return {
      starts:value(start),users:value(start,1),human:value(human),ai:value(ai),cancels:value(cancel),
      actions:value(action)+value(aiAction),aiActions:value(aiAction),retry,returning,afterAI,
    };
  }
  const [duel,chat]=await Promise.all([summarize("duel"),summarize("chat")]);
  return {period,duel,chat,visitors:value("page_view",1),covered:await coverage,
    threshold:!!response.metadata?.subjectToThresholding};
}

export async function matchImpact(requested:number,selected:string) {
  const report=await gaClient();
  if (!report) return null;
  const today=seoulToday();
  let launch=selected;
  if (!launch) {
    const data=await report("runReport",{
      dateRanges:[{startDate:offset(today,-89),endDate:today}],
      dimensions:[{name:"date"}],metrics:[{name:"eventCount"}],
      dimensionFilter:events(["duel_ai_match","chat_ai_match"]),
      orderBys:[{dimension:{dimensionName:"date"}}],limit:1,
    });
    const date:string|undefined=data.rows?.[0]?.dimensionValues[0].value;
    launch=date?.replace(/^(\d{4})(\d{2})(\d{2})$/,"$1-$2-$3")??"";
  }
  const {before,after,days}=comparisonPeriods(launch||today,requested,today);
  const [prior,next]=await Promise.all([periodStats(report,before),after?periodStats(report,after):null]);
  return {launch,days,prior,next};
}

export type MatchImpact=NonNullable<Awaited<ReturnType<typeof matchImpact>>>;
