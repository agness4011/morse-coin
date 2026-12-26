"use client";

import { track } from "@/lib/analytics";

import { useLanguage } from "@/app/Language";

import { useState } from "react";
import { alphabet, letters } from "@/lib/morse";
import { useStudy } from "@/lib/study";
import { MorsePad, symbols, useSignalAudio } from "../MorsePad";
import { Header } from "../Header";
import { Button, Panel, Row } from "@/components/ui";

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
  const [round,setRound]=useState<string[]>([]);
  const [answers,setAnswers]=useState<string[]>([]);
  const [input,setInput]=useState("");
  const [hint,setHint]=useState(false);
  const {ready,learned}=useStudy();
  const sound=useSignalAudio();
  const key=round[answers.length];
  const correct=round.filter((k,i)=>answers[i]===letters[k].code);
  const missed=round.filter((k,i)=>answers[i] && answers[i]!==letters[k].code);
  function start(pool:string[],mode:"random"|"retry"|"review"="random") {
    if (pool.length) track("practice_start",{practice_mode:mode});
    setRound(questions(pool));
    setAnswers([]);
    setInput("");
    setHint(false);
  }
  function submit() {
    if (!input || !key) return;
    if (answers.length+1===round.length) {
      const hits=correct.length+Number(input===letters[key].code);
      track("practice_complete",{accuracy:Math.round(hits*100/round.length)});
    }
    setAnswers([...answers,input]);
    setInput("");
    setHint(false);
  }
  const prev=round[answers.length-1];
  return <main><Header/>
    <Panel className="practice">
      <h1>{t("모스 부호 입력 연습")}</h1>
      {!key ? <>
        {round.length ? <>
          <h2>{t("정답")} {correct.length} / {round.length}</h2>
          {missed.length ? <>
            <p>{t("틀린 문자를 눌러 정답 신호를 들어보세요.")}</p>
            {missed.map(k=><button key={k} className="review" onClick={()=>sound(k)}>
              {k}　{symbols(answers[round.indexOf(k)])} → {symbols(letters[k].code)}　▶
            </button>)}
            <Button size="wide" onClick={()=>start(missed,"retry")}>{t("오답 다시 연습")}</Button>
          </> : <p>{t("모두 맞혔어요!")}</p>}
        </> : <p>{t("화면의 알파벳을 점과 선으로 입력하세요. 틀린 문자는 다시 연습할 수 있어요.")}</p>}
        <Button variant="primary" size="wide" disabled={!ready} onClick={()=>start(alphabet)}>{t("랜덤 10문제 시작")}</Button>
        <Button size="wide" disabled={!ready || !learned} onClick={()=>start([...learned],"review")}>
          {t("학습한 문자 복습 ·")} {Math.min(learned.length,10)}{t("문제")}
        </Button>
      </> : <>
        <Row className="radio-row"><span>{answers.length+1} / {round.length} {t("문제")}</span><span>{t("정답")} {correct.length}</span></Row>
        <div className="practice-letter">{key}</div>
        <Row className="radio-row">
          <Button onClick={()=>sound(key)}>{t("▶ 듣기")}</Button>
          <Button onClick={()=>{if(!hint) track("practice_hint");setHint(!hint);}}>{hint ? symbols(letters[key].code) : t("힌트 보기")}</Button>
        </Row>
        <MorsePad input={input} change={setInput} submit={submit} label={t("제출")}/>
        <p role="status">{prev ? prev+" · "+(missed.includes(prev) ? t("오답　정답은 ")+symbols(letters[prev].code) : t("정답!")) : t("점(.)과 선(-)을 입력하고 Enter로 제출하세요.")}</p>
        <Button onClick={()=>start([])}>{t("연습 종료")}</Button>
      </>}
    </Panel>
  </main>;
}
