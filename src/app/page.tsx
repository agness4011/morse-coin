"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { alphabet, letters, playSignal } from "@/lib/morse";

const Coin = dynamic(() => import("./Coin"), { ssr: false });

export default function Home() {
  const audio = useRef<AudioContext | null>(null);
  const current = useRef<OscillatorNode | null>(null);
  const [selected, select] = useState("A");
  useEffect(() => () => { void audio.current?.close(); }, []);

  function play(key: string) {
    select(key);
    const ctx = audio.current ??= new AudioContext();
    current.current?.stop();
    current.current = playSignal(ctx, letters[key].code);
  }

  return (
    <main>
      <header><strong>Morse Coin</strong><Link href="/duel">1:1 랜덤 대결 →</Link></header>
      <section>
        <div className="stage"><Coin selected={selected} play={play} /></div>
        <div className="lesson">
          <small>01　/　ALPHABET</small>
          <h1>모스 부호 듣기</h1>
          <p>동전의 알파벳을 눌러 신호음을 들어보세요.<br/>드래그하면 동전을 기울일 수 있어요.</p>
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
              <button key={key} aria-pressed={selected === key} onClick={() => play(key)}>{key}</button>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
