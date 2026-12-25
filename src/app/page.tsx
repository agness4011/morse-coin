"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { alphabet, letters, playSignal } from "@/lib/morse";
import { Account } from "./Account";
import { recordStudy, useStudy } from "@/lib/study";

const Coin = dynamic(() => import("./Coin"), { ssr: false });

export default function Home() {
  const audio = useRef<AudioContext | null>(null);
  const current = useRef<OscillatorNode | null>(null);
  const [selected, select] = useState("A");
  const { learned, ready } = useStudy();
  useEffect(() => () => { void audio.current?.close(); }, []);

  function play(key: string) {
    select(key);
    const ctx = audio.current ??= new AudioContext();
    current.current?.stop();
    current.current = playSignal(ctx, letters[key].code);
    const tone = current.current;
    tone.onended = () => {
      if (tone === current.current && ctx.state !== "closed") recordStudy(key);
    };
  }

  return (
    <main>
      <header><strong>Morse Coin</strong><nav><Link href="/lesson">레슨</Link><Link href="/duel">1:1 대결</Link><Account /></nav></header>
      <section>
        <div className="stage"><Coin selected={selected} learned={learned} play={play} /></div>
        <div className="lesson">
          <small>01　/　ALPHABET</small>
          <h1>모스 부호 듣기</h1>
          <p>신호음을 끝까지 들으면 동전에 금색으로 새겨져요.<br/>좌우로 밀면 동전이 기울어져요.</p>
          <div className="coin-progress">
            <span>{learned.length===26 ? "동전 완성!" : "학습 진도"}</span>
            <progress aria-label="학습한 알파벳" value={learned.length} max={26}/>
            <span>{ready ? learned.length : "…"} / 26</span>
          </div>
          <div className="player">
            <output aria-live="polite">{selected}
              <b>{letters[selected].code.replaceAll(".", "•").replaceAll("-", "−")}</b>
            </output>
            <button className="play" aria-label="다시 듣기" onClick={() => play(selected)}>
              ▶
            </button>
          </div>
          <div className="keys">
            {alphabet.map(key => (
              <button key={key} className={learned.includes(key) ? "learned" : undefined}
                aria-label={learned.includes(key) ? key+" 학습 완료" : key}
                aria-pressed={selected === key} onClick={() => play(key)}>{key}</button>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
