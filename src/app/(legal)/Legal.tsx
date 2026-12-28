"use client";

import Link from "next/link";
import { Header } from "../Header";
import { useLanguage } from "../Language";
import "./legal.css";

import type { MessageKey as Copy } from "@/i18n/config";
export type Section = [Copy,Copy];

export function Legal({title,sections}:{title:Copy;sections:Section[]}) {
  const {t}=useLanguage();
  return <main className="legal">
    <Header/>
    <article>
      <h1>{t(title)}</h1>
      {sections.map(([heading,body],i)=><section key={heading}>
        <h2><span>{String(i+1).padStart(2,"0")}</span>{t(heading)}</h2>
        <div><p>{t(body)}</p>
          {heading==="privacy.analyticsTitle" && <Link href="/analytics-off">
            {t("legal.optOut")} ↗
          </Link>}
        </div>
      </section>)}
      <div className="legal-links flex flex-wrap justify-end gap-x-8">
        {title==="legal.licenses" && <a href="/third-party-notices.txt" target="_blank" rel="noreferrer">
          {t("legal.notices")} ↗
        </a>}
        {title==="legal.terms" && <Link href="/licenses">{t("legal.licenses")} →</Link>}
        <a href="mailto:morsecoin.contact@gmail.com">morsecoin.contact@gmail.com</a>
      </div>
    </article>
  </main>;
}
