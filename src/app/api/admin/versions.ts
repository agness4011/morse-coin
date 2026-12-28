import { releases } from "@/lib/releases";
import { versionEvent, versionFunnels } from "@/lib/versionFunnels";
import { gaClient } from "./analytics";
import { counts } from "./signup";
import { offset, seoulToday, validDay } from "@/lib/reportDates";

type Window = {version:string|null; startDate:string; endDate:string};
type Report = NonNullable<Awaited<ReturnType<typeof gaClient>>>;

export function comparisonWindows(params:URLSearchParams,today=seoulToday()):Window[]|null {
  const days=Number(params.get("days"));
  if (!Number.isInteger(days) || days<1 || days>90) return null;
  const [a,b]=["a","b"].map(key=>params.get(key)??"");
  if (params.get("mode")==="dates") {
    if (!validDay(a) || !validDay(b) || offset(a,days)>b || offset(b,days-1)>today) return null;
    return [a,b].map(startDate=>({version:null,startDate,endDate:offset(startDate,days-1)}));
  }
  if (params.get("mode")!=="versions" || a===b ||
      ![a,b].every(v=>releases.some(r=>r.version===v))) return null;
  return [a,b].map(version=>({version,startDate:offset(today,1-days),endDate:today}));
}

export function funnelSteps(flow:typeof versionFunnels[number],version:string|null) {
  return flow.steps.map((names,i)=>{
    const events=names.map(name=>({funnelEventFilter:{eventName:version?versionEvent(version,name):name}}));
    const event=events.length===1?events[0]:{orGroup:{expressions:events}};
    const filterExpression=flow.guest && i===0?{andGroup:{expressions:[
      event,{funnelFieldFilter:{fieldName:"contentGroup",stringFilter:{matchType:"EXACT",value:"guest"}}},
    ]}}:event;
    return {name:"step_"+(i+1),filterExpression};
  });
}

async function loadWindow(report:Report,range:Window) {
  const {version,startDate,endDate}=range;
  const rows:(number[]|null)[]=versionFunnels.map(()=>null);
  const queue=versionFunnels.map((_,i)=>i);
  // Two workers per side keep the whole comparison at four concurrent requests.
  async function worker() {
    while (queue.length) {
      const i=queue.shift()!;
      const steps=funnelSteps(versionFunnels[i],version);
      try {
        const result=await report("runFunnelReport",{
          dateRanges:[{startDate,endDate}],funnel:{isOpenFunnel:false,steps},
        });
        rows[i]=counts(result,steps.length);
      } catch { /* A failed funnel isn't a measured zero. */ }
    }
  }
  await Promise.all([worker(),worker()]);
  return {...range,rows};
}

export async function versionComparison(windows:Window[]) {
  const report=await gaClient();
  if (!report) return null;
  const result=await Promise.all(windows.map(w=>loadWindow(report,w)));
  return result.some(side=>side.rows.some(Boolean))?result:null;
}

export type VersionComparison=NonNullable<Awaited<ReturnType<typeof versionComparison>>>;
