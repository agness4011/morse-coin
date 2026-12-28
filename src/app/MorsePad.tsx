"use client";

import { useLanguage } from "@/app/Language";
import { Button } from "@/components/ui";

import { useEffect, useRef } from "react";
import { codes, defaults, schedule } from "@/lib/cw";
import { playSignal } from "@/lib/morse";

export const symbols = (text: string) => text.replaceAll(".","•").replaceAll("-","−");
const lookup = new Map(Object.entries(codes).filter(([key])=>key).map(([key,code])=>[code,key]));
export const decode = (code: string) => lookup.get(code);

export function useSignalAudio() {
  const context = useRef<AudioContext | null>(null);
  const current = useRef<OscillatorNode | null>(null);
  useEffect(()=>()=>{ void context.current?.close(); },[]);
  return (text: string, raw = false) => {
    const ctx = context.current ??= new AudioContext();
    void ctx.resume();
    current.current?.stop();
    current.current = raw ? playSignal(ctx,text) : schedule(ctx,text,defaults).tone;
    return current.current;
  };
}

type Props = {
  input: string;
  change: (code: string) => void;
  submit: () => void;
  label: string;
  locked?: boolean;
  canSubmit?: boolean;
  reveal?: boolean;
  limit?: number;
  separateLabel?: string;
  separate?: () => void;
  erase?: () => void;
};

export function MorsePad({input,change,submit,label,locked=false,canSubmit=!!input,
  reveal=false,limit=4,separate,separateLabel,erase}:Props) {
  const {t}=useLanguage();
  const sound = useSignalAudio();
  function tap(signal:string) {
    if (locked || input.length>=limit) return;
    sound(signal,true);
    change(input+signal);
  }
  function back() {
    if (input) change(input.slice(0,-1));
    else erase?.();
  }
  useEffect(()=>{
    function handle(event:KeyboardEvent) {
      if (locked || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
        (event.target as HTMLElement)?.closest?.("input,select,textarea,dialog,.language,[contenteditable]")) return;
      const key=event.key;
      if (key==="Enter" && (event.target as HTMLElement)?.closest?.("a,button:not(.signal-pad button)")) return;
      if (![".","-","Enter","Backspace"].includes(key) && !(key===" " && separate)) return;
      event.preventDefault();
      if (event.repeat) return;
      if (key==="Backspace") back();
      else if (key===" ") separate?.();
      else if (key==="Enter") { if (canSubmit) submit(); }
      else tap(key);
    }
    window.addEventListener("keydown",handle);
    return ()=>window.removeEventListener("keydown",handle);
  });
  return <div className="signal-pad contents">
    <div className="player">
      <b aria-live="polite">{symbols(input) || "· · · ·"}</b>
      {reveal && input && <span>{decode(input) ?? "?"}</span>}
      <button disabled={locked} onClick={back} aria-label={t("pad.clear")}>⌫</button>
    </div>
    <div className="pad">
      <button disabled={locked || input.length>=limit} onClick={()=>tap(".")}>{t("pad.dot")}</button>
      <button disabled={locked || input.length>=limit} onClick={()=>tap("-")}>{t("pad.dash")}</button>
      {separate && <button disabled={locked || (!!separateLabel && !decode(input))} onClick={separate}>{separateLabel ?? (input?t("pad.confirm"):t("pad.space"))}</button>}
      <Button variant="primary" disabled={locked || !canSubmit} onClick={submit}>{label}</Button>
    </div>
  </div>;
}
