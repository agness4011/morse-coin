"use client";

import { useRef } from "react";

export default function Home() {
  const audio = useRef<AudioContext | null>(null);

  function play(units: number) {
    const ctx = (audio.current ??= new AudioContext());
    void ctx.resume();
    const tone = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime;
    const end = start + units * 0.12;
    tone.frequency.value = 650;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.12, start + 0.005);
    gain.gain.setValueAtTime(0.12, end - 0.005);
    gain.gain.linearRampToValueAtTime(0, end);
    tone.connect(gain).connect(ctx.destination);
    tone.start(start);
    tone.stop(end);
  }

  return (
    <main>
      <div className="coin" aria-hidden="true">• −</div>
      <h1>Morse Coin</h1>
      <p>점과 선을 눌러 신호 길이를 비교해 보세요.</p>
      <button onClick={() => play(1)}>• 점</button>
      <button onClick={() => play(3)}>− 선</button>
    </main>
  );
}
