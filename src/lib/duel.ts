import { getSupabaseBrowserClient } from "./supabase";
import { logger } from "@sentry/nextjs";

export type Difficulty = "easy" | "medium" | "hard" | "quick";
type Progress = { count:number; wrong:boolean };

export type Match = {
  bot?:boolean;
  difficulty: Difficulty | null;
  myProgress: Progress | null;
  theirProgress: Progress | null;
  solution: string | null;
  length: number | null;
  flags?: Record<string,string>;
  phase: "idle" | "waiting" | "live" | "left" | "done";
  nick: string | null;
  points: number;
  room: string | null;
  mine: number;
  theirs: number;
  opponent: string;
  turn: number;
  delay: number;
  question: string | null;
  localized?: Partial<Record<"en"|"ja"|"zh-CN",string>>;
  won: boolean | null;
  result: string;
  board: { nick: string; points: number; place: number }[];
};

export const localMode = !process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NODE_ENV === "development";

export type Action = "join" | "status" | "leave" | "answer";

// Coalesce broadcasts received during a read into a single trailing refresh.
export function roomUpdates(room: string | null, read: () => Promise<boolean>,
  interval: () => number, initial = false, background = false) {
  let timer: ReturnType<typeof setTimeout>;
  let running = false, pending = false, closed = false, failures = 0;
  function schedule(delay: number) {
    clearTimeout(timer);
    if (!closed && (background || !document.hidden)) timer = setTimeout(refresh, delay);
  }
  async function refresh() {
    if (closed || (!background && document.hidden)) return;
    if (running) { pending = true; return; }
    running = true;
    failures = await read().catch(() => false) ? 0 : failures + 1;
    running = false;
    schedule(failures ? Math.min(30000, 1000 * 2 ** failures) : pending ? 100 : interval());
    pending = false;
  }
  function resume() { schedule(0); }
  document.addEventListener("visibilitychange", resume);
  const channel = room && !localMode ? subscribeRoom(room, refresh) : null;
  schedule(initial ? 0 : interval());
  return {
    notify: () => channel?.notify(),
    close() {
      closed = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      channel?.close();
    },
  };
}

// Broadcast only an invalidation. The RPC remains the sole source of scores and chat.
export function subscribeRoom(room: string, refresh: () => void) {
  const client = getSupabaseBrowserClient();
  const channel = client.channel("duel:" + room)
    .on("broadcast", {event: "changed"}, refresh)
    .subscribe(status => {
      if (status === "SUBSCRIBED") {
        refresh();
        void channel.send({type:"broadcast",event:"changed",payload:{}});
      }
    });
  return {
    notify: () => void channel.send({type:"broadcast",event:"changed",payload:{}}),
    close: () => void client.removeChannel(channel),
  };
}

export type Conversation = {
  bot?:boolean;
  participants?: Partial<Record<"a"|"b",{nick:string;country:string}>>;
  phase:"idle"|"waiting"|"live";
  room:string|null;
  side:"a"|"b";
  messages:{id:string;sender:"a"|"b";code:string}[];
  feedback?:string;
};
type ChatAction = "join"|"leave"|"status"|"send";

async function request<T>(mode:"chat"|"duel"|"practice",args:Record<string,unknown>): Promise<T> {
  if (localMode) {
    const response = await fetch("/api/local-duel", {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify({...args,mode}), signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("로컬 대결 서버 연결 실패");
    return response.json();
  }
  const client = getSupabaseBrowserClient();
  const {data: {session}} = await client.auth.getSession();
  if (!session) {
    const {error} = await client.auth.signInAnonymously();
    if (error) throw error;
  }
  const rpc=args.action==="release"
    ? client.rpc("morse_release_waiting",{mode,room:args.room})
    : client.rpc({chat:"morse_chat",duel:"morse_duel",practice:"morse_practice_duel"}[mode],args);
  const {data,error} = await rpc.abortSignal(AbortSignal.timeout(10000));
  if (error) {
    if (args.action!=="status") logger.error("Match request failed",{mode,action:String(args.action)});
    throw error;
  }
  if (args.action==="join") logger.info("Match queue joined",{mode});
  return data;
}

// Preserve order between background refreshes and explicit submissions.
let queue = Promise.resolve();
function enqueue<T>(task:()=>Promise<T>) {
  const next = queue.then(task);
  queue = next.then(() => {}, () => {});
  return next;
}

export function duel(action: Action, val = "", state?: Match, difficulty:Difficulty="easy") {
  return enqueue(()=>request<Match>("duel",{
    action,val,room:state?.room??null,turn:state?.turn??null,
    ...(action==="join" && difficulty!=="easy" ? {difficulty} : {}),
    ...(action==="answer" && state?.difficulty==="medium" ? {letter_index:state.myProgress?.count??0} : {}),
  }));
}

export function conversation(action:ChatAction,room:string|null,val="") {
  return enqueue(()=>request<Conversation>("chat",{action,val,room}));
}

export function releaseWaiting(mode:"chat"|"duel",room:string) {
  return enqueue(()=>request<boolean>(mode,{action:"release",room}));
}

export function practiceRound(action:"start"|"status"|"answer"|"leave",state:Match,val="") {
  return enqueue(()=>request<Partial<Match>|null>("practice",{
    action,room:state.room,turn:state.turn,val,letter_index:state.myProgress?.count??0,
  }));
}
