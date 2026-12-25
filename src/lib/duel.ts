import { getSupabaseBrowserClient } from "./supabase";

export type Match = {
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
  won: boolean | null;
  result: string;
  messages: { nick: string; code: string }[] | null;
  board: { nick: string; points: number; place: number }[];
};

export const localMode = !process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NODE_ENV === "development";

export type Action = "join" | "status" | "leave" | "answer" | "chat";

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

async function request(action: Action, val: string, state?: Match): Promise<Match> {
  const args = {action, val, room: state?.room ?? null, turn: state?.turn ?? null};
  if (localMode) {
    const response = await fetch("/api/local-duel", {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify(args), signal: AbortSignal.timeout(10000),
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
  const {data,error} = await client.rpc("morse_duel",args).abortSignal(AbortSignal.timeout(10000));
  if (error) throw error;
  return data;
}

// Preserve order between background refreshes and explicit submissions.
let queue = Promise.resolve();
export function duel(action: Action, val = "", state?: Match) {
  const next = queue.then(() => request(action,val,state));
  queue = next.then(() => {}, () => {});
  return next;
}
