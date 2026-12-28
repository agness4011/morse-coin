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
import { latestVersion } from "@/lib/releases";
import "./feedback.css";

const contact = "morsecoin.contact@gmail.com";
const creatorMessage = "WHEN PLANNING WHAT TO BUILD NEXT, WE REVIEW FEATURE REQUESTS SENT IN MORSE CODE FIRST. TO ALL OMS AROUND THE WORLD, MAY YOUR SIGNALS NEVER FADE.";
function subscribeYear(refresh:()=>void) {
  window.addEventListener("focus",refresh);
  return ()=>window.removeEventListener("focus",refresh);
}
const currentYear = () => new Date().getFullYear();
const categories = {issue:"feedback.issue", suggestion:"feedback.suggestion"} as const;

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
      <span className="site-version">{latestVersion}</span>
    </div>
    <nav aria-label={t("legal.info")}>
      <Link href="/updates" aria-current={path==="/updates" ? "page" : undefined}>{t("updates.history")}</Link>
      <Link href="/privacy" aria-current={path==="/privacy" ? "page" : undefined}>{t("legal.privacy")}</Link>
      <Link href="/terms" aria-current={path==="/terms" ? "page" : undefined}>{t("legal.terms")}</Link>
      <Link href="/licenses" aria-current={path==="/licenses" ? "page" : undefined}>{t("legal.licenses")}</Link>
    </nav>
    <a onClick={()=>track("contact_click")} href={`mailto:${contact}`}>{t("feedback.contact")} <span>{contact}</span></a>
    <button onClick={()=>{
      if (status==="sent") setStatus("idle");
      dialog.current?.showModal();
    }}>{t("feedback.leave")} ↗</button>
    <Dialog ref={dialog} className="feedback" barClassName="feedback-title border-b border-solid border-x-0 border-t-0"
      title={t("feedback.leave")} titleId="feedback-title" closeLabel={t("auth.close")} closeDisabled={busy}
      onCloseClick={()=>dialog.current?.close()} onClose={stopMessage} aria-labelledby="feedback-title"
      onCancel={e=>{if(busy) e.preventDefault();}}>
      {status==="sent" ? <p role="status">{t("feedback.received")}</p> :
        <form onSubmit={submit}>
          <fieldset disabled={busy}>
            {(Object.keys(categories) as Array<keyof typeof categories>).map(key=>
              <label key={key}>
                <input type="radio" name="category" checked={category===key} onChange={()=>setCategory(key)}/>
                {t(categories[key])}
              </label>)}
          </fieldset>
          <div className="feedback-mode">
            <button type="button" disabled={busy} aria-pressed={!morse} onClick={()=>setMorse(false)}>{t("feedback.plain")}</button>
            <button type="button" disabled={busy} aria-pressed={morse} onClick={()=>setMorse(true)}>{t("feedback.morse")}</button>
          </div>
          <div className="feedback-editor">
          {morse ? <>
            <textarea ref={input} aria-label={t("converter.signal")} value={signals} rows={3}
              disabled={busy} maxLength={1000} spellCheck={false} placeholder="... --- ... / .----"
              onChange={e=>setSignals(e.target.value)}/>
            <div className="feedback-keys">
              <button type="button" disabled={busy} onClick={()=>editSignal(".")}>{t("pad.dot")}</button>
              <button type="button" disabled={busy} onClick={()=>editSignal("-")}>{t("pad.dash")}</button>
              <button type="button" disabled={busy} onClick={()=>editSignal(" ")}>{t("feedback.separator")}</button>
              <button type="button" disabled={busy} onClick={()=>editSignal(" / ")}>{t("pad.space")}</button>
              <button type="button" disabled={busy} aria-label={t("pad.clear")} onClick={()=>editSignal("")}>⌫</button>
            </div>
            <output className="feedback-decoded">{decoded || t("feedback.instructions")}</output>
          </> :
          <textarea aria-label={t(categories[category])} value={message}
            disabled={busy} required maxLength={1000} rows={6}
            placeholder={t("feedback.prompt")}
            onChange={e=>setMessage(e.target.value)}/>}
          </div>
          <div className="feedback-count">
            {morse && <span>{t("feedback.includeDecoded")} · </span>}
            {morse ? payload.length : message.length} / 1000
          </div>
          {invalid && <p role="alert">{t("converter.unknown")}</p>}
          {payload.length>1000 && <p role="alert">{t("feedback.limit")}</p>}
          <p>{t("feedback.privacy")}</p>
          <p className="creator-message">
            <button type="button" onClick={toggleMessage} disabled={busy}
              aria-label={tone ? t("lesson.stop") : t("feedback.playCreator")}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
                <path d={tone ? "M2 2h12v12H2z" : "M3 1v14l12-7z"}/>
              </svg>
            </button>
            {t("feedback.creator")}
          </p>
          {status==="limited" && <p role="alert">{t("feedback.cooldown")}</p>}
          {status==="error" && <p role="alert">{t("feedback.failure")} <a href={`mailto:${contact}`}>{contact}</a></p>}
          <Button variant="primary" disabled={busy || !canSend}>{busy?t("feedback.sending"):t("chat.send")}</Button>
        </form>}
    </Dialog>
  </footer>;
}
