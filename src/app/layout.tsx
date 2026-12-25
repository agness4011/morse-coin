import type { ReactNode } from "react";
import "./globals.css";

export const metadata = { title: "Morse Coin | 모스 부호 연습" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="ko"><body>{children}</body></html>;
}
