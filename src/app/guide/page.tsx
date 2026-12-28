"use client";

import { track } from "@/lib/analytics";

import { useEffect, useRef, useState } from "react";
import { Header } from "../Header";
import { useLanguage } from "../Language";
import { symbols, useSignalAudio } from "../MorsePad";
import { codes } from "@/lib/cw";
import ko from "@/messages/ko.json";
import en from "@/messages/en.json";
import ja from "@/messages/ja.json";
import zh from "@/messages/zh-CN.json";
import { history, stations, terms } from "./data";
import "flag-icons/css/flag-icons.min.css";
import "./guide.css";

const filters=[["all","guide.all"],["call","guide.calls"],["q","guide.signals"],["tech","guide.tech"]] as const;
const dictionary=terms.map(term=>({...term,morse:[...term.code].map(c=>codes[c]).join(" ")}));
const normalize=(value:string)=>value.toUpperCase().replace(/[·•]/g,".").replace(/[−–—ㅡ]/g,"-").replace(/\s/g,"");

function Glossary() {
  const {t}=useLanguage();
  const [search,setSearch]=useState("");
  const searchInput=useRef<HTMLInputElement>(null);
  const [filter,setFilter]=useState("all");
  const [playing,setPlaying]=useState("");
  const sound=useSignalAudio();
  const active=useRef<OscillatorNode|null>(null);
  function listen(code:string) {
    if (code===playing) {active.current?.stop(); return;}
    track("guide_listen");
    const tone=sound(code);
    active.current=tone;
    setPlaying(code);
    tone.onended=()=>{if(active.current===tone) setPlaying("");};
  }
  const query=normalize(search);
  const results=dictionary.filter(({group,code,text,morse})=>
    (filter==="all" || group===filter) &&
    (/^[.-]+$/.test(query) ? normalize(morse)===query :
      [code,t(text),...[ko,en,ja,zh].map(m=>m.glossary[code])].some(item=>normalize(item).includes(query))));
  return <>
    <div className="guide-search pb-2">
      <svg aria-hidden="true" className="pointer-events-none absolute left-2 text-muted" width="18" height="18"
        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        <circle cx="10" cy="10" r="7"/>
        <path d="m15 15 6 6"/>
      </svg>
      <input ref={searchInput} type="search" value={search} onChange={e=>{if(!search.trim() && e.target.value.trim()) track("guide_search");setSearch(e.target.value);}}
        aria-label={t("guide.search")} placeholder={t("guide.placeholder")} />
      {search && <button type="button" className="guide-clear" aria-label={t("guide.clear")}
        onClick={()=>{setSearch("");searchInput.current?.focus();}}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M5 5l14 14M19 5L5 19"/>
        </svg>
      </button>}
      <span role="status">{results.length} / {terms.length}</span>
    </div>
    <div className="guide-filter mt-1.5 mb-4">
      {filters.map(([key,label])=><button key={key} aria-pressed={filter===key} onClick={()=>setFilter(key)}>{t(label)}</button>)}
    </div>
    <div key={filter+":"+query} className="guide-results" role="region" aria-label={t("guide.glossary")} tabIndex={0}>
    {!results.length && <p>{t("guide.empty")}</p>}
    {results.map(({code,text,morse})=><div className="term" key={code}>
      <div><h2>{code}</h2><span>{symbols(morse)}</span></div>
      <p>{t(text)}</p>
      <button onClick={()=>listen(code)} aria-label={code+" "+t(playing===code?"lesson.stop":"lesson.preview")}
        aria-pressed={playing===code}>{playing===code?"■":"▶"}</button>
    </div>)}
    <div className="guide-links mt-3.5 mb-8">
      <a href="https://www.itu.int/rec/R-REC-M.1677/en">ITU · Morse ↗</a>
      <a href="https://www2.arrl.org/files/file/Get%20on%20the%20Air/Comm%20w%20Other%20Hams-Q%20Signals.pdf">ARRL · Q Signals ↗</a>
      <a href="https://www.itu.int/rec/R-REC-V.431/en">ITU · Bands ↗</a>
    </div>
    </div>
  </>;
}

function StationGuide() {
  const {t,locale}=useLanguage();
  const [region,setRegion]=useState("KR");
  const names=new Intl.DisplayNames([locale],{type:"region"});
  const station=stations.find(s=>s.region===region)!;
  return <>
    <label className="region-select">
      <i aria-hidden className={"fi fi-"+region.toLowerCase()}/>
      <select aria-label={t("guide.country")} value={region} onChange={e=>{setRegion(e.target.value);track("guide_country",{guide_region:e.target.value});}}>
        {stations.map(s=><option value={s.region} key={s.region}>{names.of(s.region)}</option>)}
      </select>
    </label>
    <p>{t("guide.requirements")}</p>
    <div className="guide-step">
      <small>01</small><div><h2>{t("guide.qualify")}</h2>
      <strong>{station.grade}</strong><p>{t(station.qualify)}</p></div>
    </div>
    <div className="guide-step">
      <small>02</small><div><h2>{t("guide.open")}</h2><p>{t(station.open)}</p></div>
    </div>
    <div className="guide-links mt-3.5 mb-8">
      {station.links.map(([name,url])=><a key={url} href={url}>{name} ↗</a>)}
    </div>
    <h2>{t("guide.other")}</h2>
    <div className="guide-links mt-3.5 mb-8">
      <a href="https://www.itu.int/hub/membership/our-members/directory/?myitu-members-states=true&request=countries">{t("guide.itu")} ↗</a>
      <a href="https://www.iaru.org/reference/member-societies/">{t("guide.iaru")} ↗</a>
    </div>
  </>;
}

function Timeline() {
  const {t}=useLanguage();
  return history.map(event=><div className="guide-step" key={event.year}>
    <time>{event.year}</time>
    <div><h2>{t(event.title)}</h2><p>{t(event.text)}</p>
      <a href={event.source}>{event.year===1957?"NASA":"ITU"} ↗</a>
    </div>
  </div>);
}

const sections=["guide.glossary","guide.stations","guide.history"] as const;
export default function Guide() {
  const {t}=useLanguage();
  const [section,setSection]=useState(0);
  useEffect(()=>{
    const sync = () => setSection(location.hash==="#stations" ? 1 : 0);
    sync();
    window.addEventListener("hashchange",sync);
    return ()=>window.removeEventListener("hashchange",sync);
  },[]);
  return <main className={section===0 ? "glossary-page" : undefined}>
    <Header/>
    <div className="guide grid grid-cols-[minmax(230px,1fr)_minmax(0,2fr)] gap-[8%] py-[6vh]">
      <div>
        <h1>{t("guide.title")}</h1>
        <div className="guide-menu">
          {sections.map((label,i)=><button key={label} id={["glossary","stations","history"][i]} aria-pressed={section===i} onClick={()=>{
            if(i!==section) track("guide_section",{guide_section:(["glossary","licensing","history"] as const)[i]});
            setSection(i);
          }}>
            <span>0{i+1}</span>{t(label)}
          </button>)}
        </div>
      </div>
      <article aria-label={t(sections[section])}>
        {section===0 ? <Glossary/> : section===1 ? <StationGuide/> : <Timeline/>}
      </article>
    </div>
  </main>;
}
