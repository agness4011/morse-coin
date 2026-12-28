"use client";

import { track, trackHumanMatch } from "@/lib/analytics";
import { recordQueue, useMatchPageMounted, usePracticeFallback } from "@/lib/matchQueue";
import { opponent } from "@/lib/practiceBot";

import { LanguageMenu, useLanguage } from "@/app/Language";


import { useCallback, useEffect, useRef, useState } from "react";
import { duel, localMode, practiceRound, roomUpdates, type Action, type Difficulty, type Match } from "@/lib/duel";
import { MorsePad, decode } from "../MorsePad";
import "./duel.css";
import { Header } from "../Header";
import { MatchWait } from "../LoadingOverlay";
import { PlayerName } from "../PlayerName";
import { useStudy } from "@/lib/study";
import { Button } from "@/components/ui";


const modes = [
  {id:"quick",label:"빠른 매칭",hint:"가장 오래 기다린 상대의 난이도로 대결해요. 둘 다 빠른 매칭이면 난이도는 무작위로 정해져요."},
  {id:"easy",label:"하 · 한 글자",hint:"같은 알파벳을 보고 점과 선을 입력하세요."},
  {id:"medium",label:"중 · 단어",hint:"한 글자씩 제출하세요. 두 사람의 정오가 표시되고, 틀린 글자는 다시 입력해요."},
  {id:"hard",label:"상 · 상식 퀴즈",hint:"영어 답을 모스부호로 입력하세요. 글자마다 확정하고 단어 전체를 제출해요."},
] as const;

function WordProgress({match,word}:{match:Match;word:string}) {
  const {t}=useLanguage();
  return <div className="word-progress">
    {[match.myProgress,match.theirProgress].map((progress,row)=>{
      const count=progress?.count ?? 0;
      return <div key={row}>
        <span>{row?t("상대"):t("나")}</span>
        {[...word].map((letter,i)=><b key={i} data-current={count===i}
          data-wrong={count===i && progress?.wrong}>
          {letter}
          <span>{i<count?"✓":count===i && progress?.wrong?"×":"·"}</span>
        </b>)}
      </div>;
    })}
  </div>;
}

export default function Duel() {
  const mounted=useMatchPageMounted();
  const {locale,t}=useLanguage();
  const [match, setMatch] = useState<Match>();
  const [difficulty,setDifficulty]=useState<Difficulty>("easy");
  const [draft,setDraft]=useState<string[]>([]);
  const [name, setName] = useState<string>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const channel = useRef<ReturnType<typeof roomUpdates> | undefined>(undefined);
  const latest = useRef<Match | undefined>(undefined);
  const switching=useRef(false);
  const phase = match?.phase;
  const ready = !!match?.question;
  const active = phase === "live" || phase === "waiting";
  const mode=modes.find(m=>m.id===(active ? match?.difficulty : difficulty)) ?? modes[0];
  const quiz=mode.id==="hard";
  const profile = useStudy(s=>s.profile);
  const nickname = profile?.nick ?? name ?? match?.nick ?? "";
  const player = (nick:string|null,bot=false) => <PlayerName nick={nick} bot={bot}
    country={nick ? match?.flags?.[nick] ?? (profile?.nick===nick ? profile.country : undefined) : undefined}/>;

  const send = useCallback(async (action: Action|"fallback", val = "", level:Difficulty="easy") => {
    if (switching.current) return;
    if (action !== "status") setBusy(true);
    try {
      const current=latest.current;
      let data:Match;
      if (action==="fallback") {
        if (current?.phase!=="waiting" || !current.room) return;
        switching.current=true;
        const round=await practiceRound("start",current);
        const partner=opponent(current.nick);
        data=round ? {...current,...round,bot:true,opponent:partner.nick,
          flags:{...current.flags,[partner.nick]:partner.country}} : await duel("status");
      } else if (current?.bot && action!=="join") {
        if (current.phase!=="live") return;
        const round=await practiceRound(action,current,val);
        if (latest.current?.phase==="done") return;
        data=round ? {...current,...round} : {...current,phase:"left",room:null,result:""};
      } else {
        data=await duel(action,val,current,level);
      }
      if (!mounted.current) return;
      if ("error" in data) {
        setMessage(String(data.error));
        return;
      }
      if (!data.bot || action==="fallback") recordQueue("duel",data,document.hidden && !data.bot);
      const prev = latest.current;
      const joining=action==="join" && (data.phase==="waiting" || data.phase==="live");
      const difficulty=data.difficulty ?? prev?.difficulty ?? level;
      if (joining && prev?.phase!=="waiting") track("duel_start",{difficulty:level});
      if (data.phase==="live" && (joining || prev?.phase==="waiting")) {
        if (data.bot) track("duel_ai_match",{difficulty});
        else trackHumanMatch(data);
      }
      if (action==="leave" && prev?.phase==="waiting") track("duel_cancel",{difficulty});
      if (data.phase==="done" && prev?.phase==="live" && prev.room===data.room)
        track(data.bot?"duel_ai_complete":"duel_complete",{difficulty,outcome:data.won?"win":"loss"});
      if (data.room !== prev?.room || data.turn !== prev?.turn || data.phase !== prev?.phase || data.difficulty!==prev?.difficulty) {
        setInput("");
        setDraft([]);
        if (joining) setDifficulty(level);
        else if (!prev && data.difficulty && (data.phase==="live" || data.phase==="waiting")) setDifficulty(data.difficulty);
        setMessage("");
      }
      if (action !== "status") {
        if (action === "answer" || action === "leave" || data.turn !== prev?.turn) {
          channel.current?.notify();
        }
        setMessage(data.result);
        setInput("");
      }
      latest.current = data;
      setMatch(data);
      return true;
    } catch (error) {
      if (error && typeof error==="object" && "code" in error && error.code==="PGRST202") {
        setMessage("대결 서버에 005_duel_difficulty.sql 적용이 필요합니다.");
        return;
      }
      setMessage("대결 서버에 연결하지 못했습니다. 잠시 후 다시 시도하세요.");
    } finally {
      if (action==="fallback") switching.current=false;
      if (action !== "status") setBusy(false);
    }
  }, [mounted]);

  usePracticeFallback("duel",phase==="waiting"?match?.room:null,busy,send);

  useEffect(() => {
    if (match?.bot) {
      if (phase!=="live") return;
      const updates=roomUpdates(null,async()=>!!(await send("status")),()=>1500);
      return ()=>updates.close();
    }
    channel.current = roomUpdates(active ? match?.room ?? null : null,
      async () => !!(await send("status")), () => {
        if (!active) return 30000;
        if (localMode) return latest.current?.phase === "live" ? 650 : 900;
        return latest.current?.phase === "live" ? 3000 : 4000;
      }, !latest.current);
    return () => {
      channel.current?.close();
      channel.current = undefined;
    };
  }, [active, match?.room, match?.bot, phase, send]);

  useEffect(() => {
    if (phase !== "live" || ready) return;
    const timer = setTimeout(() => void send("status"), (match?.delay ?? 0) + 10);
    return () => clearTimeout(timer);
  }, [phase,ready,match?.delay,send]);


  const locked = busy || !ready;
  const codes=input?[...draft,input]:draft;
  const isLetter=(code:string)=>/^[A-Z]$/.test(decode(code) ?? "");
  const canSubmit=quiz ? codes.length===match?.length && codes.every(isLetter)
    : !!input;
  function submit() {
    if (!canSubmit || locked) return;
    void send("answer",quiz ? codes.join(" ") : input);
  }
  function separate() {
    if (!isLetter(input)) return;
    setDraft([...draft,input]);
    setInput("");
  }
  function erase() {
    setInput(draft.at(-1) ?? "");
    setDraft(draft.slice(0,-1));
    setMessage("");
  }

  return (
    <main className="duel">
      {active ? <header><strong>Morse Coin</strong><LanguageMenu/><button className="match-action" disabled={busy} onClick={() => send("leave")}>{t("나가기")}</button></header> : <Header/>}
      <div className="arena grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-start gap-[7%] py-[7vh] wrap-anywhere">
        <article className={phase === "live" ? "live" : undefined}>
          {match && phase === "live" ? <>
            <div className="scores">
              <span>{player(match.nick)} <b>{match.mine}</b></span>
              <small>VS</small>
              <span><b>{match.theirs}</b> {player(match.opponent,match.bot)}</span>
            </div>
            <div className={`prompt ${mode.id}`} aria-live="polite">
              <small>ROUND {match.turn+(ready || !match.solution ? 1:0)}</small>
              {match.question ? <>
                {mode.id==="medium" ? <WordProgress match={match} word={match.question}/> :
                  <h1>{locale==="ko" ? match.question : match.localized?.[locale] ?? t(match.question)}</h1>}
                {mode.id==="easy" && t("이 문자를 모스 부호로 보내세요")}
                {quiz && <div className="answer-slots">
                  {Array.from({length:match.length ?? 0},(_,i)=><b key={i} data-current={draft.length===i}>
                    {codes[i] ? decode(codes[i]) ?? "?" : "·"}
                  </b>)}
                </div>}
              </> : <>
                <h2>{match.won === null ? t(mode.label)+" · "+t("대결 준비") : match.won ? t("내가 먼저 정답! +1점") : t("상대가 먼저 정답! +1점")}</h2>
                {match.solution && (mode.id==="medium" ? <WordProgress match={match} word={match.solution}/> : match.solution)}
              </>}
            </div>
            <MorsePad separate={quiz?separate:undefined} separateLabel={quiz?t("글자 확정"):undefined}
              erase={quiz?erase:undefined} limit={quiz && draft.length===match.length?0:4} input={input} change={value=>{setInput(value);setMessage("");}} submit={submit}
              label={t("제출")} locked={locked} canSubmit={canSubmit}/>
          </> : phase === "waiting" ? <>
            <MatchWait key={match?.room} busy={busy} difficulty={mode.id} onLeave={()=>send("leave")}
              onQuick={()=>send("join",match?.nick??nickname.trim(),"quick")}>
              <p>{player(match?.nick ?? null)} {t("님, 상대가 입장하면 대결이 시작됩니다.")}</p>
              {localMode && <p>{t("시크릿 창에서 이 페이지를 열고 다른 닉네임으로 참여해 보세요.")}</p>}
              <Button size="match" disabled={busy} onClick={() => send("leave")}>{t("매칭 취소")}</Button>
            </MatchWait>
          </> : <>
            <h1>{phase === "done" ? match?.won ? t("승리했어요!") : t("아쉽게 졌어요") :
              phase === "left" ? t("대결이 종료됐어요") : t("1:1 모스부호 대결")}</h1>
            {match && phase === "done" && <h2>{player(match.nick)} {match.mine} : {match.theirs} {player(match.opponent,match.bot)}　{match.solution}</h2>}
            {match?.phase==="done" && match.difficulty==="medium" && match.solution &&
              <WordProgress match={match} word={match.solution}/>}
            <div className="difficulty mt-[26px] grid grid-cols-3" role="group" aria-label={t("난이도")}>
              {modes.map(m=><button key={m.id} disabled={busy} aria-pressed={difficulty===m.id}
                onClick={()=>{setDifficulty(m.id);setMessage("");}}>{t(m.label)}</button>)}
            </div>
            <p>{t(mode.hint)}<br/>
              {t("먼저 정답을 제출하면 1점, 3점을 먼저 모으면 승리해요.")}</p>
            <form onSubmit={e => {e.preventDefault();void send("join",nickname.trim(),difficulty);}}>
              {profile ? <div>{t("닉네임")}　{player(profile.nick)}</div> : <>
                <label htmlFor="nick">{t("닉네임")}</label>
                <input id="nick" required minLength={2} maxLength={12} value={nickname}
                  placeholder={t("한글, 영문, 숫자, 밑줄 2~12자")} onChange={e => setName(e.target.value)} />
              </>}
              <Button variant="primary" disabled={busy || !match}>{phase==="done" ? t("다시 대결하기") : t("랜덤 대결 시작")}</Button>
            </form>
            <p>{profile ? t("누적 점수는 회원 계정에 저장돼요.") : t("익명 점수는 이 브라우저에 연결돼요. 회원가입하면 점수를 이어갈 수 있어요.")}</p>
          </>}
          <p role="status">{t(message)}</p>
          {localMode && <small>{t("로컬 연습 · 개발 서버 재시작 시 기록 초기화")}</small>}
        </article>
        <aside>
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
