"use client";

import { LanguageMenu, useLanguage } from "@/app/Language";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Account, type AccountHandle } from "./Account";
import type { Ref } from "react";

const pages = [
  ["/","nav.home"], ["/lesson","nav.lesson"], ["/practice","nav.practice"],
  ["/duel","nav.duel"], ["/chat","nav.chat"], ["/guide","guide.nav"],
] as const;

export function Header({accountRef}:{accountRef?:Ref<AccountHandle>}) {
  const {t}=useLanguage();
  const path=usePathname();
  return <header className="site-header">
    <Link className="home-logo" href="/" aria-label={`Morse Coin · ${t("nav.home")}`}
      onNavigate={()=>{if(path==="/") window.scrollTo(0,0);}}>
      <strong>
        <svg aria-hidden="true" width="38" height="16" viewBox="0 0 38 16" fill="currentColor">
          <path d="M0 0h17v6H0zM21 0h17v6H21zM0 10h11v6H0zM19 10h11v6H19z"/>
          <circle cx="15" cy="13" r="3"/><circle cx="35" cy="13" r="3"/>
        </svg>
        {path !== "/" && "Morse Coin"}
      </strong>
    </Link>
    <nav aria-label={t("nav.menu")}>{pages.map(([href,title])=>
      <Link key={href} href={href} aria-current={href===path?"page":undefined}>{t(title)}</Link>
    )}</nav>
    <div className="header-tools flex items-center gap-2"><LanguageMenu/><Account ref={accountRef}/></div>
  </header>;
}
