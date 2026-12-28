"use client";

import { track } from "@/lib/analytics";

import { useLanguage } from "@/app/Language";

import { useState } from "react";
import { alphabet } from "@/lib/morse";
import { codes } from "@/lib/cw";
import { terms, type Copy } from "../guide/data";
import { useStudy } from "@/lib/study";
import { MorsePad, symbols, useSignalAudio } from "../MorsePad";
import { Header } from "../Header";
import { Button, Panel, Row } from "@/components/ui";

const glossary = new Map<string, Copy>(terms.map(term=>[term.code,term.text]));
const signal = (word:string) => [...word].map(char=>codes[char]).join(" ");

function questions(pool:string[]) {
  const list=[...pool];
  for (let i=list.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list.slice(0,10);
}

export default function Practice() {
  const {t}=useLanguage();
  const [abbreviation,setAbbreviation]=useState(false);
  const [parts,setParts]=useState<string[]>([]);
  const [round,setRound]=useState<string[]>([]);
  const [answers,setAnswers]=useState<string[]>([]);
  const [input,setInput]=useState("");
  const [hint,setHint]=useState(false);
  const {ready,learned}=useStudy();
  const sound=useSignalAudio();
  const key=round[answers.length];
  const entry=abbreviation && glossary.get(key);
  const definition=entry && t(entry);
  const correct=round.filter((k,i)=>answers[i]===signal(k));
  const missed=round.filter((k,i)=>answers[i] && answers[i]!==signal(k));
  const more=key && parts.length+1<key.length;
  function start(pool:string[],mode:"random"|"retry"|"review"|"abbreviation"="random") {
    if (pool.length) track("practice_start",{practice_mode:mode});
    setAbbreviation(mode==="abbreviation" || (mode==="retry" && abbreviation));
    setParts([]);
    setRound(questions(pool));
    setAnswers([]);
    setInput("");
    setHint(false);
  }
  function submit() {
    if (!input || !key) return;
    const next=[...parts,input];
    setInput("");
    setHint(false);
    if (more) {
      setParts(next);
      return;
    }
    const answer=next.join(" ");
    if (answers.length+1===round.length) {
      const hits=correct.length+Number(answer===signal(key));
      track("practice_complete",{accuracy:Math.round(hits*100/round.length)});
    }
    setAnswers([...answers,answer]);
    setParts([]);
  }
  function undoLetter() {
    if (!parts.length) return;
    setInput(parts[parts.length-1]);
    setParts(parts.slice(0,-1));
    setHint(false);
  }
  const prev=round[answers.length-1];
  function handleShortcut(heading: HTMLHeadingElement | null) {
    if (!heading) return;
    function switchMode(event: Event) {
      if (!abbreviation) {
        if (!window.confirm(t("practice.confirm"))) {
          event.preventDefault();
          return;
        }
        start([...glossary.keys()],"abbreviation");
      }
      heading?.focus();
    }
    heading.addEventListener("practice:abbreviations", switchMode);
    return () => heading.removeEventListener("practice:abbreviations", switchMode);
  }
  return <main><Header/>
    <Panel className="practice">
      <h1 id={key ? "abbreviations" : undefined} ref={key ? handleShortcut : undefined}
        tabIndex={key ? -1 : undefined}>{t("practice.title")}</h1>
      {!key ? <>
        {round.length ? <>
          <h2>{t("practice.answer")} {correct.length} / {round.length}</h2>
          {missed.length ? <>
            <p>{t(abbreviation ? "practice.missedTerms" : "practice.missed")}</p>
            {missed.map(k=><button key={k} className="review" onClick={()=>sound(k)}>
              {k}　{symbols(answers[round.indexOf(k)])} → {symbols(signal(k))}　▶
            </button>)}
            <Button size="wide" onClick={()=>start(missed,"retry")}>{t("practice.retry")}</Button>
          </> : <p>{t("practice.perfect")}</p>}
        </> : <p>{t("practice.instructions")}</p>}
        <Button variant="primary" size="wide" disabled={!ready} onClick={()=>start(alphabet)}>{t("practice.random")}</Button>
        <Button id="abbreviations" size="wide" onClick={()=>start([...glossary.keys()],"abbreviation")}>{t("practice.abbreviations")}</Button>
        <Button size="wide" disabled={!ready || !learned} onClick={()=>start([...learned],"review")}>
          {t("practice.review")} {Math.min(learned.length,10)}{t("practice.question")}
        </Button>
      </> : <>
        <Row className="radio-row"><span>{answers.length+1} / {round.length} {t("practice.question")}</span><span>{t("practice.answer")} {correct.length}</span></Row>
        {abbreviation ? <>
          <div className="practice-letter practice-term" aria-label={key}>
            {[...key].map((char,i)=><span key={i} aria-current={i===parts.length ? "step" : undefined}>{char}</span>)}
          </div>
          <p className="text-center">{definition}</p>
          <div className="my-3 flex justify-center gap-3 font-mono" aria-live="polite">
            {[...key].map((_,i)=><span key={i}>{parts[i] ? symbols(parts[i]) : "_"}</span>)}
          </div>
        </> : <div className="practice-letter">{key}</div>}
        <Row className="radio-row">
          <Button onClick={()=>sound(key)}>{t("practice.listen")}</Button>
          <Button onClick={()=>{if(!hint) track("practice_hint");setHint(!hint);}}>{hint ? symbols(codes[key[parts.length]]) : t("practice.hint")}</Button>
        </Row>
        <MorsePad input={input} change={setInput} submit={submit} label={t(more ? "common.next" : "duel.submit")}
          limit={abbreviation ? 6 : 4} erase={undoLetter}/>
        {abbreviation && <p>{t("practice.termHint")}</p>}
        <p role="status">{prev ? prev+" · "+(missed.includes(prev) ? t("practice.incorrect")+" "+symbols(signal(prev)) : t("practice.correct")) : !abbreviation && t("practice.input")}</p>
        <Button onClick={()=>start([])}>{t("practice.end")}</Button>
      </>}
    </Panel>
  </main>;
}
