"use client";

import { LanguageMenu, useLanguage } from "@/app/Language";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Account, type AccountHandle } from "./Account";
import type { Ref } from "react";

const pages = [
  ["/","홈"], ["/lesson","레슨"], ["/practice","입력 연습"],
  ["/duel","1:1 대결"], ["/chat","랜덤 채팅"], ["/guide","가이드"],
];

export function Header({accountRef}:{accountRef?:Ref<AccountHandle>}) {
  const {t}=useLanguage();
  const path=usePathname();
  return <header className="site-header">
    <strong>
      <svg aria-hidden="true" width="38" height="16" viewBox="0 0 38 16" fill="currentColor">
        <path d="M0 0h17v6H0zM21 0h17v6H21zM0 10h11v6H0zM19 10h11v6H19z"/>
        <circle cx="15" cy="13" r="3"/><circle cx="35" cy="13" r="3"/>
      </svg>
      {path !== "/" && "Morse Coin"}
    </strong>
    <nav aria-label={t("주 메뉴")}>{pages.map(([href,title])=>
      <Link key={href} href={href} aria-current={href===path?"page":undefined}>{t(title)}</Link>
    )}</nav>
    <div className="header-tools flex items-center gap-2"><LanguageMenu/><Account ref={accountRef}/></div>
  </header>;
}
