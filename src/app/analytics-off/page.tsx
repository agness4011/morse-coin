"use client";

import { useSyncExternalStore } from "react";
import { exclusionKey } from "@/lib/analytics";
import { Button, Panel } from "@/components/ui";

function subscribe(onChange:()=>void) {
  try { localStorage.setItem(exclusionKey,"1"); } catch { /* readStatus reports blocked storage */ }
  window.addEventListener("storage",onChange);
  return ()=>window.removeEventListener("storage",onChange);
}

function readStatus() {
  try { return localStorage.getItem(exclusionKey)==="1" ? "excluded" : "pending"; }
  catch { return "blocked"; }
}

export default function AnalyticsOff() {
  const status=useSyncExternalStore(subscribe,readStatus,()=>"pending");
  return <Panel as="main">
    <h1>방문 통계 설정</h1>
    <p role="status">{status==="excluded" ? "이 브라우저를 GA4 및 실시간 접속자 집계에서 제외했습니다." :
      status==="blocked" ? "설정을 저장할 수 없습니다. 브라우저의 사이트 데이터 설정을 확인해 주세요." : "제외 설정을 확인하고 있습니다."}</p>
    <p>다른 기기나 브라우저에서는 이 페이지를 다시 열어 주세요. 사이트 데이터를 지우면 제외 설정도 사라집니다.</p>
    <Button variant="primary" size="wide" onClick={()=>location.replace("/")}>홈으로</Button>
    <Button size="wide" disabled={status!=="excluded"} onClick={()=>{
      localStorage.removeItem(exclusionKey);
      location.replace("/");
    }}>이 브라우저의 통계 수집 다시 켜기</Button>
  </Panel>;
}
