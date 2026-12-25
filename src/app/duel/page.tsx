"use client";

import { LanguageMenu, useLanguage } from "@/app/Language";


import { useCallback, useEffect, useRef, useState } from "react";
import { duel, localMode, subscribeRoom, type Action, type Match } from "@/lib/duel";
import { MorsePad, decode, symbols } from "../MorsePad";
import "./duel.css";
import { Header } from "../Header";
import { PlayerName } from "../PlayerName";
import { useStudy } from "@/lib/study";


export default function Duel() {
  const {t}=useLanguage();
  const [match, setMatch] = useState<Match>();
  const [name, setName] = useState<string>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [chat, setChat] = useState(false);
  const channel = useRef<ReturnType<typeof subscribeRoom> | undefined>(undefined);
  const latest = useRef<Match | undefined>(undefined);
  const phase = match?.phase;
  const ready = !!match?.question;
  const active = phase === "live" || phase === "waiting";
  const profile = useStudy(s=>s.profile);
  const nickname = profile?.nick ?? name ?? match?.nick ?? "";
  const player = (nick:string|null) => <PlayerName nick={nick}
    country={nick ? match?.flags?.[nick] ?? (profile?.nick===nick ? profile.country : undefined) : undefined}/>;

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


  const locked = busy || (!chat && !ready);
  function submit() {
    if (!input || locked || (chat && !decode(input))) return;
    void send(chat ? "chat" : "answer",input);
  }

  return (
    <main className="duel">
      {active ? <header><strong>Morse Coin</strong><LanguageMenu/><button disabled={busy} onClick={() => send("leave")}>{t("나가기")}</button></header> : <Header/>}
      <div className="arena">
        <article className={phase === "live" ? "live" : undefined}>
          <small>02　/　MORSE DUEL</small>
          {match && phase === "live" ? <>
            <div className="scores">
              <span>{player(match.nick)} <b>{match.mine}</b></span>
              <small>VS</small>
              <span><b>{match.theirs}</b> {player(match.opponent)}</span>
            </div>
            <div className="prompt" aria-live="polite">
              {ready ? <>ROUND {match.turn+1}<h1>{match.question}</h1>{t("이 문자를 모스 부호로 보내세요")}</>
                : <h2>{match.won === null ? t("대결 준비") : match.won ? t("내가 먼저 정답! +1점") : t("상대가 먼저 정답! +1점")}</h2>}
            </div>
            <div className="mode">
              <button aria-pressed={!chat} onClick={() => {setChat(false);setInput("");}}>{t("정답 입력")}</button>
              <button aria-pressed={chat} onClick={() => {setChat(true);setInput("");}}>{t("모스 채팅")}</button>
            </div>
            <MorsePad input={input} change={value=>{setInput(value);setMessage("");}} submit={submit}
              label={chat?t("보내기"):t("제출")} locked={locked} reveal={chat} canSubmit={!!input && (!chat || !!decode(input))}/>
          </> : phase === "waiting" ? <>
            <h1>{t("상대를 찾고 있어요")}</h1>
            <p>{player(match?.nick ?? null)} {t("님, 상대가 입장하면 대결이 시작됩니다.")}</p>
            {localMode && <p>{t("시크릿 창에서 이 페이지를 열고 다른 닉네임으로 참여해 보세요.")}</p>}
            <button disabled={busy} onClick={() => send("leave")}>{t("매칭 취소")}</button>
          </> : <>
            <h1>{phase === "done" ? match?.won ? t("승리했어요!") : t("아쉽게 졌어요") :
              phase === "left" ? t("대결이 종료됐어요") : t("1:1 모스 대결")}</h1>
            {match && phase === "done" && <h2>{player(match.nick)} {match.mine} : {match.theirs} {player(match.opponent)}</h2>}
            <p>{t("같은 알파벳을 보고 점과 선을 입력하세요.")}<br/>
              {t("먼저 정답을 제출하면 1점, 3점을 먼저 모으면 승리해요.")}</p>
            <form onSubmit={e => {e.preventDefault();void send("join",nickname.trim());}}>
              {profile ? <div>{t("닉네임")}　{player(profile.nick)}</div> : <>
                <label htmlFor="nick">{t("닉네임")}</label>
                <input id="nick" required minLength={2} maxLength={12} value={nickname}
                  placeholder={t("한글, 영문, 숫자, 밑줄 2~12자")} onChange={e => setName(e.target.value)} />
              </>}
              <button className="primary" disabled={busy || !match}>{phase==="done" ? t("다시 대결하기") : t("랜덤 대결 시작")}</button>
            </form>
            <p>{profile ? t("누적 점수는 회원 계정에 저장돼요.") : t("익명 점수는 이 브라우저에 연결돼요. 회원가입하면 점수를 이어갈 수 있어요.")}</p>
          </>}
          <p role="status">{t(message)}</p>
          {localMode && <small>{t("로컬 연습 · 개발 서버 재시작 시 기록 초기화")}</small>}
        </article>
        <aside>
          {active && phase === "live" && <>
            <h2>{t("모스 채팅")}</h2>
            {!match?.messages?.length && <p>{t("모스 채팅에서 한 글자씩 보내 보세요.")}</p>}
            <div role="log">{match?.messages?.slice(-6).map((m,i) =>
              <div key={i}>{player(m.nick)}<b>{symbols(m.code)}　{decode(m.code)}</b></div>)}</div>
          </>}
          <h2>{t("누적 순위")} <small>TOP 10</small></h2>
          <p>{t("내 점수")}　{match?.points ?? 0}{t("점")}</p>
          {!match?.board.length && <p>{t("첫 정답으로 순위에 올라보세요.")}</p>}
          {match?.board.map(row => <div className="rank" key={row.nick}>
            <span>{row.place}</span>{player(row.nick)}<b>{row.points}{t("점")}</b>
          </div>)}
        </aside>
      </div>
    </main>
  );
}
