"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { duel, localMode, subscribeRoom, type Action, type Match } from "@/lib/duel";
import { alphabet, letters, playSignal } from "@/lib/morse";
import "./duel.css";
import { Account } from "../Account";
import { useStudy } from "@/lib/study";

const decode = (code: string) => alphabet.find(k => letters[k].code === code);
const symbols = (code: string) => code.replaceAll(".", "•").replaceAll("-", "−");

export default function Duel() {
  const [match, setMatch] = useState<Match>();
  const [name, setName] = useState<string>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [chat, setChat] = useState(false);
  const channel = useRef<ReturnType<typeof subscribeRoom> | undefined>(undefined);
  const audio = useRef<AudioContext | null>(null);
  const latest = useRef<Match | undefined>(undefined);
  const phase = match?.phase;
  const ready = !!match?.question;
  const active = phase === "live" || phase === "waiting";
  const profile = useStudy(s=>s.profile);
  const nickname = profile?.nick ?? name ?? match?.nick ?? "";

  const send = useCallback(async (action: Action, val = "") => {
    if (action !== "status") setBusy(true);
    try {
      const data = await duel(action,val,latest.current);
      if ("error" in data) {
        setMessage(String(data.error));
        return;
      }
      const prev = latest.current;
      if (data.room !== prev?.room || data.turn !== prev?.turn || data.phase !== prev?.phase) {
        setInput("");
        setChat(false);
        setMessage("");
      }
      if (action !== "status") {
        if (action === "chat" || action === "leave" || data.turn !== prev?.turn) {
          channel.current?.notify();
        }
        setMessage(data.result);
        setInput("");
      }
      latest.current = data;
      setMatch(data);
    } catch {
      setMessage("대결 서버에 연결하지 못했습니다. 잠시 후 다시 시도하세요.");
    } finally {
      if (action !== "status") setBusy(false);
    }
  }, []);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      await send("status");
      if (!stopped) {
        const phase = latest.current?.phase;
        timer = setTimeout(refresh, phase === "live" ? 650 : phase === "waiting" ? 900 : 10000);
      }
    }
    timer = setTimeout(refresh,0);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [send,active]);

  useEffect(() => {
    if (!active || !match?.room || localMode) return;
    channel.current = subscribeRoom(match.room, () => void send("status"));
    return () => {
      channel.current?.close();
      channel.current = undefined;
    };
  }, [active, match?.room, send]);

  useEffect(() => {
    if (phase !== "live" || ready) return;
    const timer = setTimeout(() => void send("status"), (match?.delay ?? 0) + 10);
    return () => clearTimeout(timer);
  }, [phase,ready,match?.delay,send]);

  useEffect(() => () => { void audio.current?.close(); }, []);

  const locked = busy || (!chat && !ready);
  function tap(signal: string) {
    if (locked || input.length >= 4) return;
    const ctx = audio.current ??= new AudioContext();
    playSignal(ctx,signal);
    setInput(input + signal);
    setMessage("");
  }
  function submit() {
    if (!input || locked || (chat && !decode(input))) return;
    void send(chat ? "chat" : "answer",input);
  }

  return (
    <main className="duel">
      <header><strong>Morse Coin</strong>
        {active ? <button disabled={busy} onClick={() => send("leave")}>나가기</button>
          : <nav><Link href="/">동전 학습</Link><Link href="/lesson">레슨</Link><Account /></nav>}
      </header>
      <div className="arena">
        <article className={phase === "live" ? "live" : undefined}>
          <small>02　/　MORSE DUEL</small>
          {match && phase === "live" ? <>
            <div className="scores">
              <span><span>{match.nick}</span> <b>{match.mine}</b></span>
              <small>VS</small>
              <span><b>{match.theirs}</b> <span>{match.opponent}</span></span>
            </div>
            <div className="prompt" aria-live="polite">
              {ready ? <>ROUND {match.turn+1}<h1>{match.question}</h1>이 문자를 모스 부호로 보내세요</>
                : <h2>{match.won === null ? "대결 준비" : match.won ? "내가 먼저 정답! +1점" : "상대가 먼저 정답! +1점"}</h2>}
            </div>
            <div className="mode">
              <button aria-pressed={!chat} onClick={() => {setChat(false);setInput("");}}>정답 입력</button>
              <button aria-pressed={chat} onClick={() => {setChat(true);setInput("");}}>모스 채팅</button>
            </div>
            <div className="player"><b>{symbols(input) || "· · · ·"}</b>
              {chat && input && (decode(input) ?? "없는 문자")}
              <button onClick={() => setInput(input.slice(0,-1))} aria-label="한 글자 지우기">⌫</button>
            </div>
            <div className="pad">
              <button disabled={locked || input.length===4} onClick={() => tap(".")}>• 점</button>
              <button disabled={locked || input.length===4} onClick={() => tap("-")}>− 선</button>
              <button className="primary" disabled={locked || !input || (chat && !decode(input))} onClick={submit}>
                {chat ? "보내기" : "제출"}
              </button>
            </div>
          </> : phase === "waiting" ? <>
            <h1>상대를 찾고 있어요</h1>
            <p>{match?.nick} 님, 상대가 입장하면 대결이 시작됩니다.</p>
            {localMode && <p>시크릿 창에서 이 페이지를 열고 다른 닉네임으로 참여해 보세요.</p>}
            <button disabled={busy} onClick={() => send("leave")}>매칭 취소</button>
          </> : <>
            <h1>{phase === "done" ? match?.won ? "승리했어요!" : "아쉽게 졌어요" :
              phase === "left" ? "대결이 종료됐어요" : "1:1 모스 대결"}</h1>
            {phase === "done" && <h2>{match?.nick} {match?.mine} : {match?.theirs} {match?.opponent}</h2>}
            <p>같은 알파벳을 보고 점과 선을 입력하세요.<br/>
              먼저 정답을 제출하면 1점, 3점을 먼저 모으면 승리해요.</p>
            <form onSubmit={e => {e.preventDefault();void send("join",nickname.trim());}}>
              <label htmlFor="nick">닉네임</label>
              <input id="nick" required readOnly={!!profile} minLength={2} maxLength={12} value={nickname}
                placeholder="한글, 영문, 숫자, 밑줄 2~12자" onChange={e => setName(e.target.value)} />
              <button className="primary" disabled={busy || !match}>{phase==="done" ? "다시 대결하기" : "랜덤 대결 시작"}</button>
            </form>
            <p>{profile ? "누적 점수는 회원 계정에 저장돼요." : "익명 점수는 이 브라우저에 연결돼요. 회원가입하면 점수를 이어갈 수 있어요."}</p>
          </>}
          <p role="status">{message}</p>
          {localMode && <small>로컬 연습 · 개발 서버 재시작 시 기록 초기화</small>}
        </article>
        <aside>
          {active && phase === "live" && <>
            <h2>모스 채팅</h2>
            {!match?.messages?.length && <p>모스 채팅에서 한 글자씩 보내 보세요.</p>}
            <div role="log">{match?.messages?.slice(-6).map((m,i) =>
              <div key={i}><span>{m.nick}</span><b>{symbols(m.code)}　{decode(m.code)}</b></div>)}</div>
          </>}
          <h2>누적 순위 <small>TOP 10</small></h2>
          <p>내 점수　{match?.points ?? 0}점</p>
          {!match?.board.length && <p>첫 정답으로 순위에 올라보세요.</p>}
          {match?.board.map(row => <div className="rank" key={row.nick}>
            <span>{row.place}　{row.nick}</span><b>{row.points}점</b>
          </div>)}
        </aside>
      </div>
    </main>
  );
}
