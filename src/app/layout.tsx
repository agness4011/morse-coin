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

const title = "Morse Coin | 모스 부호 연습";
const description = "모스부호 동전으로 신호를 익히고 레슨, 1:1 대결, 랜덤 채팅으로 연습하세요.";
const image = { url: "/morse-share.png", width: 1200, height: 630, alt: "Morse Coin" };

export const metadata = {
  metadataBase: new URL("https://morse-coin.vercel.app"),
  title, description,
  openGraph: { title, description, siteName: "Morse Coin", images: [image] },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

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
