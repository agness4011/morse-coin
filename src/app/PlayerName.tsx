"use client";

import { useLanguage } from "./Language";
import "flag-icons/css/flag-icons.min.css";

export function PlayerName({nick,country,bot}:{nick:string|null;country?:string;bot?:boolean}) {
  const {locale,t}=useLanguage();
  const code=country && /^[A-Z]{2}$/.test(country) ? country : undefined;
  const name=code && new Intl.DisplayNames([locale],{type:"region"}).of(code);
  return <span className="player-name inline-flex min-w-0 max-w-full items-center gap-1.5 align-middle">
    <span title={nick ?? undefined}>{nick}</span>
    {code && <i className={"fi fi-"+code.toLowerCase()} role="img" aria-label={name} title={name}/>}
    {bot && <svg className="shrink-0 text-brass" width="18" height="18" viewBox="0 0 24 24"
      role="img" aria-label={t("duel.bot")} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <title>{t("duel.bot")}</title>
      <path d="M12 4v3M2 12v4m20-4v4"/>
      <circle cx="12" cy="3" r="1" fill="currentColor"/>
      <rect x="4" y="7" width="16" height="14" rx="4"/>
      <path d="M9 12v1m6-1v1m-5 4h4"/>
    </svg>}
  </span>;
}
