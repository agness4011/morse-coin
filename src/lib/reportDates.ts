export const seoulToday=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Seoul"});
export function offset(day:string,n:number) {
  const date=new Date(day+"T00:00:00Z");
  date.setUTCDate(date.getUTCDate()+n);
  return date.toISOString().slice(0,10);
}
export function validDay(day:string) {
  return /^20\d\d-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) && offset(day,0)===day;
}
