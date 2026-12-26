"use client";

import Link from "next/link";
import { Header } from "../Header";
import { useLanguage } from "../Language";
import "./legal.css";

type Copy = [string,string,string,string];
export type Section = [Copy,Copy];

export function Legal({title,sections}:{title:string;sections:Section[]}) {
  const {locale,t}=useLanguage();
  const lang={ko:0,en:1,ja:2,"zh-CN":3}[locale];
  return <main className="legal">
    <Header/>
    <article>
      <h1>{t(title)}</h1>
      {sections.map(([heading,body],i)=><section key={heading[0]}>
        <h2><span>{String(i+1).padStart(2,"0")}</span>{heading[lang]}</h2>
        <div><p>{body[lang]}</p>
          {heading[0]==="방문 통계와 쿠키" && <Link href="/analytics-off">
            {["이 브라우저의 방문 통계 수집 제외","Opt out of analytics on this browser","このブラウザを集計から除外","停用此浏览器的访问统计"][lang]} ↗
          </Link>}
        </div>
      </section>)}
      <div className="legal-links flex flex-wrap justify-end gap-x-8">
        {title==="라이선스" && <a href="/third-party-notices.txt" target="_blank" rel="noreferrer">
          {["저작권 및 라이선스 고지 보기","View copyright and license notices","著作権・ライセンス表記を見る","查看版权及许可声明"][lang]} ↗
        </a>}
        {title==="이용약관" && <Link href="/licenses">{t("라이선스")} →</Link>}
        <a href="mailto:morsecoin.contact@gmail.com">morsecoin.contact@gmail.com</a>
      </div>
    </article>
  </main>;
}
