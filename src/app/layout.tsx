import type { ReactNode } from "react";
import { GoogleAnalytics } from "@next/third-parties/google";
import "@fontsource-variable/space-grotesk";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./globals.css";
import { StudySession } from "./Account";
import { LanguageSync } from "./Language";
import { Feedback } from "./Feedback";
import { InitialLoading } from "./LoadingOverlay";

export const metadata = { title: "Morse Coin | 모스 부호 연습" };

export default function RootLayout({ children }: { children: ReactNode }) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID?.trim();
  return (
    <html lang="ko">
      <body>
        <InitialLoading/><LanguageSync/><StudySession />
        {children}
        <Feedback/>
        {gaId && /^G-[A-Z0-9]+$/.test(gaId) && <GoogleAnalytics gaId={gaId}/>}
      </body>
    </html>
  );
}
