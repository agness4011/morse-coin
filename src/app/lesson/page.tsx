"use client";

import { track } from "@/lib/analytics";

import { useLanguage } from "@/app/Language";


import { useEffect, useRef, useState } from "react";
import { codes, defaults, grade, limits, order, practice, schedule, type Settings } from "@/lib/cw";
import "./lesson.css";
import MorseConverter from "./MorseConverter";
import { Activity } from "./Activity";
import { Header } from "../Header";
import { useStudy, recordStudy, coinThreshold, localDay, studyStreak } from "@/lib/study";
import type { AccountHandle } from "../Account";
import { StudyProgress } from "../StudyProgress";
import { Button, Meter, Row } from "@/components/ui";

const storageKey = "morse-coin.cw.v1";
const levels = Array.from(order.slice(1),(_,i) => i+1);
const format = (seconds: number) => Math.floor(seconds/60)+":"+String(Math.floor(seconds%60)).padStart(2,"0");

export default function Lesson() {
  const account=useRef<AccountHandle>(null);
  const {t,translateResponse}=useLanguage();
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
    track("lesson_start",{lesson_level:level,wpm:settings.speed});
    setTarget(text);
    setInput("");
    setResult(undefined);
    play(text);
  }

  function submit() {
    stop();
    const report = grade(target,input);
    track("lesson_submit",{lesson_level:level,wpm:playedWith.speed,accuracy:report.score});
    setResult(report);
    const correct=report.pairs.filter(([a,b])=>a===b).map(([a])=>a).join("");
    const today=localDay();
    const firstToday=!useStudy.getState().activity[today];
    recordStudy(correct,{level,score:report.score,speed:playedWith.speed,effective:playedWith.effective},level);
    if (ready && firstToday) track("streak_extended",{streak_days:studyStreak(useStudy.getState().activity,today)});
  }

  function adjust(key: keyof Settings, value: number) {
    stop();
    const next = {...settings,[key]:value};
    next.effective = Math.min(next.speed,next.effective);
    setSettings(next);
  }

  return (
    <main className="course">
      <Header accountRef={account}/>
      <div className="workbench grid grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)] gap-[6%] py-[6vh]">
        <article>
          <Row className="line">
            <h1>{t("common.dictation")}</h1>
            <Button disabled={!loaded || running} onClick={() => {stop(); track("cw_settings_open"); dialog.current?.showModal();}}>{t("lesson.settings")}</Button>
          </Row>
          <div className="steps mt-4 grid grid-cols-[48px_1fr_48px] gap-2">
            <button aria-label={t("lesson.previous")} disabled={running || level===1} onClick={() => changeLevel(level-1)} />
            <select aria-label={t("lesson.select")} disabled={!loaded || running} value={level} onChange={e => changeLevel(+e.target.value)}>
              {levels.map(n => <option key={n} value={n}>{t("nav.lesson")} {n}　{n===1 ? "K M" : "+ "+order[n]}</option>)}
            </select>
            <button aria-label={t("lesson.next")} disabled={running || level===40} onClick={() => changeLevel(level+1)} />
          </div>
          <div className="summary">{settings.speed} / {settings.effective} WPM　·　{settings.frequency} Hz　·　{settings.length}{t("lesson.letters")} {settings.groups}{t("lesson.groups")}</div>
          <div className="listen">
            <Row className="line">
            <Button variant="primary" disabled={!loaded || !ready} onClick={() => {
                if (playing === "lesson") { void ctx.current?.suspend(); setPlaying("paused"); }
                else if (playing === "paused") { void ctx.current?.resume(); setPlaying("lesson"); }
                else start();
              }}>{playing==="lesson" ? t("lesson.pause") : playing==="paused" ? t("lesson.resume") : target ? t("lesson.newProblem") : t("lesson.start")}</Button>
              <Button disabled={!target} onClick={() => {track("lesson_replay");play(target);}}>{t("coin.replay")}</Button>
              <Button disabled={playing==="idle"} onClick={stop}>{t("lesson.stop")}</Button>
            </Row>
            <Row className="line meter"><Meter label={t("lesson.progress")} value={elapsed} max={duration || 1}/>{format(elapsed)} / {format(duration)}</Row>
            <label htmlFor="copy">{t("lesson.input")}</label>
            <textarea id="copy" ref={answer} spellCheck={false} autoComplete="off" autoCorrect="off"
              placeholder={t("lesson.spaces")} disabled={!target || !!result}
              value={input} maxLength={500} onChange={e => setInput(e.target.value)} />
            {!result && <Row className="line">
              <span>{input.replace(/\s/g,"").length}{t("lesson.typed")}</span>
              <Button variant="primary" disabled={!target || !input.trim()} onClick={submit}>{t("lesson.submit")}</Button>
            </Row>}
            {result && <div className="report" role="status">
              <h2>{t("lesson.result",{score:result.score,errors:result.errors})}</h2>
              <p>{t("lesson.compare")}</p>
              <div className="pairs flex flex-wrap gap-1">{result.pairs.map(([a,b],i) =>
                <span key={i} className={a!==b ? "miss" : ""}>{a || "∅"}<br/>{b || "∅"}</span>)}</div>
              <p>{result.score<90 ? t("lesson.promote") : level===40 ? t("lesson.passed") : t("lesson.nextReady")}</p>
              {result.score>=90 && level<40 && <Button variant="primary" onClick={() => changeLevel(level+1)}>{t("lesson.proceed")}</Button>}
              {result.score>=coinThreshold && <StudyProgress source="lesson_result" account={account}/>}
            </div>}
          </div>
          {notice && <p role="alert">{translateResponse(notice)}</p>}
          <MorseConverter />
        </article>
        <aside>
          <h2>{t("lesson.characters")}</h2>
          <p>{t("lesson.newLetters")}</p>
          <div className="pool mb-7 grid grid-cols-[repeat(auto-fit,minmax(80px,1fr))] gap-1.5">{Array.from(pool).map(char =>
            <button disabled={running} className={current.includes(char) ? "new" : ""} key={char} onClick={() => play(char,true)}>
              {char}<span>{codes[char].replaceAll(".","•").replaceAll("-","−")}</span>
            </button>)}</div>
          <h2>{t("lesson.recent")}</h2>
          {!history.length && <p>{profile ? t("lesson.savedAccount") : t("lesson.savedBrowser")}</p>}
          {history.slice(0,5).map((entry,i) => <Row className="line attempt" key={i}>
            {t("nav.lesson")} {entry.level}<span>{entry.speed}/{entry.effective} WPM</span><strong>{entry.score}%</strong>
          </Row>)}
          {ready && <Activity/>}
        </aside>
      </div>
      <dialog ref={dialog} aria-labelledby="cw-title" onClose={stop}>
        <Row className="line"><h2 id="cw-title">{t("lesson.settings")}</h2><Button onClick={() => dialog.current?.close()}>{t("lesson.done")}</Button></Row>
        <p>{t("lesson.speedHint")}</p>
        <p>{t("lesson.settingsHint")}</p>
        {(Object.keys(limits) as (keyof Settings)[]).map(key => {
          const [min,max,step,label,unit] = limits[key];
          return <label key={key}><Row className="line">{t(label)}<strong>{settings[key]} {unit==="Hz" || unit==="WPM" || unit==="%" ? unit : t(unit)}</strong></Row>
            <input type="range" min={min} max={key==="effective" ? settings.speed : max} step={step}
              value={settings[key]} onChange={e => adjust(key,+e.target.value)}/>
          </label>;
        })}
        <Row className="line">
          <Button onClick={() => {stop();setSettings(defaults);}}>{t("lesson.reset")}</Button>
          <Button variant="primary" onClick={() => playing==="sample" ? stop() : play("KM MK",true)}>
            {playing==="sample" ? t("lesson.stop") : t("lesson.preview")}
          </Button>
        </Row>
      </dialog>
    </main>
  );
}
