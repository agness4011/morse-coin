"use client";

import { LanguageMenu, useLanguage } from "@/app/Language";
import Link from "next/link";
import { RecordCoin } from "../../RecordCoin";
export function Shared({learned}:{learned:string}) {
  const {t}=useLanguage();
  return <main className="shared-coin">
    <LanguageMenu/>
    <small>MORSE COIN</small>
    <h1>{t("coin.shared")}</h1>
    <RecordCoin learned={learned}/>
    <h2>{t("coin.learned")} {learned.length} / 26</h2>
    <p>{t("coin.description")}</p>
    <Link href="/">{t("coin.create")}</Link>
  </main>;
}
