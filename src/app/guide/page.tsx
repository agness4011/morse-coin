"use client";

import { track } from "@/lib/analytics";

import { useRef, useState } from "react";
import { Header } from "../Header";
import { useLanguage } from "../Language";
import { symbols, useSignalAudio } from "../MorsePad";
import { codes } from "@/lib/cw";
import { history, stations, terms, type Copy } from "./data";
import "flag-icons/css/flag-icons.min.css";
import "./guide.css";

function useGuide() {
  const {locale,t}=useLanguage();
  const index={ko:0,en:1,ja:2,"zh-CN":3}[locale];
  return {locale,t,read:(text:Copy)=>text[index]};
}

const filters=[["all","전체"],["call","교신 약어"],["q","Q 부호"],["tech","무선 기술"]] as const;
const dictionary=terms.map(term=>({...term,morse:[...term.code].map(c=>codes[c]).join(" ")}));
const normalize=(value:string)=>value.toUpperCase().replace(/[·•]/g,".").replace(/[−–—ㅡ]/g,"-").replace(/\s/g,"");

function Glossary() {
  const {t,read}=useGuide();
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
      [code,...text].some(item=>normalize(item).includes(query))));
  return <>
    <div className="guide-search pb-2">
      <svg aria-hidden="true" className="pointer-events-none absolute left-2 text-muted" width="18" height="18"
        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        <circle cx="10" cy="10" r="7"/>
        <path d="m15 15 6 6"/>
      </svg>
      <input ref={searchInput} type="search" value={search} onChange={e=>{if(!search.trim() && e.target.value.trim()) track("guide_search");setSearch(e.target.value);}}
        aria-label={t("용어 검색")} placeholder={t("약어, 뜻 또는 모스부호 검색")} />
      {search && <button type="button" className="guide-clear" aria-label={t("검색어 지우기")}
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
    <div key={filter+":"+query} className="guide-results" role="region" aria-label={t("용어집")} tabIndex={0}>
    {!results.length && <p>{t("검색 결과가 없습니다.")}</p>}
    {results.map(({code,text,morse})=><div className="term" key={code}>
      <div><h2>{code}</h2><span>{symbols(morse)}</span></div>
      <p>{read(text)}</p>
      <button onClick={()=>listen(code)} aria-label={code+" "+t(playing===code?"정지":"미리 듣기")}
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
  const {t,read,locale}=useGuide();
  const [region,setRegion]=useState("KR");
  const names=new Intl.DisplayNames([locale],{type:"region"});
  const station=stations.find(s=>s.region===region)!;
  return <>
    <label className="region-select">
      <i aria-hidden className={"fi fi-"+region.toLowerCase()}/>
      <select aria-label={t("국가 선택")} value={region} onChange={e=>{setRegion(e.target.value);track("guide_country",{guide_region:e.target.value});}}>
        {stations.map(s=><option value={s.region} key={s.region}>{names.of(s.region)}</option>)}
      </select>
    </label>
    <p>{t("개인 아마추어국 입문 기준입니다. 송신 전 관할 기관에서 최신 요건과 허용 주파수·출력·통신 방식을 확인하세요.")}</p>
    <div className="guide-step">
      <small>01</small><div><h2>{t("자격 취득")}</h2>
      <strong>{station.grade}</strong><p>{read(station.qualify)}</p></div>
    </div>
    <div className="guide-step">
      <small>02</small><div><h2>{t("무선국 개설")}</h2><p>{read(station.open)}</p></div>
    </div>
    <div className="guide-links mt-3.5 mb-8">
      {station.links.map(([name,url])=><a key={url} href={url}>{name} ↗</a>)}
    </div>
    <h2>{t("다른 국가 찾기")}</h2>
    <div className="guide-links mt-3.5 mb-8">
      <a href="https://www.itu.int/hub/membership/our-members/directory/?myitu-members-states=true&request=countries">{t("ITU 회원국")} ↗</a>
      <a href="https://www.iaru.org/reference/member-societies/">{t("IARU 각국 연맹")} ↗</a>
    </div>
  </>;
}

function Timeline() {
  const {read}=useGuide();
  return history.map(event=><div className="guide-step" key={event.year}>
    <time>{event.year}</time>
    <div><h2>{read(event.title)}</h2><p>{read(event.text)}</p>
      <a href={event.source}>{event.year===1957?"NASA":"ITU"} ↗</a>
    </div>
  </div>);
}

const sections=["용어집","국가별 개설 안내","무선통신의 역사"];
export default function Guide() {
  const {t}=useLanguage();
  const [section,setSection]=useState(0);
  return <main className={section===0 ? "glossary-page" : undefined}>
    <Header/>
    <div className="guide grid grid-cols-[minmax(230px,1fr)_minmax(0,2fr)] gap-[8%] py-[6vh]">
      <div>
        <h1>{t("무선통신 가이드")}</h1>
        <div className="guide-menu">
          {sections.map((label,i)=><button key={label} aria-pressed={section===i} onClick={()=>{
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
