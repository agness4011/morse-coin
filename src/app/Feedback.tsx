"use client";

import { track } from "@/lib/analytics";
import { useSignalAudio } from "./MorsePad";
import { decode } from "@/lib/morseText";
import Link from "next/link";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useLanguage } from "./Language";
import { Button, Dialog } from "@/components/ui";
import { Updates } from "./Updates";
import "./feedback.css";

const contact = "morsecoin.contact@gmail.com";
const creatorMessage = "WHEN PLANNING WHAT TO BUILD NEXT, WE REVIEW FEATURE REQUESTS SENT IN MORSE CODE FIRST. TO ALL OMS AROUND THE WORLD, MAY YOUR SIGNALS NEVER FADE.";
function subscribeYear(refresh:()=>void) {
  window.addEventListener("focus",refresh);
  return ()=>window.removeEventListener("focus",refresh);
}
const currentYear = () => new Date().getFullYear();
const categories = {issue:"불편 사항", suggestion:"개선 제안"};

export function Feedback() {
  const year=useSyncExternalStore(subscribeYear,currentYear,()=>null);
  const {t}=useLanguage();
  const path=usePathname();
  const dialog=useRef<HTMLDialogElement>(null);
  const play=useSignalAudio();
  const [tone,setTone]=useState<OscillatorNode|null>(null);
  function stopMessage() {
    if (!tone) return;
    tone.stop();
    setTone(null);
  }
  function toggleMessage() {
    if (tone) return stopMessage();
    const next=play(creatorMessage);
    track("creator_message_play");
    next.onended=()=>setTone(current=>current===next ? null : current);
    setTone(next);
  }
  const [message,setMessage]=useState("");
  const [morse,setMorse]=useState(false);
  const [signals,setSignals]=useState("");
  const input=useRef<HTMLTextAreaElement>(null);
  const tap=useSignalAudio();
  const decoded=decode(signals);
  const invalid=morse && decoded.includes("□");
  const payload=morse ? (decoded ? `[CW] ${decoded}\n${signals.trim()}` : "") : message.trim();
  const canSend=!!payload && !invalid && payload.length<=1000;

  function editSignal(value:string) {
    const field=input.current;
    if (!field) return;
    const {selectionStart,selectionEnd}=field;
    const start=!value && selectionStart===selectionEnd ? Math.max(0,selectionStart-1) : selectionStart;
    const next=signals.slice(0,start)+value+signals.slice(selectionEnd);
    if (next.length>1000) return;
    setSignals(next);
    const cursor=start+value.length;
    requestAnimationFrame(()=>field.setSelectionRange(cursor,cursor));
    if (value==="." || value==="-") {
      stopMessage();
      tap(value,true);
    }
  }
  const [category,setCategory]=useState<keyof typeof categories>("issue");
  const [status,setStatus]=useState<"idle"|"sending"|"sent"|"limited"|"error">("idle");
  const busy=status==="sending";

  async function submit(event:FormEvent) {
    event.preventDefault();
    if (busy || !canSend) return;
    stopMessage();
    setStatus("sending");
    try {
      const client=getSupabaseBrowserClient();
      const {data,error}=await client.auth.getSession();
      if (error) throw error;
      if (!data.session) {
        const signIn=await client.auth.signInAnonymously();
        if (signIn.error) throw signIn.error;
      }
      const result=await client.rpc("submit_feedback",{
        category,message:payload,page:path.startsWith("/coin/")?"/coin":path,
      }).abortSignal(AbortSignal.timeout(12000));
      if (result.error || typeof result.data!=="boolean") throw result.error;
      if (!result.data) { setStatus("limited"); return; }
      if (morse) setSignals("");
      else setMessage("");
      track("feedback_submit",{feedback_type:category});
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  if (path==="/admin") return null;
  return <footer className="site-footer">
    <div className="footer-brand">
      <small>© {year} Morse Coin</small>
      <Updates contact={contact} />
    </div>
    <nav aria-label={t("서비스 안내")}>
      <Link href="/privacy" aria-current={path==="/privacy" ? "page" : undefined}>{t("개인정보처리방침")}</Link>
      <Link href="/terms" aria-current={path==="/terms" ? "page" : undefined}>{t("이용약관")}</Link>
      <Link href="/licenses" aria-current={path==="/licenses" ? "page" : undefined}>{t("라이선스")}</Link>
    </nav>
    <a onClick={()=>track("contact_click")} href={`mailto:${contact}`}>{t("문의 메일")} <span>{contact}</span></a>
    <button onClick={()=>{
      if (status==="sent") setStatus("idle");
      dialog.current?.showModal();
    }}>{t("의견 남기기")} ↗</button>
    <Dialog ref={dialog} className="feedback" barClassName="feedback-title border-b border-solid border-x-0 border-t-0"
      title={t("의견 남기기")} titleId="feedback-title" closeLabel={t("닫기")} closeDisabled={busy}
      onCloseClick={()=>dialog.current?.close()} onClose={stopMessage} aria-labelledby="feedback-title"
      onCancel={e=>{if(busy) e.preventDefault();}}>
      {status==="sent" ? <p role="status">{t("의견을 접수했습니다. 감사합니다!")}</p> :
        <form onSubmit={submit}>
          <fieldset disabled={busy}>
            {(Object.keys(categories) as Array<keyof typeof categories>).map(key=>
              <label key={key}>
                <input type="radio" name="category" checked={category===key} onChange={()=>setCategory(key)}/>
                {t(categories[key])}
              </label>)}
          </fieldset>
          <div className="feedback-mode">
            <button type="button" disabled={busy} aria-pressed={!morse} onClick={()=>setMorse(false)}>{t("일반 입력")}</button>
            <button type="button" disabled={busy} aria-pressed={morse} onClick={()=>setMorse(true)}>{t("모스부호로 의견 남기기")}</button>
          </div>
          <div className="feedback-editor">
          {morse ? <>
            <textarea ref={input} aria-label={t("모스 신호")} value={signals} rows={3}
              disabled={busy} maxLength={1000} spellCheck={false} placeholder="... --- ... / .----"
              onChange={e=>setSignals(e.target.value)}/>
            <div className="feedback-keys">
              <button type="button" disabled={busy} onClick={()=>editSignal(".")}>{t("• 점")}</button>
              <button type="button" disabled={busy} onClick={()=>editSignal("-")}>{t("− 선")}</button>
              <button type="button" disabled={busy} onClick={()=>editSignal(" ")}>{t("글자 구분")}</button>
              <button type="button" disabled={busy} onClick={()=>editSignal(" / ")}>{t("띄어쓰기")}</button>
              <button type="button" disabled={busy} aria-label={t("지우기")} onClick={()=>editSignal("")}>⌫</button>
            </div>
            <output className="feedback-decoded">{decoded || t("글자는 공백으로, 단어는 / 로 구분하세요.")}</output>
          </> :
          <textarea aria-label={t(categories[category])} value={message}
            disabled={busy} required maxLength={1000} rows={6}
            placeholder={t("어떤 점이 불편했거나 어떻게 개선되면 좋을지 알려주세요.")}
            onChange={e=>setMessage(e.target.value)}/>}
          </div>
          <div className="feedback-count">
            {morse && <span>{t("원문과 해독문 함께 전송")} · </span>}
            {morse ? payload.length : message.length} / 1000
          </div>
          {invalid && <p role="alert">{t("변환할 수 없는 부분은 □로 표시됩니다.")}</p>}
          {payload.length>1000 && <p role="alert">{t("전송할 내용을 1,000자 이내로 줄여 주세요.")}</p>}
          <p>{t("개인정보는 적지 마세요. 답변이 필요하면 문의 메일을 이용해 주세요.")}</p>
          <p className="creator-message">
            <button type="button" onClick={toggleMessage} disabled={busy}
              aria-label={tone ? t("정지") : t("제작자의 모스부호 메시지 재생")}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
                <path d={tone ? "M2 2h12v12H2z" : "M3 1v14l12-7z"}/>
              </svg>
            </button>
            {t("제작자의 한 마디입니다.")}
          </p>
          {status==="limited" && <p role="alert">{t("이전 접수 후 30초가 지나면 다시 보낼 수 있어요.")}</p>}
          {status==="error" && <p role="alert">{t("접수하지 못했습니다. 다시 시도하거나 메일로 보내주세요.")} <a href={`mailto:${contact}`}>{contact}</a></p>}
          <Button variant="primary" disabled={busy || !canSend}>{busy?t("보내는 중…"):t("보내기")}</Button>
        </form>}
    </Dialog>
  </footer>;
}
