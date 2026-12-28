import { useEffect, useMemo, useRef, useState } from "react";
import { countries } from "@/lib/member";
import { useLanguage } from "./Language";

type Region = {code:string; name:string};
const english = new Intl.DisplayNames(["en"], {type:"region"});
const korean = new Map(countries.map(c=>[c.code,c.name]));
const normalize = (text:string) => text.toLowerCase().normalize("NFD").replace(/[\p{M}\s-]/gu,"");

export function CountryPicker({regions,onChange}:{regions:Region[];onChange:(target:EventTarget)=>void}) {
  const {t}=useLanguage();
  const field=useRef<HTMLInputElement>(null);
  const active=useRef<HTMLLIElement>(null);
  const [code,setCode]=useState("KR");
  const [query,setQuery]=useState<string|null>(null);
  const [index,setIndex]=useState(0);
  const open=query!==null;
  const selected=regions.find(r=>r.code===code)!;
  const options=useMemo(()=>regions.map(r=>({
    ...r, names:[r.name,english.of(r.code)!,korean.get(r.code)!,
      ...(r.code==="KR"?["한국"]:r.code==="US"?["USA"]:[])].map(normalize),
  })),[regions]);
  const search=normalize(query??"");
  const exactCode=options.find(r=>r.code.toLowerCase()===search);
  const matches=options.filter(r=>r.names.some(name=>name.includes(search)) && r!==exactCode);
  if (exactCode) matches.unshift(exactCode);
  const current=matches[index];

  useEffect(()=>{
    if (open) active.current?.scrollIntoView({block:"nearest"});
  },[open,current?.code]);

  function choose(next:string) {
    if (field.current && next!==code) {
      setCode(next);
      onChange(field.current);
    }
    setQuery(null);
  }
  function start() {
    setQuery("");
    setIndex(regions.indexOf(selected));
  }
  return <div className="relative">
    <input ref={field} type="hidden" name="country" value={code} readOnly/>
    <input id="account-country" role="combobox" autoComplete="off" spellCheck={false}
      aria-describedby="country-tip" aria-expanded={open} aria-autocomplete="list"
      aria-controls={open?"country-options":undefined}
      aria-activedescendant={open && current?"country-"+current.code:undefined}
      value={query??selected.name} placeholder={t("auth.countrySearch")}
      onFocus={start} onClick={()=>{if (!open) start();}}
      onChange={e=>{setQuery(e.target.value);setIndex(0);}}
      onBlur={()=>{
        const exact=matches.find(r=>r.code.toLowerCase()===search || r.names.includes(search));
        choose(exact?.code??code);
      }}
      onKeyDown={e=>{
        if (e.nativeEvent.isComposing) return;
        if (e.key==="ArrowDown" || e.key==="ArrowUp") {
          e.preventDefault();
          if (!open) start();
          else if (matches.length) setIndex((index+(e.key==="ArrowDown"?1:-1)+matches.length)%matches.length);
        } else if (open && e.key==="Enter") {
          e.preventDefault();
          if (current) choose(current.code);
        } else if (open && e.key==="Escape") {
          e.preventDefault();
          setQuery(null);
        }
      }}/>
    <svg aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"
      width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M1 1.5 6 6.5 11 1.5"/>
    </svg>
    {open && <ul id="country-options" role="listbox" aria-label={t("guide.country")}>
      {matches.map((r,i)=><li key={r.code} id={"country-"+r.code} role="option"
        ref={i===index?active:null} aria-selected={code===r.code} data-active={i===index}
        onMouseDown={e=>e.preventDefault()} onClick={()=>choose(r.code)}>
        {r.name} <small>{r.code}</small>
      </li>)}
      {!matches.length && <li role="presentation">{t("auth.countryEmpty")}</li>}
    </ul>}
  </div>;
}
