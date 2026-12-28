"use client";

import { useState } from "react";
import { useToday, Streak } from "../StudyProgress";
import { localDay, useStudy, useMembership } from "@/lib/study";
import { useLanguage } from "../Language";
import { Row } from "@/components/ui";

const weeks=18;
const ranges=["1–10","11–30","31–50","51+"];
function intensity(count:number) {
  return count>50 ? 4 : count>30 ? 3 : count>10 ? 2 : count>0 ? 1 : 0;
}

export function Activity() {
  const activity=useStudy(s=>s.activity);
  const showStreak=useMembership(s=>s.member || s.group==="B");
  const today=useToday();
  return today ? <>
    <ActivityGrid today={today} activity={activity}/>
    {showStreak && <Streak location="activity"/>}
  </> : null;
}

export function ActivityGrid({today,activity}:{today:string;activity:Record<string,number>}) {
  const {t,locale}=useLanguage();
  const [selected,setSelected]=useState("");
  // Local noon keeps the calendar aligned across daylight saving changes.
  const end=new Date(today+"T12:00:00");
  const offset=(weeks-1)*7+end.getDay();
  const days=Array.from({length:offset+1},(_,i)=>{
    const date=new Date(end);
    date.setDate(end.getDate()+i-offset);
    return date;
  });
  const month=new Intl.DateTimeFormat(locale,{month:"short"});
  const weekday=new Intl.DateTimeFormat(locale,{weekday:"short"});
  const shown=selected || today;
  const summary=(day:string)=>day+" · "+t("lesson.attempts")+" "+(activity[day]??0);
  return <section className="activity" aria-labelledby="activity-title">
    <Row className="line">
      <h2 id="activity-title">{t("lesson.activity")}</h2>
      <span aria-live="polite">{t("lesson.today")} · {activity[today]??0}</span>
    </Row>
    <div className="activity-grid">
      {days.map((date,i)=>{
        const day=localDay(date);
        const col=Math.floor(i/7)+2;
        const row=i%7+2;
        const count=activity[day]??0;
        return <div className="activity-day" key={day}>
          {i%7===0 && date.getDate()<=7 && col<weeks+1 &&
            <span style={{gridColumn:col,gridRow:1}}>{month.format(date)}</span>}
          {[1,3,5].includes(i) && <span style={{gridRow:row,gridColumn:1}}>{weekday.format(date)}</span>}
          <button type="button" style={{gridColumn:col,gridRow:row}} data-intensity={intensity(count)}
            aria-label={summary(day)} aria-current={day===today?"date":undefined}
            tabIndex={count || day===today ? 0 : -1}
            onMouseEnter={()=>setSelected(day)} onMouseLeave={()=>setSelected("")}
            onFocus={()=>setSelected(day)} onBlur={()=>setSelected("")} onClick={()=>setSelected(day)}/>
        </div>;
      })}
    </div>
    <div className="activity-info">{summary(shown)}</div>
    <div className="activity-key">
      {ranges.map((label,i)=><span key={label}><i data-intensity={i+1}/>{label}</span>)}
    </div>
  </section>;
}
