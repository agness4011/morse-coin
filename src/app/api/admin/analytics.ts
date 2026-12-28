import { GoogleAuth } from "google-auth-library";
import type { Range } from "../../admin/types";

let auth: GoogleAuth | undefined;
type Row = { dimensionValues:{value:string}[]; metricValues:{value:string}[] };

export async function gaClient() {
  const id = process.env.GA4_PROPERTY_ID;
  const credentials = process.env.GA4_SERVICE_ACCOUNT_JSON;
  if (!id || !/^\d+$/.test(id) || !credentials) return null;
  auth ??= new GoogleAuth({credentials:JSON.parse(credentials),scopes:["https://www.googleapis.com/auth/analytics.readonly"]});
  const token = await auth.getAccessToken();
  return async function report(method:string, body:object) {
    const version=method==="runFunnelReport"?"v1alpha":"v1beta";
    const res = await fetch("https://analyticsdata.googleapis.com/"+version+"/properties/"+id+":"+method,{
      method:"POST",cache:"no-store",signal:AbortSignal.timeout(6500),
      headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:JSON.stringify(body),
    });
    if (!res.ok) throw Error("GA4");
    return res.json();
  };
}

export async function analytics(range:Range) {
  const report=await gaClient();
  if (!report) return null;
  const dates = ["today","6daysAgo","27daysAgo"];
  const summaryQuery={
    dateRanges:dates.map(startDate=>({startDate,endDate:"today",name:startDate})),
    metrics:[{name:"screenPageViews"},{name:"totalUsers"}],
  };
  const [live,pages,summary,segments,matches] = await Promise.all([
    report("runRealtimeReport",{metrics:[{name:"activeUsers"}]}),
    report("runReport",{
      dateRanges:[{startDate:range==="7d"?"7daysAgo":"yesterday",endDate:"today"}],
      dimensions:[{name:range==="1h"?"dateHourMinute":"dateHour"},{name:"pagePath"}],
      metrics:[{name:"screenPageViews"}],limit:50000,
    }),
    // Ask GA for each distinct user count. Daily counts overlap on return visits.
    report("runReport",summaryQuery).catch(()=>null),
    report("runReport",{...summaryQuery,dimensions:[{name:"contentGroup"}]}).catch(()=>null),
    report("runRealtimeReport",{
      dimensions:[{name:"eventName"}],metrics:[{name:"eventCount"}],
      dimensionFilter:{filter:{fieldName:"eventName",inListFilter:{values:["duel_match","duel_ai_match","chat_match","chat_ai_match"]}}},
      minuteRanges:[{startMinutesAgo:29,endMinutesAgo:0}],
    }).catch(()=>null),
  ]);
  const events=new Map(((matches?.rows??[]) as Row[]).map(r=>[r.dimensionValues[0].value,Number(r.metricValues[0].value)]));
  const matchEvents=matches ? {
    duel:events.get("duel_match")??0,aiDuel:events.get("duel_ai_match")??0,
    chat:events.get("chat_match")??0,aiChat:events.get("chat_ai_match")??0,
  }:null;
  const totalsByPeriod=summary ? dates.map(name=>{
    const row=(summary.rows as Row[]|undefined)?.find(r=>r.dimensionValues[0]?.value===name);
    function values(r?:Row){
      return {views:Number(r?.metricValues[0].value??0),users:Number(r?.metricValues[1].value??0)};
    }
    const groups=(segments?.rows as Row[]|undefined)?.filter(r=>r.dimensionValues[1]?.value===name);
    function group(type:string){
      const entry=groups?.find(r=>r.dimensionValues[0].value===type);
      return entry?values(entry):null;
    }
    return {all:values(row),member:group("member"),guest:group("guest")};
  }) : null;
  const step = range==="1h"?60000:3600000;
  const size = range==="1h"?60:range==="24h"?24:168;
  const now = Math.floor(Date.now()/step)*step;
  const trend = Array.from({length:size},(_,i)=>({time:now-(size-1-i)*step,value:0}));
  const formatter = new Intl.DateTimeFormat("sv-SE",{timeZone:pages.metadata.timeZone,
    year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  const byTime = new Map(trend.map(p=>[formatter.format(p.time).replace(/\D/g,"").slice(0,step===60000?12:10),p]));
  const totals = new Map<string,number>();
  for (const row of (pages.rows??[]) as Row[]) {
    const [date,path] = row.dimensionValues;
    const p = byTime.get(date.value);
    if (!p || path.value.startsWith("/admin") || path.value==="/analytics-off") continue;
    const name = path.value.startsWith("/coin/")?"/coin":path.value;
    const count = Number(row.metricValues[0].value);
    p.value+=count;
    totals.set(name,(totals.get(name)??0)+count);
  }
  return {active:Number(live.rows?.[0]?.metricValues[0].value??0),trend,totalsByPeriod,matchEvents,
    views:trend.reduce((n,p)=>n+p.value,0),
    pages:Array.from(totals,([name,count])=>({name,count})).sort((a,b)=>b.count-a.count).slice(0,10)};
}
