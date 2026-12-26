import { Suspense } from "react";
import { headers } from "next/headers";
import { Analytics } from "./Analytics";
import { Presence } from "./Presence";
import { excludedAddress, requestAddress } from "@/lib/analytics";

async function Gate() {
  if (process.env.VERCEL_ENV!=="production") return null;
  if (excludedAddress(requestAddress(await headers()))) return null;
  const gaId=process.env.NODE_ENV==="production" ? process.env.NEXT_PUBLIC_GA_ID?.trim() : undefined;
  return <>
    <Presence/>
    {gaId && /^G-[A-Z0-9]+$/.test(gaId) && <Analytics gaId={gaId}/>}
  </>;
}

export function Measurement() {
  return <Suspense fallback={null}><Gate/></Suspense>;
}
