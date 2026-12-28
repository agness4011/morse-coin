"use client";

import { track, trackHumanMatch } from "@/lib/analytics";

import { LanguageMenu, useLanguage } from "@/app/Language";

import { useCallback, useEffect, useRef, useState } from "react";
import { conversation, localMode, roomUpdates, type Conversation } from "@/lib/duel";
import { recordQueue, useMatchPageMounted, usePracticeFallback } from "@/lib/matchQueue";
import { practiceChat } from "@/lib/practiceBot";
import { releaseWaiting } from "@/lib/duel";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { Header } from "../Header";
import { MatchWait } from "../LoadingOverlay";
import { PlayerName } from "../PlayerName";
import { useStudy } from "@/lib/study";
import { MorsePad, decode, symbols, useSignalAudio } from "../MorsePad";
import { Button, Panel } from "@/components/ui";
import "./chat.css";

function read(code:string) {
  return code.split(" ").map(c=>c==="/" ? " " : decode(c)).join("");
}

function Signal({code}:{code:string}) {
  return <div className="encoded" role="img" aria-label={symbols(code)}>
    {code.split(" ").map((letter,i)=><span key={i}>
      {letter==="/" ? "/" : [...letter].map((mark,j)=><i key={j} className={mark==="."?"dot":"dash"}/>)}
    </span>)}
  </div>;
}

const standby:Conversation={phase:"idle",room:null,side:"a",messages:[]};

function ChatRoom({state,busy,send}:{state:Conversation;busy:boolean;send:(value:string)=>Promise<boolean>}) {
  const {t}=useLanguage();
  const preview=state.phase!=="live";
  const [playing,setPlaying]=useState("");
  const playback=useRef<OscillatorNode | null>(null);
  const [draft,setDraft]=useState<string[]>([]);
  const [input,setInput]=useState("");
  const [translate,setTranslate]=useState(true);
  const log=useRef<HTMLDivElement>(null);
  const sound=useSignalAudio();
  const latest=state.messages.at(-1)?.id;
  const partner=state.participants?.[state.side==="a"?"b":"a"];
  useEffect(()=>{
    if (log.current) log.current.scrollTop=log.current.scrollHeight;
  },[latest]);

  const count=draft.filter(c=>c!=="/").length;
  const full=count>=40;
  const valid=!!decode(input);
  const value=[...draft,input].join(" ").trim().replace(/ \/$/,"");
  const canSubmit=!!value && (!input || valid);
  function separate() {
    if (full) return;
    if (valid) {
      setDraft([...draft,input]);
      setInput("");
    } else if (!input && draft.length && draft.at(-1)!=="/") {
      setDraft([...draft,"/"]);
    }
  }
  function monitor(text:string,id:string) {
    track(preview?"chat_preview":"chat_play");
    const tone=sound(text);
    setPlaying(id);
    playback.current=tone;
    tone.onended=()=>{ if(playback.current===tone) setPlaying(""); };
  }
  async function submit() {
    if (preview) {
      if(canSubmit) monitor(read(value),"preview");
      return;
    }
    if (canSubmit && await send(value)) {
      setDraft([]);
      setInput("");
    }
  }
  return <>
    <div className="radio-row">
      <small>{preview?"Standby":state.bot?"Practice":"Online"}</small>
      {!preview && (partner ? <PlayerName {...partner} bot={state.bot}/> : <small>{t("1:1 연결됨")}</small>)}
      <button aria-pressed={translate} onClick={()=>setTranslate(!translate)}>{t("해독")} {translate?t("켜짐"):t("꺼짐")}</button>
    </div>
    <div className="conversation overflow-y-auto px-5.5 font-mono text-[18px] font-medium" ref={log} role="log" aria-label={t("모스 대화")}>
      {preview && <div className="sample" data-active={playing==="sample"}>
        <button onClick={()=>monitor("CQ","sample")} aria-label={t("메시지 신호음 듣기")}>▶</button>
        <div><small>RX　/　{t("미리 듣기")}</small><Signal code="-.-. --.-"/>{translate && "CQ"}</div>
      </div>}
      {!preview && !state.messages.length && <p>{t("상대와 연결됐어요. 점 4개와 점 2개를 각각 확정해 HI를 보내 보세요.")}</p>}
      {state.messages.map(m=><div className={m.sender===state.side?"mine":""} key={m.id} data-active={playing===m.id}>
        <button onClick={()=>monitor(read(m.code),m.id)} aria-label={t("메시지 신호음 듣기")}>▶</button>
        <div><small>{m.sender===state.side?"TX":"RX"}　<PlayerName nick={state.participants?.[m.sender]?.nick ?? (m.sender===state.side?t("나"):t("상대"))}
          country={state.participants?.[m.sender]?.country} bot={state.bot && m.sender!==state.side}/></small>
          <Signal code={m.code}/>
          {translate && <div>{read(m.code)}</div>}
        </div>
      </div>)}
    </div>
    <div className="radio-row draft" data-active={busy || playing==="preview"}><span>TX　{read(draft.join(" ")) || t("보낼 내용")}</span><span>{count} / 40</span></div>
    <MorsePad input={input} change={setInput} reveal limit={full?0:6} label={preview?t("미리 듣기"):t("보내기")}
      locked={busy} canSubmit={canSubmit} submit={submit} separate={separate}
      erase={()=>{const last=draft.at(-1);setDraft(draft.slice(0,-1));setInput(last==="/"?"":last??"");}}/>
    <p>{full ? t("한 메시지에 최대 40자까지 보낼 수 있어요.") :
      input && !valid ? t("아직 완성되지 않은 부호예요. 점이나 선을 추가하거나 지워 보세요.") :
      preview ? t("연결 전에는 입력한 신호가 내 기기에서만 재생됩니다.") : t("점(.) · 선(-) · 글자 확정(Space) · 전송(Enter)")}</p>
  </>;
}

export default function Chat() {
  const mounted=useMatchPageMounted();
  const {t}=useLanguage();
  const {profile,ready}=useStudy();
  const [state,setState]=useState<Conversation>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [ended,setEnded]=useState(false);
  const current=useRef<Conversation | undefined>(undefined);
  const channel=useRef<ReturnType<typeof roomUpdates> | undefined>(undefined);
  const querying=useRef(false);
  const bot=useRef<ReturnType<typeof practiceChat>|null>(null);
  const switching=useRef(false);
  const room=state?.room;
  const request=useCallback(async (action:"status"|"join"|"send"|"leave"|"fallback",val="")=>{
    if (switching.current) return false;
    if (action==="status") {
      if (querying.current) return false;
      querying.current=true;
    } else setBusy(true);
    try {
      if (action==="join") bot.current=null;
      if (action==="fallback") {
        const waiting=current.current;
        if (waiting?.phase!=="waiting" || !waiting.room) return false;
        switching.current=true;
        if (await releaseWaiting("chat",waiting.room)) bot.current=practiceChat(waiting);
      }
      const op=action==="fallback"?"status":action;
      const data=bot.current?bot.current(op,val):await conversation(op,current.current?.room??null,val);
      if (!mounted.current) return false;
      if (action==="leave") bot.current=null;
      if (data.feedback) {setError(data.feedback);return false;}
      if (action==="fallback" || !current.current?.bot) recordQueue("chat",data,document.hidden);
      if (action!=="status" || data.phase==="idle") setError("");
      if (action==="send" || action==="leave") channel.current?.notify();
      const prev=current.current;
      const joining=action==="join" && (data.phase==="waiting" || data.phase==="live");
      if (joining) track("chat_start");
      if (data.phase==="live" && (joining || prev?.phase==="waiting")) {
        if (data.bot) track("chat_ai_match");
        else trackHumanMatch(data);
      }
      if (action==="leave" && prev?.phase==="waiting") track("chat_cancel");
      if (action==="send" && data.phase==="live") track(data.bot?"chat_ai_send":"chat_send");
      setEnded(action==="status" && data.phase==="idle" && !!current.current?.room);
      current.current=data;
      setState(data);
      return action==="status" || data.phase==="live";
    } catch (err) {
      setError(err && typeof err==="object" && "code" in err && err.code==="PGRST202"
        ? "채팅 서버 설정이 필요합니다. 003_chat.sql 적용 여부를 확인하세요."
        : "채팅 서버에 연결하지 못했어요. 잠시 후 다시 시도하세요.");
      return false;
    } finally {
      if (action==="fallback") switching.current=false;
      if (action==="status") querying.current=false;
      else setBusy(false);
    }
  },[mounted]);

  usePracticeFallback("chat",state?.phase==="waiting"?room:null,busy,request);

  useEffect(()=>{
    let mounted=true;
    async function restore() {
      const session=localMode || (await getSupabaseBrowserClient().auth.getSession()).data.session;
      if (session && mounted && !current.current) void request("status");
    }
    void restore().catch(()=>{ /* Missing configuration is reported on join. */ });
    return ()=>{mounted=false;};
  },[request]);
  useEffect(()=>{
    if (state?.bot) {
      const timer=setInterval(()=>void request("status"),400);
      return ()=>clearInterval(timer);
    }
    if (!room) return;
    channel.current=roomUpdates(room,()=>request("status"),
      ()=>localMode ? 900 : current.current?.phase==="waiting" ? 4000 : 9000);
    return ()=>{
      channel.current?.close();
      channel.current=undefined;
    };
  },[room,request,state?.bot]);

  return <main>
    {room || state?.bot ? <header><strong>Morse Coin</strong><LanguageMenu/><button className="match-action" disabled={busy} onClick={()=>request("leave")}>
      {state?.phase==="waiting"?t("매칭 취소"):t("대화 종료")}
    </button></header> : <Header/>}
    <article className={state?.phase==="live"
      ? "chat-layout connected block py-[4vh]"
      : "chat-layout grid grid-cols-[minmax(0,1fr)_minmax(0,1.65fr)] items-start gap-[9%] px-[3%] py-[clamp(36px,11svh,144px)]"}>
      {state?.phase!=="live" && <div className="tuning">
        {state?.phase==="waiting" ? <MatchWait key={room} busy={busy} onLeave={()=>request("leave")}>
          <p>{t("다른 사람이 참여하면 바로 대화가 시작됩니다.")}</p>
        </MatchWait> : <>
          <h1>{ended?t("대화가 끝났어요"):t("랜덤 채팅")}</h1>
          {profile && <PlayerName nick={profile.nick} country={profile.country}/>}
          <p>{t("점과 선으로 문장을 보내고 상대의 신호음을 들어보세요. 해독을 끄면 모스 부호만 보입니다.")}</p>
          <p>{t("회원은 닉네임과 국기가 상대에게 표시됩니다. 비회원은 익명으로 참여합니다. 대화 종료 시 메시지가 삭제됩니다.")}</p>
          <Button variant="primary" size="wide" disabled={busy || !ready} onClick={()=>request("join",profile?"profile":"")}>{ended?t("새 상대 찾기"):t("대화 상대 찾기")}</Button>
        </>}
      </div>}
      <Panel className="chat-panel" as="div">
        <ChatRoom key={state?.phase==="live" ? room : "preview"} state={state ?? standby} busy={busy} send={value=>request("send",value)}/>
      {error && <p role="alert">{t(error)}</p>}
      {localMode && <small>{t("로컬 연습 · 시크릿 창으로 접속해 함께 연습하세요.")}</small>}
      </Panel>
    </article>
  </main>;
}
