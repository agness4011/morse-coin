"use client";

import { useState } from "react";
import { alphabet, letters } from "@/lib/morse";
import { recordStudy, useStudy } from "@/lib/study";
import { MorsePad, symbols, useSignalAudio } from "../MorsePad";
import { Header } from "../Header";

function questions(pool:string[]) {
  const list=[...pool];
  for (let i=list.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list.slice(0,10);
}

export default function Practice() {
  const [round,setRound]=useState<string[]>([]);
  const [answers,setAnswers]=useState<string[]>([]);
  const [input,setInput]=useState("");
  const [hint,setHint]=useState(false);
  const {ready,learned}=useStudy();
  const sound=useSignalAudio();
  const key=round[answers.length];
  const correct=round.filter((k,i)=>answers[i]===letters[k].code);
  const missed=round.filter((k,i)=>answers[i] && answers[i]!==letters[k].code);
  function start(pool:string[]) {
    setRound(questions(pool));
    setAnswers([]);
    setInput("");
    setHint(false);
  }
  function submit() {
    if (!input || !key) return;
    if (input===letters[key].code) recordStudy(key);
    setAnswers([...answers,input]);
    setInput("");
    setHint(false);
  }
  const prev=round[answers.length-1];
  return <main><Header/>
    <article className="radio-panel">
      <small>TRANSMIT　/　A–Z</small>
      <h1>모스 부호 입력 연습</h1>
      {!key ? <>
        {round.length ? <>
          <h2>정답 {correct.length} / {round.length}</h2>
          {missed.length ? <>
            <p>틀린 문자를 눌러 정답 신호를 들어보세요.</p>
            {missed.map(k=><button key={k} className="review" onClick={()=>sound(k)}>
              {k}　{symbols(answers[round.indexOf(k)])} → {symbols(letters[k].code)}　▶
            </button>)}
            <button className="wide" onClick={()=>start(missed)}>오답 다시 연습</button>
          </> : <p>모두 맞혔어요!</p>}
        </> : <p>화면의 알파벳을 점과 선으로 입력하세요. 맞힌 문자는 내 동전에 새겨집니다.</p>}
        <button className="wide primary" disabled={!ready} onClick={()=>start(alphabet)}>랜덤 10문제 시작</button>
        <button className="wide" disabled={!ready || !learned} onClick={()=>start([...learned])}>
          학습한 문자 복습 · {Math.min(learned.length,10)}문제
        </button>
      </> : <>
        <div className="radio-row"><span>{answers.length+1} / {round.length} 문제</span><span>정답 {correct.length}</span></div>
        <div className="practice-letter">{key}</div>
        <div className="radio-row">
          <button onClick={()=>sound(key)}>▶ 듣기</button>
          <button onClick={()=>setHint(!hint)}>{hint ? symbols(letters[key].code) : "힌트 보기"}</button>
        </div>
        <MorsePad input={input} change={setInput} submit={submit} label="제출"/>
        <p role="status">{prev ? prev+" · "+(missed.includes(prev) ? "오답　정답은 "+symbols(letters[prev].code) : "정답!") : "점(.)과 선(-)을 입력하고 Enter로 제출하세요."}</p>
        <button onClick={()=>start([])}>연습 종료</button>
      </>}
    </article>
  </main>;
}
