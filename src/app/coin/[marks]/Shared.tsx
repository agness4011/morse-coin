"use client";

import { LanguageMenu, useLanguage } from "@/app/Language";
import Link from "next/link";
import { RecordCoin } from "../../RecordCoin";
export function Shared({learned}:{learned:string}) {
  const {t}=useLanguage();
  return <main className="shared-coin">
    <LanguageMenu/>
    <small>MORSE COIN</small>
    <h1>{t("친구의 모스 동전")}</h1>
    <RecordCoin learned={learned}/>
    <h2>{t("학습한 알파벳")} {learned.length} / 26</h2>
    <p>{t("모스 부호를 하나씩 익히고 동전을 완성해 보세요.")}</p>
    <Link href="/">{t("내 동전 만들기 →")}</Link>
  </main>;
}
