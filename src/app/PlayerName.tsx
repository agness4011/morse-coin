"use client";

import { useLanguage } from "./Language";
import "flag-icons/css/flag-icons.min.css";

export function PlayerName({nick,country}:{nick:string|null;country?:string}) {
  const {locale}=useLanguage();
  const code=country && /^[A-Z]{2}$/.test(country) ? country : undefined;
  const name=code && new Intl.DisplayNames([locale],{type:"region"}).of(code);
  return <span className="player-name inline-flex min-w-0 max-w-full items-center gap-1.5 align-middle">
    <span title={nick ?? undefined}>{nick}</span>
    {code && <i className={"fi fi-"+code.toLowerCase()} role="img" aria-label={name} title={name}/>}
  </span>;
}
