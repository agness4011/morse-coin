import type { Conversation } from "./duel";
import { countries } from "./member";
import { decode, encode } from "./morseText";

function pick<T>(items:readonly T[]) {
  return items[Math.floor(Math.random()*items.length)];
}

export function opponent(ownName?:string|null) {
  const name=pick(["Echo","Nova","Pico","Luna","Atlas","Kite","Tango","Rio","Milo","Sora"]);
  const nick=name+Math.floor(10+Math.random()*90);
  return {nick:nick===ownName?nick+"X":nick,country:pick(countries).code};
}

function reply(text:string,partner:ReturnType<typeof opponent>) {
  if (/\b(BYE|73|GOODBYE)\b/.test(text)) return "73 CU";
  if (/\b(NAME|CALL)\b/.test(text)) return "MY NAME IS "+partner.nick.toUpperCase();
  if (/\b(QTH|WHERE|COUNTRY|FROM)\b/.test(text)) return "QTH "+partner.country;
  if (/\b(HOW|HRU)\b/.test(text)) return "I AM FINE TNX AND U";
  if (/\b(TNX|THANKS|TU)\b/.test(text)) return "UR WELCOME";
  if (/\b(HELLO|HI|HEY|CQ)\b/.test(text)) return pick(["HI HOW ARE U","HELLO FROM "+partner.country,"HI QTH?"]);
  if (text==="SOS") return "SOS RECEIVED";
  if (text.length<=3) return "R "+text+" TRY "+pick(["CQ","HI","QTH","73"]);
  return pick(["R TNX","NICE SIGNAL","QSL","WHAT IS UR NAME?","QTH?","GOOD COPY"]);
}

export function practiceChat(waiting:Conversation) {
  const partner=opponent(waiting.participants?.a?.nick);
  let state:Conversation={bot:true,phase:"live",room:null,side:"a",
    participants:{a:waiting.participants?.a,b:partner},messages:[]};
  const pending=[{at:Date.now()+700,text:"HI FROM "+partner.country}];
  function append(sender:"a"|"b",code:string) {
    state={...state,messages:[...state.messages.slice(-29),{id:crypto.randomUUID(),sender,code}]};
  }
  return (action:"status"|"send"|"join"|"leave",value=""):Conversation=>{
    if (action==="leave") return {phase:"idle",room:null,side:"a",messages:[]};
    const now=Date.now();
    while (pending.length && pending[0].at<=now) append("b",encode(pending.shift()!.text));
    if (action==="send") {
      append("a",value);
      pending.push({at:Math.max(now+1000,pending.at(-1)?.at??0)+Math.random()*900,text:reply(decode(value),partner)});
    }
    return state;
  };
}
