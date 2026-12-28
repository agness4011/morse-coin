"use client";

import { track } from "@/lib/analytics";

import { useLanguage } from "@/app/Language";

import "./receiver.css";
import dynamic from "next/dynamic";

import { useEffect, useRef, useState } from "react";
import { alphabet, letters, playSignal } from "@/lib/morse";
import { Header } from "./Header";
import type { AccountHandle } from "./Account";
import { StudyProgress } from "./StudyProgress";
import { LoadingOverlay } from "./LoadingOverlay";
import { useStudy } from "@/lib/study";

const Coin = dynamic(() => import("./Coin"), { ssr: false, loading: LoadingOverlay });

// Stencil lettering with open joins and a split at each round counter.
const roundO = (x:number) => <>
  <ellipse cx={x} cy="52" rx="41" ry="46"/>
  <path stroke="var(--paper)" strokeWidth="2" d={`M${x} 0V104`}/>
</>;

const glyphs = [
  ["M",0,115,() => <><path d="M6 102V2 M106 2V102"/><path fill="currentColor" stroke="none" d="M13 2H25L56 82 87 2H99L61 102H51Z"/></>],
  ["O",115,215,() => roundO(165)],
  ["R",215,312,() => <path d="M224 2V102 M232 8H274C313 8 313 55 274 55H232 M267 56L303 100"/>],
  ["S",312,404,() => <path d="M392 29C389 -4 322 -1 322 29C322 60 394 43 394 74C394 106 321 106 320 73"/>],
  ["E",404,489,() => <path d="M413 2V102 M421 8H486 M421 51H480 M421 96H486"/>],
  ["C",555,658,() => <><path d="M647 35C637 -10 565 -5 565 52C565 109 637 114 647 69"/><path stroke="var(--paper)" strokeWidth="2" d="M556 52h18"/></>],
  ["O",658,760,() => roundO(710)],
  ["I",760,781,() => <path d="M769 2V102"/>],
  ["N",781,884,() => <><path d="M792 2V102 M878 2V102"/><path fill="currentColor" stroke="none" d="M799 2H812L871 86V102H869L799 4Z"/></>],
] as const;

function Wordmark({play,active}:{play:(key:string,index:number)=>void;active:number|null}) {
  return <div className="wordmark relative aspect-[884/104] mt-[1.8vw]" role="group" aria-label="Morse Coin">
    {glyphs.map(([letter,left,right,draw],index)=>
      <button key={left} aria-label={letter+" "+letters[letter].code} data-playing={active===index}
        style={{left:left/884*100+"%",width:(right-left)/884*100+"%",animationDelay:`${120+index*75}ms`}}
        onClick={()=>play(letter,index)}>
        <svg viewBox={`${left} 0 ${right-left} 104`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="11">
          {draw()}
        </svg>
      </button>
    )}
  </div>;
}

export default function Home() {
  const account=useRef<AccountHandle>(null);
  const {t}=useLanguage();
  const audio = useRef<AudioContext | null>(null);
  const current = useRef<OscillatorNode | null>(null);
  const [activeGlyph,setActiveGlyph]=useState<number|null>(null);
  const [colored,setColored]=useState(false);
  const [playing,setPlaying] = useState(false);
  const [selected, select] = useState("A");
  const { learned, ready } = useStudy();
  useEffect(() => () => { void audio.current?.close(); }, []);

  function play(key: string, index:number|null=null, control:"coin"|"alphabet"|"next"|"previous"|"replay"="alphabet") {
    track("coin_click",{letter:key,control:index===null?control:"wordmark"});
    setActiveGlyph(index);
    setColored(true);
    select(key);
    const ctx = audio.current ??= new AudioContext();
    current.current?.stop();
    const tone = playSignal(ctx, letters[key].code);
    current.current = tone;
    setPlaying(true);
    tone.onended = () => { if(current.current===tone) setPlaying(false); };
  }

  return (
    <main className="exhibit">
      <Header accountRef={account}/>
      <Wordmark play={play} active={playing ? activeGlyph : null}/>
      <section className="receiver">
        <figure>
          <div className="stage relative mx-auto aspect-square w-[min(100%,max(480px,100svh_-_22vw_-_48px))]" data-colored={colored}>
            <Coin selected={selected} learned={learned} play={key=>play(key,null,"coin")} activate={()=>setColored(true)}/>
        </div>
        <figcaption>⟷　{t("common.rotate")}</figcaption>
        </figure>
        <div className="lesson">
          <small>{String(alphabet.indexOf(selected)+1).padStart(2,"0")} / 26</small>
          <h1>{t("coin.listen")}</h1>
          <p>{t("coin.tap")}</p>
          <div className="readout" data-playing={playing}>
            <output aria-live="polite"><span className="letter">{selected}</span>
              <span className="marks" aria-label={letters[selected].code} role="img">
                {[...letters[selected].code].map((c,i)=><i key={i} className={c==="."?"dot":"dash"}/>)}
              </span>
            </output>
            <button className="play" aria-label={t("coin.replay")} onClick={() => play(selected,null,"replay")}>
              <svg width="20" height="20" aria-hidden="true"><path d="M4 1v18L19 10Z" fill="currentColor"/></svg>
            </button>
          </div>
          <div className="keys">
            {alphabet.map(key => (
              <button key={key} className={learned.includes(key) ? "learned" : undefined}
                aria-label={learned.includes(key) ? key+" "+t("coin.mastered") : key}
                aria-pressed={selected === key} onClick={() => play(key)}>{key}</button>
            ))}
            {[-1,1].map(step=><button className="step-key" key={step} aria-label={step<0?t("common.previous"):t("common.next")}
              onClick={()=>play(alphabet[(alphabet.indexOf(selected)+step+26)%26],null,step<0?"previous":"next")}>{step<0?"←":"→"}</button>)}
          </div>
          <div className="coin-progress">
            <span>{learned.length===26 ? t("coin.complete") : t("coin.progress")}</span>
            <span>{ready ? learned.length : "…"} / 26</span>
            <div role="progressbar" aria-label={t("coin.learned")} aria-valuenow={learned.length} aria-valuemax={26}>
              {alphabet.map((key,i)=><i key={key} data-filled={i<learned.length}/>)}
            </div>
          </div>
          <StudyProgress source="home_progress" account={account}/>
        </div>
      </section>
    </main>
  );
}
