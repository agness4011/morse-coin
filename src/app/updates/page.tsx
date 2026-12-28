"use client";

import { Header } from "../Header";
import { useLanguage } from "../Language";
import { ReleaseList } from "../Updates";

export default function UpdateHistory() {
  const { t } = useLanguage();
  return <main>
    <Header/>
    <article className="updates updates-history">
      <h1>{t("updates.history")}</h1>
      <ReleaseList/>
    </article>
  </main>;
}
