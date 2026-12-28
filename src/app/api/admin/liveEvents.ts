import { gaClient } from "./analytics";

const signup=["signup_form_view","signup_form_start","signup_submit_click","signup_form_submit","sign_up"];
const actions=["start","match","ai_match","cancel"];
const events=[...signup,...actions.flatMap(action=>["duel_"+action,"chat_"+action]),
  "duel_complete","duel_ai_complete","duel_ai_win","duel_ai_loss","chat_send","chat_ai_send"];

type Row={dimensionValues:{value:string}[];metricValues:{value:string}[]};

export function summarizeLiveEvents(rows:Row[]) {
  const totals=new Map<string,number>();
  const recent=new Map<string,number>();
  for (const row of rows) {
    const [event,minute]=row.dimensionValues;
    const value=Number(row.metricValues[0].value);
    totals.set(event.value,(totals.get(event.value)??0)+value);
    if (Number(minute.value)<5) recent.set(event.value,(recent.get(event.value)??0)+value);
  }
  function activity(counts:Map<string,number>) {
    function mode(prefix:"duel"|"chat",action:"complete"|"send") {
      const get=(name:string)=>counts.get(prefix+"_"+name)??0;
      return {
        starts:get("start"), human:get("match"), ai:get("ai_match"), cancels:get("cancel"),
        humanActions:get(action), aiActions:get("ai_"+action),
      };
    }
    return {duel:mode("duel","complete"),chat:mode("chat","send"),
      wins:counts.get("duel_ai_win")??0,losses:counts.get("duel_ai_loss")??0};
  }
  return {
    time:Date.now(),views:totals.get("signup_form_view")??0,starts:totals.get("signup_form_start")??0,
    clicks:totals.get("signup_submit_click")??0,submitted:totals.get("signup_form_submit")??0,
    completed:totals.get("sign_up")??0,
    activity:{5:activity(recent),30:activity(totals)},
  };
}

export async function liveEvents() {
  const report=await gaClient();
  if (!report) return null;
  const data=await report("runRealtimeReport",{
    dimensions:[{name:"eventName"},{name:"minutesAgo"}],metrics:[{name:"eventCount"}],
    dimensionFilter:{filter:{fieldName:"eventName",inListFilter:{values:events}}},
    minuteRanges:[{startMinutesAgo:29,endMinutesAgo:0}],
  });
  return summarizeLiveEvents(data.rows??[]);
}
export type LiveReport=ReturnType<typeof summarizeLiveEvents>;
