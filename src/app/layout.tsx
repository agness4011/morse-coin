import type { ReactNode } from "react";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { StudySession } from "./Account";
import { LanguageSync } from "./Language";

export const metadata = { title: "Morse Coin | 모스 부호 연습" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="ko"><body><LanguageSync/><StudySession />{children}</body></html>;
}
