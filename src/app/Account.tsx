"use client";

import { track, type PromptSource } from "@/lib/analytics";
import { GuestPrompt, Streak } from "./StudyProgress";
import { signupTracking } from "./signupTracking";

import { useLanguage } from "@/app/Language";

import Link from "next/link";
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type FormEvent, type Ref } from "react";
import { countries, emailFor, userPattern, nickPattern } from "@/lib/member";
import { coinThreshold, configured, importGuest, loadStudy, logout, useStudy, useMembership, setMembership } from "@/lib/study";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { RecordCoin } from "./RecordCoin";
import { Button, Dialog, Field, Meter } from "@/components/ui";
import { CountryPicker } from "./CountryPicker";

export function StudySession() {
  const {translateResponse}=useLanguage();
  useEffect(()=>{
    if (!configured) { setMembership(false); void loadStudy(); return; }
    const client=getSupabaseBrowserClient();
    let previous: string | null = null;
    const {data}=client.auth.onAuthStateChange((_,session)=>{
      const id=session && !session.user.is_anonymous ? session.user.id : "";
      if (id===previous) return;
      setMembership(!!id);
      previous=id;
      void loadStudy(id);
    });
    return ()=>data.subscription.unsubscribe();
  },[]);
  const warning=useStudy(s=>s.warning);
  return warning ? <div className="save-warning" role="alert">{translateResponse(warning)}</div> : null;
}

export type AccountHandle = {
  join:(source:PromptSource)=>void;
  preview:(source:"home_progress"|"lesson_result"|"header")=>void;
};

export function Account({ref}:{ref?:Ref<AccountHandle>}) {
  const {t,locale,translateResponse}=useLanguage();
  const regions=useMemo(()=>{
    const names=new Intl.DisplayNames([locale],{type:"region"});
    return countries.map(({code})=>({code,name:names.of(code)??code}))
      .sort((a,b)=>a.name.localeCompare(b.name,locale));
  },[locale]);
  const {profile,learned,history,warning}=useStudy();
  const variant=useMembership(s=>s.group);
  const dialog=useRef<HTMLDialogElement>(null);
  const title=useRef<HTMLHeadingElement>(null);
  const [open,setOpen]=useState(false);
  const [signup,setSignup]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [preview,setPreview]=useState(false);
  const origin=useRef<PromptSource|null>(null);
  const [tracking]=useState(signupTracking);
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    function leave(event:PageTransitionEvent) {
      if (!event.persisted) tracking.abandon("leave");
    }
    window.addEventListener("pagehide",leave);
    return ()=>{
      window.removeEventListener("pagehide",leave);
      tracking.abandon("leave");
    };
  },[tracking]);

  useEffect(()=>{
    if (!open || !dialog.current?.open) return;
    const firstInput=dialog.current.querySelector<HTMLInputElement>('input[name="username"]');
    (firstInput ?? title.current)?.focus();
  },[open,preview,signup,profile]);

  function show(view:"login"|"signup"|"preview") {
    setError("");
    setSignup(view==="signup");
    setPreview(view==="preview");
    setOpen(true);
    if (!dialog.current?.open) dialog.current?.showModal();
    dialog.current?.scrollTo(0,0);
  }
  function join(source:PromptSource) {
    origin.current=source;
    track("login_prompt_click",{prompt_source:source});
    tracking.begin(source);
    show("signup");
  }
  function showPreview(source:"home_progress"|"lesson_result"|"header") {
    track("record_preview_open",{preview_source:source});
    show("preview");
  }
  useImperativeHandle(ref,()=>({join,preview:showPreview}));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields=new FormData(e.currentTarget);
    const username=String(fields.get("username")).trim().toLowerCase();
    const password=String(fields.get("password"));
    const nick=String(fields.get("nick")).trim();
    const country=String(fields.get("country"));
    setError("");
    if (signup) Array.from(e.currentTarget.elements).forEach(tracking.complete);
    if (!userPattern.test(username)) {
      if (signup) tracking.invalid("username","format");
      return setError("아이디는 영문, 숫자, 밑줄 3~20자로 입력하세요.");
    }
    if (signup && !nickPattern.test(nick)) {
      tracking.invalid("nick","format");
      return setError("닉네임은 한글, 영문, 숫자, 밑줄 2~12자로 입력하세요.");
    }
    if (signup && new TextEncoder().encode(password).length>72) {
      tracking.invalid("password","bytes");
      return setError("비밀번호는 72바이트까지 입력할 수 있습니다.");
    }
    if (signup) track("signup_form_submit",{prompt_source:origin.current??"header"});
    setBusy(true);
    let created=false;
    try {
      const client=getSupabaseBrowserClient();
      if (signup) {
        let {data:{session}}=await client.auth.getSession();
        if (!session) {
          const guest=await client.auth.signInAnonymously();
          if (guest.error?.status===429) tracking.fail("rate_limit");
          if (guest.error?.status===429) return setError("요청이 너무 많습니다. 잠시 후 다시 시도하세요.");
          session=guest.data.session;
        }
        if (!session?.user.is_anonymous) {
          tracking.fail("session");
          return setError("익명 세션을 시작할 수 없습니다. 잠시 후 다시 시도하세요.");
        }
        const response=await fetch("/api/register",{
          method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},
          body:JSON.stringify({username,password,nick,country}),
        });
        if (!response.ok) {
          tracking.fail(response.status===429?"rate_limit":response.status>=500?"server":"rejected");
          return setError((await response.json().catch(()=>null))?.error || "연결할 수 없습니다. 잠시 후 다시 시도하세요.");
        }
        tracking.success();
        setVisible(false);
        track("sign_up");
        if (origin.current) track("signup_conversion",{prompt_source:origin.current});
        created=true;
      }
      const {data,error}=await client.auth.signInWithPassword({email:emailFor(username),password});
      if (error || !data.user) {
        if (created) {
          setSignup(false);
          return setError("가입되었습니다. 다시 로그인하세요.");
        }
        if (error?.status===429) return setError("요청이 너무 많습니다. 잠시 후 다시 시도하세요.");
        if (!error?.status || error.status>=500) return setError("연결할 수 없습니다. 잠시 후 다시 시도하세요.");
        return setError("아이디 또는 비밀번호를 확인하세요.");
      }
      if (created) await importGuest(data.user.id);
      else {
        track("login");
        if (origin.current) track("login_conversion",{prompt_source:origin.current});
      }
      window.location.reload();
    } catch {
      if (signup && !created) tracking.fail("network");
      setError(created ? "가입은 완료했지만 기록 동기화에 실패했습니다." : "연결할 수 없습니다. 잠시 후 다시 시도하세요.");
    } finally { setBusy(false); }
  }

  return <>
    <button className="account-link" onClick={()=>{origin.current=null;show("login");}}>
      {profile ? t("auth.records") : t("auth.login")}
    </button>
    <Dialog className="account-box" barClassName="account-top" ref={dialog} title={profile ? profile.nick : preview ? t("auth.preview") : signup ? t("auth.signup") : t("auth.login")}
      titleRef={title} aria-label={t("auth.account")} closeLabel={t("auth.close")} closeDisabled={busy} onCloseClick={()=>dialog.current?.close()}
      onClose={()=>{tracking.abandon("close");setVisible(false);setOpen(false);}} onCancel={e=>{if(busy)e.preventDefault();}}>
      {profile || preview ? <>
        {profile && <p>@{profile.username} · {regions.find(c=>c.code===profile.country)?.name}</p>}
        {open && <RecordCoin key={learned} learned={learned} downloadable={!!profile}
          onSaveRequest={profile ? undefined : ()=>join("coin_save")}/>}
        <h3>{t("coin.learned")} {learned.length} / 26</h3>
        <Meter value={learned.length} max={26} />
        <p className="coin-rule">{t("coin.threshold",{score:coinThreshold})}</p>
        <p>{t("auth.recent")} {history[0] ? history[0].level+" · "+history[0].score+"%" : t("auth.noRecords")}</p>
        {open && <Streak location="record"/>}
        <Link href="/lesson" onClick={()=>dialog.current?.close()}>{t("auth.viewRecords")}</Link>
        {profile ? <Button variant="metal" className="account-main" onClick={()=>logout().catch(()=>setError("로그아웃에 실패했습니다."))}>{t("auth.logout")}</Button> :
          <>
            <p className="coin-rule">{t("auth.benefits")}</p>
            {open && <GuestPrompt source="record_preview" onJoin={()=>join("record_preview")}/>}
          </>}
      </> : <form onSubmit={submit} key={open && signup?"signup":"login"}
        onChange={e=>tracking.change(e.target)} onBlur={e=>tracking.complete(e.target)}
        onInvalidCapture={e=>tracking.nativeError(e.target)}>
        <Field label={t("auth.username")}><input name="username" required minLength={3} maxLength={20} autoCapitalize="none" autoComplete="username" placeholder={t("auth.usernameHint")}/></Field>
        <Field label={t("auth.password")} htmlFor="account-password">
          <div className="relative" data-sentry-block="">
            <input id="account-password" name="password" type={signup && visible?"text":"password"} required minLength={8} maxLength={72}
              style={signup?{paddingRight:48}:undefined} autoCapitalize="none" spellCheck={false}
              autoComplete={signup?"new-password":"current-password"} placeholder={t("auth.passwordHint")}/>
            {signup && <button type="button" className="absolute right-0 top-0 h-full w-11 grid place-items-center p-0"
              aria-label={t("auth.showPassword")} aria-pressed={visible} onClick={()=>{tracking.toggle(!visible);setVisible(!visible);}}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/>
                {visible && <path d="M3 3L21 21"/>}
              </svg>
            </button>}
          </div>
        </Field>
        {signup && <>
          <Field label={t("auth.nickname")}><input name="nick" required minLength={2} maxLength={12} autoComplete="nickname" placeholder={t("auth.nicknameHint")}/></Field>
          <Field label={t("auth.country")} htmlFor="account-country" className="relative">
            <button type="button" className="country-help" aria-label={t("guide.country")} aria-describedby="country-tip"
              onClick={e=>e.currentTarget.focus()}
              onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();e.currentTarget.blur();}}}>?</button>
            <span id="country-tip" role="tooltip">{t("auth.countryTooltip")}</span>
            <CountryPicker regions={regions} onChange={tracking.change}/>
          </Field>
          <p>{t("auth.transfer")}</p>
        </>}
        {!configured && <p>{t("auth.setup")}</p>}
        <Button variant="metal" className="account-main" onClick={tracking.click} disabled={busy || !configured}>{busy?t("auth.busy"):signup?t("auth.register"):t("auth.login")}</Button>
        <Button type="button" disabled={busy} onClick={()=>{
          if (!signup) tracking.begin(origin.current??"header");
          else tracking.abandon("login");
          setVisible(false);
          setSignup(!signup);setError("");
        }}>{signup?t("auth.existing"):t("auth.newAccount")}</Button>
        {!signup && variant==="B" && <Button type="button" disabled={busy} onClick={()=>showPreview("header")}>{t("auth.preview")}</Button>}
      </form>}
      {warning && <Button onClick={()=>void logout()}>{t("auth.logout")}</Button>}
      {error && <p role="alert">{translateResponse(error)}</p>}
    </Dialog>
  </>;
}
