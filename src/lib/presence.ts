export const visitorPages = ["/","/lesson","/practice","/duel","/chat","/guide","/coin"];
export const browserCookie = "morse_visit";
export type Audience = "member" | "guest";
export type Counts = {total:number;pages?:Record<string,number>|null};
export type LiveCounts = Counts & {peak:number; member?:Counts; guest?:Counts};
