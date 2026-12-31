import { after } from "next/server";

type Endpoint = "health" | "presence" | "register" | "cron/quiz";

// Only time PostgREST requests. Auth and external AI calls count towards total time.
export async function measureApi(endpoint:Endpoint, run:(dbFetch:typeof fetch)=>Promise<Response>) {
  const start=performance.now();
  let dbMs:number|null=null;
  let status=500;
  try {
    const response=await run(async (input,init)=>{
      const before=performance.now();
      try { return await fetch(input,init); }
      finally { dbMs=(dbMs??0)+performance.now()-before; }
    });
    status=response.status;
    return response;
  } finally {
    const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
    const apikey=process.env.SUPABASE_SECRET_KEY;
    if (url && apikey && process.env.VERCEL_ENV==="production") {
      const body=JSON.stringify({endpoint,status,elapsed_ms:Math.round(performance.now()-start),
        db_ms:dbMs===null?null:Math.round(dbMs)});
      after(async ()=>{
        try {
          const response=await fetch(url+"/rest/v1/rpc/record_api_sample",{
            method:"POST",headers:{apikey,"Content-Type":"application/json"},body,
            signal:AbortSignal.timeout(2000),redirect:"error",cache:"no-store",
          });
          if (!response.ok) console.warn("API measurement rejected",response.status);
        } catch { console.warn("API measurement unavailable"); }
      });
    }
  }
}
