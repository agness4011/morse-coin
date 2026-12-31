import { measureApi } from "@/app/api/performance";
import type { NextRequest } from "next/server";
import { browserCookie, visitorPages } from "@/lib/presence";

const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

export function POST(req:NextRequest) {
  return measureApi("presence",dbFetch=>handle(req,dbFetch));
}

async function handle(req:NextRequest,dbFetch:typeof fetch) {
  const browser=req.cookies.get(browserCookie)?.value;
  if (req.headers.get("sec-fetch-site")!=="same-origin" || !browser || !uuid.test(browser))
    return new Response(null,{status:403});
  if (req.headers.get("content-type")!=="application/json" || Number(req.headers.get("content-length"))>512)
    return new Response(null,{status:400});
  const body=await req.json().catch(()=>null);
  if (typeof body?.tab!=="string" || !uuid.test(body.tab) || !Number.isSafeInteger(body.revision) ||
    body.revision<1 || typeof body.focus!=="boolean" || (body.page!==null && !visitorPages.includes(body.page)))
    return new Response(null,{status:400});
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const apikey=process.env.SUPABASE_SECRET_KEY;
  if (!url || !apikey) return new Response(null,{status:503});
  const res=await dbFetch(url+"/rest/v1/rpc/morse_presence",{
    method:"POST",headers:{apikey,"Content-Type":"application/json"},redirect:"error",cache:"no-store",
    body:JSON.stringify({p_browser:browser,p_tab:body.tab,p_revision:body.revision,p_page:body.page,p_focus:body.focus,
      p_member:typeof body.member==="boolean"?body.member:null}),
    signal:AbortSignal.timeout(6000),
  }).catch(()=>null);
  return new Response(null,{status:res?.ok?204:503});
}
