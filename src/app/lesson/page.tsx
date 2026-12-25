"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { codes, defaults, grade, limits, order, practice, schedule, type Settings } from "@/lib/cw";
import "./lesson.css";
import { Account } from "../Account";
import { useStudy, recordStudy } from "@/lib/study";

const storageKey = "morse-coin.cw.v1";
const levels = Array.from(order.slice(1),(_,i) => i+1);
const format = (seconds: number) => Math.floor(seconds/60)+":"+String(Math.floor(seconds%60)).padStart(2,"0");

export default function Lesson() {
  const {lesson:level,history,ready,profile}=useStudy();
  const [settings,setSettings] = useState(defaults);
  const [playedWith,setPlayedWith] = useState(defaults);
  const [loaded,setLoaded] = useState(false);
  const [notice,setNotice] = useState("");
  const [target,setTarget] = useState("");
  const [input,setInput] = useState("");
  const [result,setResult] = useState<ReturnType<typeof grade>>();
  const [playing,setPlaying] = useState<"sample"|"lesson"|"paused"|"idle">("idle");
  const [elapsed,setElapsed] = useState(0);
  const [duration,setDuration] = useState(0);
  const ctx = useRef<AudioContext | null>(null);
  const active = useRef<ReturnType<typeof schedule> | null>(null);
  const answer = useRef<HTMLTextAreaElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const pool = order.slice(0,level+1);
  const running = playing === "lesson" || playing === "paused";
  const current = level === 1 ? "KM" : order[level];

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || localStorage.getItem("morse-coin.lesson.v1") || "null");
        if (saved?.settings) {
          setSettings({...defaults,...saved.settings});
        }
      } catch { setNotice("저장한 설정을 읽지 못해 기본값으로 시작합니다."); }
      setLoaded(true);
    });
    return () => {
      cancelAnimationFrame(frame);
      active.current = null;
      void ctx.current?.close();
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(storageKey,JSON.stringify({settings})); }
    catch { return; }
  }, [loaded,settings]);

  useEffect(() => {
    if (playing !== "lesson") return;
    const timer = setInterval(() => {
      if (active.current && ctx.current) setElapsed(Math.max(0,ctx.current.currentTime-active.current.start));
    },100);
    return () => clearInterval(timer);
  },[playing]);

  function stop() {
    active.current?.tone.stop();
    active.current = null;
    setPlaying("idle");
  }

  function play(text: string, sample = false) {
    stop();
    setNotice("");
    try {
      const audio = ctx.current ??= new AudioContext();
      void audio.resume();
      const track = schedule(audio,text,settings);
      active.current = track;
      if (!sample) {
        setPlayedWith(settings);
        setDuration(track.duration);
        setElapsed(0);
        answer.current?.focus({preventScroll:true});
      }
      setPlaying(sample ? "sample" : "lesson");
      track.tone.onended = () => {
        if (active.current !== track) return;
        active.current = null;
        setPlaying("idle");
        if (!sample) setElapsed(track.duration);
      };
    } catch { setNotice("신호음을 재생할 수 없습니다. 브라우저의 오디오 설정을 확인하세요."); }
  }

  function changeLevel(next: number) {
    stop();
    recordStudy("",undefined,next);
    setTarget("");
    setInput("");
    setResult(undefined);
    setElapsed(0);
    setDuration(0);
  }

  function start() {
    const text = practice(level,settings);
    setTarget(text);
    setInput("");
    setResult(undefined);
    play(text);
  }

  function submit() {
    stop();
    const report = grade(target,input);
    setResult(report);
    const correct=report.pairs.filter(([a,b])=>a===b).map(([a])=>a).join("");
    recordStudy(correct,{level,score:report.score,speed:playedWith.speed,effective:playedWith.effective},level);
  }

  function adjust(key: keyof Settings, value: number) {
    stop();
    const next = {...settings,[key]:value};
    next.effective = Math.min(next.speed,next.effective);
    setSettings(next);
  }

  return (
    <main className="course">
      <header><strong>Morse Coin</strong><nav><Link href="/">동전</Link><Link href="/duel">1:1 대결</Link><Account /></nav></header>
      <div className="workbench">
        <article>
          <small>KOCH　/　{level} OF 40</small>
          <div className="line">
            <h1>모스 받아쓰기</h1>
            <button disabled={!loaded || running} onClick={() => {stop(); dialog.current?.showModal();}}>CW 설정</button>
          </div>
          <div className="steps">
            <button aria-label="이전 레슨" disabled={running || level===1} onClick={() => changeLevel(level-1)}>‹</button>
            <select aria-label="레슨 선택" disabled={!loaded || running} value={level} onChange={e => changeLevel(+e.target.value)}>
              {levels.map(n => <option key={n} value={n}>레슨 {n}　{n===1 ? "K M" : "+ "+order[n]}</option>)}
            </select>
            <button aria-label="다음 레슨" disabled={running || level===40} onClick={() => changeLevel(level+1)}>›</button>
          </div>
          <div className="summary">{settings.speed} / {settings.effective} WPM　·　{settings.frequency} Hz　·　{settings.length}자 × {settings.groups}그룹</div>
          <div className="listen">
            <div className="line">
            <button className="gold" disabled={!loaded || !ready} onClick={() => {
                if (playing === "lesson") { void ctx.current?.suspend(); setPlaying("paused"); }
                else if (playing === "paused") { void ctx.current?.resume(); setPlaying("lesson"); }
                else start();
              }}>{playing==="lesson" ? "일시정지" : playing==="paused" ? "이어 듣기" : target ? "새 문제" : "▶ 연습 시작"}</button>
              <button disabled={!target} onClick={() => play(target)}>다시 듣기</button>
              <button disabled={playing==="idle"} onClick={stop}>정지</button>
            </div>
            <div className="line meter"><progress aria-label="재생 진행률" value={elapsed} max={duration || 1}/>{format(elapsed)} / {format(duration)}</div>
            <label htmlFor="copy">들리는 문자를 순서대로 입력하세요.</label>
            <textarea id="copy" ref={answer} spellCheck={false} autoComplete="off" autoCorrect="off"
              placeholder="띄어쓰기는 채점에서 제외됩니다." disabled={!target || !!result}
              value={input} maxLength={500} onChange={e => setInput(e.target.value)} />
            {!result && <div className="line">
              <span>{input.replace(/\s/g,"").length}자 입력</span>
              <button className="gold" disabled={!target || !input.trim()} onClick={submit}>채점하기</button>
            </div>}
            {result && <div className="report" role="status">
              <h2>정확도 {result.score}% · 오류 {result.errors}개</h2>
              <p>위는 정답, 아래는 내 입력입니다. 빈칸은 ∅로 표시해요.</p>
              <div className="pairs">{result.pairs.map(([a,b],i) =>
                <span key={i} className={a!==b ? "miss" : ""}>{a || "∅"}<br/>{b || "∅"}</span>)}</div>
              <p>{result.score<90 ? "같은 레슨에서 90%에 도전해 보세요." : level===40 ? "마지막 레슨을 통과했어요!" : "다음 레슨을 시작할 준비가 됐어요."}</p>
              {result.score>=90 && level<40 && <button className="gold" onClick={() => changeLevel(level+1)}>다음 레슨 →</button>}
            </div>}
          </div>
          {notice && <p role="alert">{notice}</p>}
        </article>
        <aside>
          <h2>이번 레슨의 문자</h2>
          <p>금색은 새 문자예요. 눌러서 미리 들어보세요.</p>
          <div className="pool">{Array.from(pool).map(char =>
            <button disabled={running} className={current.includes(char) ? "new" : ""} key={char} onClick={() => play(char,true)}>
              {char}<span>{codes[char].replaceAll(".","•").replaceAll("-","−")}</span>
            </button>)}</div>
          <h2>최근 기록</h2>
          {!history.length && <p>채점하면 {profile ? "계정" : "이 브라우저"}에 기록이 남아요.</p>}
          {history.slice(0,5).map((entry,i) => <div className="line attempt" key={i}>
            레슨 {entry.level}<span>{entry.speed}/{entry.effective} WPM</span><strong>{entry.score}%</strong>
          </div>)}
        </aside>
      </div>
      <dialog ref={dialog} aria-labelledby="cw-title" onClose={stop}>
        <div className="line"><h2 id="cw-title">CW 설정</h2><button onClick={() => dialog.current?.close()}>완료</button></div>
        <p>문자 속도는 점과 선의 길이를 정해요. 실효 속도를 낮추면 문자와 그룹 사이가 길어집니다.</p>
        <p>설정은 레슨에만 적용돼요. 그룹 수와 길이는 새 문제부터 바뀝니다.</p>
        {(Object.keys(limits) as (keyof Settings)[]).map(key => {
          const [min,max,step,label,unit] = limits[key];
          return <label key={key}><span className="line">{label}<strong>{settings[key]} {unit}</strong></span>
            <input type="range" min={min} max={key==="effective" ? settings.speed : max} step={step}
              value={settings[key]} onChange={e => adjust(key,+e.target.value)}/>
          </label>;
        })}
        <div className="line">
          <button onClick={() => {stop();setSettings(defaults);}}>기본값 복원</button>
          <button className="gold" onClick={() => playing==="sample" ? stop() : play("KM MK",true)}>
            {playing==="sample" ? "정지" : "미리 듣기"}
          </button>
        </div>
      </dialog>
    </main>
  );
}
