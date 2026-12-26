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
  const {t,locale}=useLanguage();
  const [abbreviation,setAbbreviation]=useState(false);
  const [parts,setParts]=useState<string[]>([]);
  const [round,setRound]=useState<string[]>([]);
  const [answers,setAnswers]=useState<string[]>([]);
  const [input,setInput]=useState("");
  const [hint,setHint]=useState(false);
  const {ready,learned}=useStudy();
  const sound=useSignalAudio();
  const key=round[answers.length];
  const definition=abbreviation && glossary.get(key)?.[{ko:0,en:1,ja:2,"zh-CN":3}[locale]];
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
        if (!window.confirm(t("진행 중인 연습을 종료하고 약어 연습을 시작할까요? 현재 라운드의 답안은 사라집니다."))) {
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
        tabIndex={key ? -1 : undefined}>{t("모스 부호 입력 연습")}</h1>
      {!key ? <>
        {round.length ? <>
          <h2>{t("정답")} {correct.length} / {round.length}</h2>
          {missed.length ? <>
            <p>{t(abbreviation ? "틀린 약어를 눌러 정답 신호를 들어보세요." : "틀린 문자를 눌러 정답 신호를 들어보세요.")}</p>
            {missed.map(k=><button key={k} className="review" onClick={()=>sound(k)}>
              {k}　{symbols(answers[round.indexOf(k)])} → {symbols(signal(k))}　▶
            </button>)}
            <Button size="wide" onClick={()=>start(missed,"retry")}>{t("오답 다시 연습")}</Button>
          </> : <p>{t("모두 맞혔어요!")}</p>}
        </> : <p>{t("화면의 알파벳을 점과 선으로 입력하세요. 틀린 문자는 다시 연습할 수 있어요.")}</p>}
        <Button variant="primary" size="wide" disabled={!ready} onClick={()=>start(alphabet)}>{t("랜덤 10문제 시작")}</Button>
        <Button id="abbreviations" size="wide" onClick={()=>start([...glossary.keys()],"abbreviation")}>{t("약어 연습 · 랜덤 10문제")}</Button>
        <Button size="wide" disabled={!ready || !learned} onClick={()=>start([...learned],"review")}>
          {t("학습한 문자 복습 ·")} {Math.min(learned.length,10)}{t("문제")}
        </Button>
      </> : <>
        <Row className="radio-row"><span>{answers.length+1} / {round.length} {t("문제")}</span><span>{t("정답")} {correct.length}</span></Row>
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
          <Button onClick={()=>sound(key)}>{t("▶ 듣기")}</Button>
          <Button onClick={()=>{if(!hint) track("practice_hint");setHint(!hint);}}>{hint ? symbols(codes[key[parts.length]]) : t("힌트 보기")}</Button>
        </Row>
        <MorsePad input={input} change={setInput} submit={submit} label={t(more ? "다음 문자" : "제출")}
          limit={abbreviation ? 6 : 4} erase={undoLetter}/>
        {abbreviation && <p>{t("강조된 글자를 입력하고 Enter로 넘기세요. 마지막 글자에서 약어 전체를 채점합니다.")}</p>}
        <p role="status">{prev ? prev+" · "+(missed.includes(prev) ? t("오답　정답은 ")+symbols(signal(prev)) : t("정답!")) : !abbreviation && t("점(.)과 선(-)을 입력하고 Enter로 제출하세요.")}</p>
        <Button onClick={()=>start([])}>{t("연습 종료")}</Button>
      </>}
    </Panel>
  </main>;
}
