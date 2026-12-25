"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Account } from "./Account";

const pages = [
  ["/","동전"], ["/lesson","레슨"], ["/practice","입력 연습"],
  ["/duel","1:1 대결"], ["/chat","랜덤 채팅"],
];

export function Header() {
  const path=usePathname();
  return <header className="site-header">
    <strong>Morse Coin</strong>
    <nav aria-label="주 메뉴">{pages.map(([href,title])=>
      <Link key={href} href={href} aria-current={href===path?"page":undefined}>{title}</Link>
    )}</nav>
    <Account/>
  </header>;
}
