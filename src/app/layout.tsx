import type { ReactNode } from "react";
import { Analytics } from "./Analytics";
import { Presence } from "./Presence";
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
  const gaId = process.env.NODE_ENV==="production" && process.env.VERCEL_ENV==="production"
    ? process.env.NEXT_PUBLIC_GA_ID?.trim() : undefined;
  return (
    <html lang="ko">
      <body>
        <InitialLoading/><LanguageSync/><StudySession />
        {children}
        <Feedback/>
        {process.env.VERCEL_ENV==="production" && <Presence/>}
        {gaId && /^G-[A-Z0-9]+$/.test(gaId) && <Analytics gaId={gaId}/>}
      </body>
    </html>
  );
}
