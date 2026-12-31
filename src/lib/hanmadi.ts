export function hanmadiArrival(search:string, referrer:string, navigation?:string) {
  if (navigation==="reload" || navigation==="back_forward") return null;
  const source=new URLSearchParams(search).get("utm_source")?.trim().toLowerCase();
  if (source) return source==="1madi" ? "utm" : null;
  if (!referrer) return null;
  try {
    const url=new URL(referrer);
    return url.origin==="https://1madi.me" || url.origin==="https://www.1madi.me"
      ? "referrer" : null;
  } catch {
    return null;
  }
}
