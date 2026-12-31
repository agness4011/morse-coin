export function hanmadiArrival(search:string, referrer:string, navigation?:string) {
  if (navigation==="reload" || navigation==="back_forward") return null;
  const params=new URLSearchParams(search);
  if (params.get("utm_source")?.trim().toLowerCase()==="1madi") return "utm";
  for (const key of params.keys()) {
    if (key.toLowerCase().startsWith("utm_")) return null;
  }
  if (!referrer) return null;
  try {
    const url=new URL(referrer);
    return url.origin==="https://1madi.me" || url.origin==="https://www.1madi.me"
      ? "referrer" : null;
  } catch {
    return null;
  }
}
