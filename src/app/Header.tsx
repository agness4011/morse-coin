"use client";

import { LanguageMenu, useLanguage } from "@/app/Language";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Account } from "./Account";

const pages = [
  ["/","동전"], ["/lesson","레슨"], ["/practice","입력 연습"],
  ["/duel","1:1 대결"], ["/chat","랜덤 채팅"],
];

export function Header() {
  const {t}=useLanguage();
  const path=usePathname();
  return <header className="site-header">
    <strong>Morse Coin</strong>
    <nav aria-label={t("주 메뉴")}>{pages.map(([href,title])=>
      <Link key={href} href={href} aria-current={href===path?"page":undefined}>{t(title)}</Link>
    )}</nav>
    <div className="header-tools"><LanguageMenu/><Account/></div>
  </header>;
}
