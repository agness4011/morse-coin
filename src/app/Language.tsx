"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { create } from "zustand";
import { initialLanguage, languages, loadLanguage, locales, preferredLocale, type Locale, type MessageKey } from "@/i18n/config";
import { useQueue } from "@/lib/matchQueue";
import "./language.css";
import "flag-icons/css/flag-icons.min.css";

const key = "morse-coin.language";
const publicPages = new Set(["/", "/lesson", "/practice", "/duel", "/chat", "/guide", "/updates", "/privacy", "/terms", "/licenses"]);
export const useLanguage = create(() => initialLanguage);
let selection = 0;

async function selectLocale(locale: Locale) {
  const id = ++selection;
  const language = await loadLanguage(locale).catch(() => loadLanguage("en"));
  if (id === selection) useLanguage.setState(language);
}

export function LanguageSync() {
  const {locale,t}=useLanguage();
  const path=usePathname();
  const duel=useQueue("duel");
  const chat=useQueue("chat");
  const alert=duel?.startsWith("live:") || chat?.startsWith("live:") ? t("match.found") : "";
  const titles:Record<string,MessageKey>={"/updates":"updates.history","/privacy":"legal.privacy","/terms":"legal.terms","/licenses":"legal.licenses"};
  const title=t(titles[path] ?? (path.startsWith("/coin/")?"coin.shared":"common.title"));
  useEffect(()=>{
    function urlLocale() {
      const requested = new URLSearchParams(location.search).get("lang");
      return locales.find(code => code === requested);
    }
    function onPopState() {
      const requested = urlLocale();
      if (requested) void selectLocale(requested);
    }
    let saved = null;
    try { saved = localStorage.getItem(key); } catch { /* Storage disabled. */ }
    void selectLocale(urlLocale() ?? preferredLocale(saved, navigator.languages));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  },[]);
  useEffect(()=>{
    document.documentElement.lang=locale;
    document.title=alert ? alert+" · Morse Coin" : "Morse Coin | "+title;
  },[locale,title,path,alert]);
  if (!publicPages.has(path)) return null;
  const url = "https://morse-coin.vercel.app" + path;
  return <>
    <link rel="alternate" hrefLang="x-default" href={url}/>
    {locales.map(code => <link key={code} rel="alternate" hrefLang={code} href={url+"?lang="+code}/>)}
  </>;
}

function Flag({locale}:{locale:Locale}) {
  if (!["ko","ja","zh-CN","en"].includes(locale)) return <i className={"fi fi-"+languages[locale][1]} aria-hidden="true"/>;
  return <svg width="27" height="18" viewBox="0 0 90 60" aria-hidden="true">
    <rect width="90" height="60" fill="white"/>
    {locale==="ja" && <circle cx="45" cy="30" r="18" fill="#bc002d"/>}
    {locale==="ko" && <g transform="translate(45 30)">
      <g transform="rotate(33.69)">
        <circle r="15" fill="#cd2e3a"/>
        <path d="M-15 0a7.5 7.5 0 0 0 15 0a7.5 7.5 0 0 1 15 0a15 15 0 0 1-30 0" fill="#0047a0"/>
      </g>
      {[33.69,146.31,213.69,326.31].map((angle,i)=>
        <g key={angle} transform={`rotate(${angle})`} stroke="#111" strokeWidth="2.5">
          {[0,1,2].map(j=><path key={j} transform={`translate(${23.75+j*3.75})`}
            d={["111","010","000","101"][i][j]==="1"?"M0 -7.5V-0.75M0 0.75V7.5":"M0 -7.5V7.5"}/>)}
        </g>)}
    </g>}
    {locale==="en" && <>
      {Array.from({length:7},(_,i)=><rect key={i} width="90" height={60/13} y={120*i/13} fill="#b22234"/>)}
      <rect width="40" height={420/13} fill="#3c3b6e"/>
      {Array.from({length:9},(_,i)=>Array.from({length:i%2?5:6},(_,j)=>
        <circle key={i+"-"+j} cx={(j+0.5+i%2/2)*40/6} cy={(i+1)*3.23} r="1.1" fill="white"/>))}
    </>}
    {locale==="zh-CN" && <>
      <rect width="90" height="60" fill="#de2910"/>
      {[[15,15,9,0],[30,6,3,59],[36,12,3,82],[36,21,3,106],[30,27,3,128]].map(([x,y,s,a])=>
        <path key={y} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}
          d="M0 -1 .588 .809 -.951 -.309 .951 -.309 -.588 .809Z" fill="#ffde00"/>)}
    </>}
  </svg>;
}

export function LanguageMenu() {
  const {locale,t}=useLanguage();
  const [open,setOpen]=useState(false);
  const root=useRef<HTMLDivElement>(null);
  const toggle=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if (!open) return;
    const close=(event:PointerEvent)=>{
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown",close);
    return ()=>document.removeEventListener("pointerdown",close);
  },[open]);

  return <div className="language relative z-5" ref={root} onBlur={e=>{
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }} onKeyDown={e=>{
    if (e.key==="Escape") { setOpen(false); toggle.current?.focus(); }
  }}>
    <button id="language" ref={toggle} type="button" aria-label={t("common.language")+" · "+languages[locale][0]}
      title={t("common.language")} aria-expanded={open} onClick={()=>setOpen(!open)}>
      <Flag locale={locale}/>
      <svg width="10" height="6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor"/></svg>
    </button>
    {open && <div className="language-list">
      {locales.map(code=><button type="button" lang={code} key={code} aria-pressed={locale===code}
        onClick={()=>{
          void selectLocale(code);
          const url = new URL(location.href);
          if (url.searchParams.has("lang")) {
            url.searchParams.set("lang", code);
            history.replaceState(null, "", url);
          }
          try { localStorage.setItem(key,code); } catch { /* Session only. */ }
          setOpen(false);
          toggle.current?.focus();
        }}>
        <Flag locale={code}/>{languages[code][0]}
      </button>)}
    </div>}
  </div>;
}
