import type { Audience } from "@/lib/presence";
export type Range = "1h" | "24h" | "7d";
type Report = {views:number;users:number};
export type Point = { time:number; value:number };
export type FeedbackItem = {
  id:string; created_at:string; category:string; page:string; message:string; reviewed:boolean;
};
export type Snapshot = {
  time:number;
  db: { cpu:number; idle:number; memory:number; connections:number; max:number; transactions:number } | null;
  rooms: {
    duels:number; chats:number; duelQueue:number; chatQueue:number; members:number;
    duelQueueByDifficulty?:{easy:number;medium:number;hard:number;quick:number};
  } | null;
  uptime: {name:string; status:number; samples:Point[]; incidents:{time:number; duration:number}[]}[] | null;
  analytics: {active:number; pages:PointPage[]; views:number; trend:Point[];
    matchEvents:{duel:number;aiDuel:number;chat:number;aiChat:number}|null;
    totalsByPeriod:({all:Report}&Record<Audience,Report|null>)[] | null} | null;
  feedback:FeedbackItem[] | null;
  issues:{title:string; url:string; count:string}[] | null;
};
export type PointPage = {name:string; count:number};
