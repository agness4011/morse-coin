import { timingSafeEqual } from "node:crypto";
import { analytics } from "./analytics";
import { matchImpact } from "./matchImpact";
import { comparisonWindows, versionComparison } from "./versions";
import { signupReport } from "./signup";
import { liveEvents } from "./liveEvents";
import { validDay, seoulToday } from "@/lib/reportDates";
import type { Range, Snapshot } from "../../admin/types";

const env = process.env;
function authorized(req:Request) {
  const key = env.ADMIN_DASHBOARD_KEY;
  if (!key || key.length<32) return false;
  const expected = Buffer.from("Bearer "+key);
  const actual = Buffer.from(req.headers.get("authorization")??"");
  return expected.length===actual.length && timingSafeEqual(actual,expected);
}
function reply(data:unknown,status=200) {
  return Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
}
async function read(url:string,init:RequestInit) {
  const res=await fetch(url,{...init,redirect:"error",signal:AbortSignal.timeout(8000),cache:"no-store"});
  if(!res.ok) throw Error("Source unavailable");
  return res;
}
async function rest(path:string,init:RequestInit={}) {
  const r=await read(env.NEXT_PUBLIC_SUPABASE_URL+"/rest/v1/"+path,{
    ...init,headers:{apikey:env.SUPABASE_SECRET_KEY!,"Content-Type":"application/json",...init.headers}
  });
  return r.json();
}
async function metrics() {
  const credentials=Buffer.from("service_role:"+env.SUPABASE_SECRET_KEY).toString("base64");
  const r=await read(env.NEXT_PUBLIC_SUPABASE_URL+"/customer/v1/privileged/metrics",{
    headers:{Authorization:"Basic "+credentials}
  });
  const rows=(await r.text()).split("\n");
  function sum(metric:string,filter="") {
    const values=rows.filter(l=>(l.startsWith(metric+"{")||l.startsWith(metric+" ")) && l.includes(filter))
      .map(l=>Number(l.slice(l.lastIndexOf(" ")+1)));
    return values.length?values.reduce((a,b)=>a+b,0):NaN;
  }
  return {cpu:sum("node_cpu_seconds_total"),idle:sum("node_cpu_seconds_total",'mode="idle"'),
    memory:100*(1-sum("node_memory_MemAvailable_bytes")/sum("node_memory_MemTotal_bytes")),
    connections:sum("connection_stats_connection_count"),max:sum("max_connections_connection_count"),
    transactions:sum("pg_stat_database_xact_commit_total")+sum("pg_stat_database_xact_rollback_total")};
}

type Monitor={url:string;status:number; response_times?:{datetime:number;value:number}[];
  logs?:{type:number;datetime:number;duration:number}[]};
async function monitors(range:Range) {
  if (!env.UPTIMEROBOT_API_KEY) return null;
  const hours=range==="1h"?1:range==="24h"?24:168;
  const start=Math.floor(Date.now()/1000)-hours*3600;
  const res=await read("https://api.uptimerobot.com/v2/getMonitors",{method:"POST",body:new URLSearchParams({
    api_key:env.UPTIMEROBOT_API_KEY,format:"json",logs:"1",logs_limit:"50",response_times:"1",
    response_times_start_date:String(start),response_times_end_date:String(Math.floor(Date.now()/1000)),
    response_times_average:range==="7d"?"60":range==="24h"?"15":"5",
  })});
  const data=await res.json();
  if (data.stat!=="ok") throw Error("Uptime");
  return (data.monitors as Monitor[]).filter(m=>/^https:\/\/morse-coin\.vercel\.app\/(api\/health)?$/.test(m.url.replace(/\.app$/, ".app/")))
    .map(m=>({name:m.url.endsWith("/health")?"API":"Web",status:m.status,
      samples:(m.response_times??[]).filter(v=>v.datetime>=start).map(v=>({time:v.datetime*1000,value:Number(v.value)})).sort((a,b)=>a.time-b.time),
      incidents:(m.logs??[]).filter(l=>l.type===1 && (l.datetime>=start || !l.duration || l.datetime+l.duration>=start))
        .map(l=>({time:l.datetime*1000,duration:l.duration}))}));
}

async function issues() {
  if (!env.SENTRY_READ_TOKEN) return null;
  const res=await read("https://sentry.io/api/0/projects/agness4011/morse-coin/issues/?query=is%3Aunresolved&environment=production&limit=5",
    {headers:{Authorization:"Bearer "+env.SENTRY_READ_TOKEN}});
  const rows:{title:string;id:string;count:string}[]=await res.json();
  return rows.map(r=>({title:r.title,count:r.count,url:"https://agness4011.sentry.io/issues/"+r.id+"/"}));
}

export async function POST(req:Request) {
  if (!authorized(req)) return reply(null,401);
  const body=await req.json().catch(()=>null);
  if (typeof body?.url!=="string" || typeof body.draft!=="string" ||
      !/^[a-f0-9]{64}$/.test(body.draft) ||
      !(body.revision===null || (typeof body.revision==="string" &&
        /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(body.revision))) ||
      !["approved","rejected","edit"].includes(body.action)) return reply(null,400);
  const edit=body.action==="edit";
  if(edit && (!["ko","en"].includes(body.lang) || typeof body.text!=="string" ||
      !body.text.trim() || Array.from(body.text).length>600)) return reply(null,400);
  const saved=await rest(edit?"rpc/morse_edit_news":"rpc/morse_review_news",{method:"POST",body:JSON.stringify({
    article_url:body.url,expected_draft:body.draft,expected_revision:body.revision,
    ...(edit?{target_lang:body.lang,new_body:body.text.trim()}:{action:body.action})
  })}).catch(()=>null);
  return reply(saved,saved===true?200:saved===false?409:503);
}

export async function GET(req:Request) {
  if (!authorized(req)) return reply(null,401);
  const params=new URL(req.url).searchParams;
  if (params.get("queries")==="1") {
    const data=await rest("rpc/morse_query_performance",{method:"POST",body:"{}"}).catch(()=>null);
    return reply(data,data?200:503);
  }
  if (params.has("performance")) {
    const hours=Number(params.get("performance"));
    if (![1,24,168].includes(hours)) return reply(null,400);
    const data=await rest("rpc/api_performance",{
      method:"POST",body:JSON.stringify({hours}),
    }).catch(()=>null);
    return reply(data,data?200:503);
  }
  if (params.get("versions")==="1") {
    const windows=comparisonWindows(params);
    if (!windows) return reply(null,400);
    const data=await versionComparison(windows).catch(()=>null);
    return reply(data,data?200:503);
  }
  if (params.get("impact")==="1") {
    const days=Number(params.get("days"));
    const launch=params.get("launch")??"";
    if (![7,14,30].includes(days) || (launch && (!validDay(launch) || launch>seoulToday()))) return reply(null,400);
    const data=await matchImpact(days,launch,params.get("today")==="1").catch(()=>null);
    return reply(data,data?200:503);
  }
  if (params.get("news")==="1") {
    const start=Number(params.get("offset")??0);
    const selection=params.get("selection")??"all";
    if (!Number.isInteger(start) || start<0 || start>2147483647 ||
        !["all","recommended","pending","drafts","unreviewed","approved","rejected"].includes(selection)) return reply(null,400);
    const report=await rest("rpc/morse_admin_news",{
      method:"POST",body:JSON.stringify({start_at:start,selection})
    }).catch(()=>null);
    return reply(report,report?200:503);
  }
  if (params.get("events")==="live" || params.get("signup")==="live") {
    const data=await liveEvents().catch(()=>null);
    return reply(data,data?200:503);
  }
  if (params.get("signup")==="1") {
    const days=Number(params.get("days"));
    const launch=params.get("launch")||"";
    if (![7,14,30].includes(days) || (launch && (!validDay(launch) || launch>seoulToday()))) return reply(null,400);
    const data=await signupReport(days,launch).catch(()=>null);
    return reply(data,data?200:503);
  }
  if (params.get("members")==="1") {
    const start=Number(params.get("offset"));
    if (!Number.isInteger(start) || start<0 || start>2147483647) return reply(null,400);
    const rows=await rest("rpc/morse_admin_members",{method:"POST",body:JSON.stringify({start_at:start})}).catch(()=>null);
    if (!Array.isArray(rows)) return reply(null,503);
    return reply({members:rows.slice(0,10).map(({username,country})=>({username,country})),more:rows.length>10});
  }
  if (params.get("live")==="1") {
    const [counts,rooms]=await Promise.all(["morse_live_counts","morse_admin_counts"].map(name=>
      rest("rpc/"+name,{method:"POST",body:"{}"}).catch(()=>null)));
    return reply({counts,rooms},counts||rooms?200:503);
  }
  const period=params.get("range");
  const range=period==="7d"||period==="24h"?period:"1h";
  const offset=Math.min(100000,Math.max(0,Number.parseInt(params.get("offset")??"0")||0));
  const [db,rooms,uptime,report,feedback,errors]=await Promise.all([
    metrics().catch(()=>null),
    rest("rpc/morse_admin_counts",{method:"POST",body:"{}"}).catch(()=>null),
    monitors(range).catch(()=>null),
    analytics(range).catch(()=>null),
    rest("feedback?select=id,category,page,message,created_at,reviewed&order=created_at.desc,id.desc&limit=11&offset="+offset).catch(()=>null),
    issues().catch(()=>null),
  ]);
  return reply({time:Date.now(),db,rooms,uptime,analytics:report,feedback,issues:errors} satisfies Snapshot);
}

export async function PATCH(req:Request) {
  if (!authorized(req)) return reply(null,401);
  const body=await req.json().catch(()=>null);
  if (typeof body?.id!=="string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(body.id) || typeof body.reviewed!=="boolean")
    return reply(null,400);
  const rows=await rest("feedback?id=eq."+body.id+"&select=id",{
    method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({reviewed:body.reviewed})
  }).catch(()=>null);
  return rows?.length===1 ? reply(true) : reply(null,503);
}
