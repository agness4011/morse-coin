"use client";

import { track } from "@/lib/analytics";

import { useLanguage } from "@/app/Language";

import { useEffect, useRef, useState } from "react";
import { drawFace } from "./face";
import { useImpression } from "./StudyProgress";

function renderCoin(canvas: HTMLCanvasElement, learned: string) {
  const c = canvas.getContext("2d")!;
  c.clearRect(0,0,1200,1200);
  const rim = c.createLinearGradient(0,0,980,1100);
  ["#9b672f","#fff5c7","#dfae63","#fff0b0","#946132"].forEach((color,i) =>
    rim.addColorStop(i/4,color));
  c.fillStyle = rim;
  c.beginPath();
  c.arc(600,600,600,0,2*Math.PI);
  c.fill();
  c.save();
  c.beginPath();
  c.arc(600,600,580,0,2*Math.PI);
  c.clip();
  c.drawImage(drawFace(null,learned),20,20,1160,1160);
  c.restore();
}

export function RecordCoin({learned, downloadable=false,onSaveRequest}:{learned:string; downloadable?:boolean;onSaveRequest?:()=>void}) {
  const {t}=useLanguage();
  const canvas=useRef<HTMLCanvasElement>(null);
  const saveRef=useImpression<HTMLButtonElement>(onSaveRequest?"coin_save":"",()=>{
    if (onSaveRequest) track("login_prompt_view",{prompt_source:"coin_save"});
  });
  const [failed,setFailed]=useState(false);

  useEffect(()=>{
    renderCoin(canvas.current!,learned);
  },[learned]);

  function save() {
    canvas.current?.toBlob(blob=>{
      setFailed(!blob);
      if (!blob) return;
      const url=URL.createObjectURL(blob);
      const link=document.createElement("a");
      link.href=url;
      link.download="morse-coin.png";
      link.click();
      track("coin_download");
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    },"image/png");
  }

  const coin=<canvas ref={canvas} className="record-coin" width={1200} height={1200}
    role="img" aria-label={learned ? t("학습한 알파벳 ")+[...learned].sort().join(", ") : t("아직 학습한 알파벳이 없는 동전")}/>;

  if (!downloadable && !onSaveRequest) return coin;
  return <>
    <div className="coin-preview relative">
      {coin}
      <button ref={saveRef} type="button" className="coin-save" onClick={onSaveRequest ?? save} aria-label={t("동전 이미지 저장")} title={t("동전 이미지 저장")}>
        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>
        </svg>
      </button>
    </div>
    {failed && <p role="alert">{t("저장할 수 없습니다. 다시 시도해 주세요.")}</p>}
  </>;
}
