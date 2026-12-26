"use client";

import Link from "next/link";
import { codes } from "@/lib/cw";
import { useLanguage } from "./Language";
import styles from "./not-found.module.css";

export default function NotFound() {
  const { t } = useLanguage();

  return (
    <main className="grid place-items-center py-12 text-center">
      <section>
        <h1 className={styles.code} aria-label="404">
          {Array.from("404", (digit, index) => (
            <span key={index} aria-hidden="true" className={styles.slot}
              style={{ animationDelay: `${1200 + index * 360}ms` }}>
              <span className={styles.signal}>{codes[digit]}</span>
              <span className={styles.digit}>{digit}</span>
            </span>
          ))}
        </h1>
        <p className="mt-6 text-xl">{t("요청하신 페이지를 찾을 수 없습니다.")}</p>
        <p className="mt-2 text-sm opacity-75">{t("주소가 잘못되었거나 페이지가 이동했을 수 있습니다.")}</p>
        <Link href="/" className="mt-8 inline-block py-3 underline underline-offset-4">
          {t("홈으로 돌아가기")}
        </Link>
      </section>
    </main>
  );
}
