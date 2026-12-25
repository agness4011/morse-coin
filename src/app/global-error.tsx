"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => { Sentry.captureException(error); }, [error]);
  return <html lang="ko"><body>
    <h1>Morse Coin</h1>
    <p>페이지를 불러오지 못했습니다.</p>
    <button onClick={() => window.location.reload()}>다시 시도</button>
  </body></html>;
}
