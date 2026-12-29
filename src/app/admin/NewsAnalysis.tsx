"use client";

import { useEffect, useState } from "react";

type Usage={model:string;inputs:number;outputs:number};
type Draft={body:string;original:string;edited_at:string|null;model:string;prompt_version:string;created_at:string;body_source:string};
type Article={
  draft_id:string|null;decision:"approved"|"rejected"|null;revision:string|null;reviewed_at:string|null;
  drafts:Partial<Record<"ko"|"en",Draft>>|null;
  url:string;source:string;title:string;published_at:string|null;
  model:string|null;prompt_version:string|null;category:string|null;
  relevance:number|null;importance:number|null;recommended:boolean|null;
  tags:string[]|null;reason:string|null;input_tokens:number|null;output_tokens:number|null;
};
type Report={
  articles:number;analyzed:number;recommended:number;total:number;
  sources:Record<string,number>|null;categories:Record<string,number>|null;
  usage:Usage[];items:Article[];
};
const filters={all:"전체",recommended:"추천",pending:"미분석",drafts:"요약 초안",unreviewed:"검토 대기",approved:"승인",rejected:"반려"};
const categories=new Map(Object.entries({
  amateur_radio:"아마추어 무선",satellite:"위성통신",policy:"정책",technology:"기술",
  morse:"모스부호",other:"기타"
}));
const count=(n:number)=>n.toLocaleString("ko-KR");
// Same standard USD per million tokens as morse-ai/costs.py. Sum in microdollars.
function estimate({model,inputs,outputs}:Usage){
  return model==="claude-sonnet-5-6" ? inputs*2+outputs*10 : null;
}
const usd=(value:number|null)=>value===null?"단가 미등록":"$"+(value/1_000_000).toFixed(6);

function Distribution({title,values,total}:{title:string;values:Report["sources"];total:number}){
  return <div>
    <h3>{title}</h3>
    {!total && <small>집계할 기사가 없습니다.</small>}
    {Object.entries(values??{}).sort((a,b)=>b[1]-a[1]).map(([name,n])=>
      <div key={name} className="ops-meter">
        <div className="ops-row"><span>{categories.get(name)??name.toUpperCase()}</span>
          <b>{count(n)} · {(100*n/total).toFixed(1)}%</b></div>
        <div><i style={{width:n/total*100+"%"}}/></div>
      </div>)}
  </div>;
}

function Summary({data}:{data:Report}){
  const unknown=data.usage.some(u=>estimate(u)===null);
  const cost=data.usage.reduce((sum,u)=>sum+(estimate(u)??0),0);
  const priced=data.usage.some(u=>estimate(u)!==null);
  return <>
    <div className="ops-stats news-stats">
      <div>수집 기사<b>{count(data.articles)}</b></div>
      <div>분석 완료<b>{count(data.analyzed)}</b></div>
      <div>추천 {count(data.recommended)}건<b>{data.analyzed?(100*data.recommended/data.analyzed).toFixed(2)+"%":"—"}</b></div>
      <div>{unknown?"등록 단가 소계":"예상 비용 · USD"}<b>{usd(!priced && unknown?null:cost)}</b></div>
    </div>
    {data.usage.map(u=><div className="ops-row" key={u.model}>
      <b>{u.model}</b><small>입력 {count(u.inputs)} · 출력 {count(u.outputs)} 토큰 · {usd(estimate(u))}</small>
    </div>)}
    <p className="my-4 text-muted">추천률과 분류는 기사별 최신 분석 기준입니다. 비용은 동기화된 분류와 요약의 추정치이며 실패 요청은 제외됩니다.</p>
    <div className="ops-grid">
      <Distribution title="카테고리별 분석" total={data.analyzed} values={data.categories}/>
      <Distribution title="매체별 수집" total={data.articles} values={data.sources}/>
    </div>
  </>;
}

function ArticleRow({item:a,token,onSaved}:{item:Article;token:string;onSaved:(edited:boolean)=>void}){
  const [edit,setEdit]=useState<{lang:"ko"|"en";text:string;draft:string|null;revision:string|null}>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function review(action:"approved"|"rejected"|"edit"){
    if(action!=="edit" && !window.confirm(a.title+"\n이 기사를 "+filters[action]+"하시겠습니까?")) return;
    setBusy(true);
    setError("");
    try {
      const res=await fetch("/api/admin",{method:"POST",signal:AbortSignal.timeout(12000),
        headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
        body:JSON.stringify({url:a.url,draft:a.draft_id,revision:a.revision,action,...edit})});
      if(res.ok) onSaved(action==="edit");
      else if(res.status===409) setError("초안 또는 검토 상태가 변경됐습니다. 다시 조회해 주세요.");
      else throw Error();
    } catch { setError("저장 결과를 확인할 수 없습니다. 다시 조회해 주세요."); }
    finally { setBusy(false); }
  }
  return <details className="border-b border-current/20 py-3">
    <summary className="cursor-pointer">
      {a.draft_id && <strong>{filters[a.decision??"unreviewed"]} · </strong>}
      <small>{a.source.toUpperCase()} · {a.published_at?.slice(0,10)??"날짜 미상"} · </small>
      <span className={a.recommended?"text-brass":""}>{!a.model?"미분석":a.recommended?"추천":"미추천"}</span>
      {a.drafts && <small> · 요약 {a.drafts.ko && "KO"}{a.drafts.ko && a.drafts.en && " / "}{a.drafts.en && "EN"}</small>}
      <span className="mt-1 block text-base">{a.title}</span>
      {a.category && <small>{categories.get(a.category)??a.category} · 관련성 {a.relevance} · 중요도 {a.importance}</small>}
    </summary>
    {a.model && <>
      <p className="my-2">{a.reason}</p>
      <small className="block">{a.tags?.join(" · ")}</small>
      <small>{a.model} / {a.prompt_version} · 입력 {a.input_tokens} · 출력 {a.output_tokens} · {usd(estimate({
        model:a.model,inputs:a.input_tokens??0,outputs:a.output_tokens??0
      }))}</small>
    </>}
    {/^https?:\/\//i.test(a.url) && <a className="mt-2 block text-brass" href={a.url} target="_blank" rel="noreferrer">원문 보기 ↗</a>}
    {a.drafts ? <div className="mt-4 grid gap-5 border-t border-current/20 pt-4 md:grid-cols-2">
      {(["ko","en"] as const).map(lang=>{
        const draft=a.drafts?.[lang];
        return <div key={lang} className="min-w-0 [overflow-wrap:anywhere]">
          <h4>{lang==="ko"?"한국어":"영어"} 요약 초안</h4>
          {draft ? <>
            {edit?.lang===lang ? <>
              <textarea lang={lang} aria-label={lang==="ko"?"한국어 요약 수정":"영어 요약 수정"}
                className="my-2 w-full resize-y border border-current/40 bg-transparent p-3 text-sm leading-6"
                rows={9} value={edit.text} disabled={busy}
                onChange={e=>setEdit({...edit,text:e.target.value})}/>
              <small>{Array.from(edit.text).length} / 600 · 저장하면 검토 대기로 돌아갑니다.</small>
              <div className="flex flex-wrap gap-3">
                <button disabled={busy || !edit.text.trim() || Array.from(edit.text).length>600 || edit.text.trim()===draft.body}
                  onClick={()=>review("edit")}>수정 저장</button>
                <button disabled={busy} onClick={()=>setEdit({...edit,text:draft.original})}>AI 원본 불러오기</button>
                <button disabled={busy} onClick={()=>{setEdit(undefined);setError("");}}>취소</button>
              </div>
            </> : <>
              <p lang={lang} className="my-2 whitespace-pre-wrap text-sm leading-6">{draft.body}</p>
              {draft.edited_at && <details><summary className="cursor-pointer">AI 원본 보기 · {new Date(draft.edited_at).toLocaleString("ko-KR")} 수정</summary>
                <p lang={lang}>{draft.original}</p></details>}
              <button disabled={busy || !!edit} onClick={()=>setEdit({lang,text:draft.body,draft:a.draft_id,revision:a.revision})}>요약 수정</button>
            </>}
            <small>{draft.created_at.slice(0,10)} · {draft.body_source==="rss"?"RSS":"허가 원문"} · {draft.model} / {draft.prompt_version}</small>
          </> : <small>아직 생성된 초안이 없습니다.</small>}
        </div>;
      })}
    </div> : <small className="mt-2 block">요약 초안 없음</small>}
    {a.draft_id && <div className="ops-row mt-4">
      <small>{a.reviewed_at && new Date(a.reviewed_at).toLocaleString("ko-KR")+" · "}승인해도 자동으로 공개되지 않습니다.</small>
      <div className="flex gap-3">
        {(["approved","rejected"] as const).map(action=>
          <button type="button" key={action} disabled={busy || !!edit || action===a.decision}
            onClick={()=>review(action)}>{filters[action]}</button>)}
      </div>
      {busy && <small role="status">저장 중…</small>}
      {error && <small role="alert">{error}</small>}
    </div>}
  </details>;
}

export function NewsAnalysis({token,refresh}:{token:string;refresh:number}){
  const [open,setOpen]=useState(false);
  const [{filter,page},setView]=useState({filter:"all",page:0});
  const [revision,reload]=useState(0);
  const [result,setResult]=useState<{query:string;data:Report|null}>();
  const query="news=1&selection="+filter+"&offset="+page*10;
  useEffect(()=>{
    if(!open) return;
    const controller=new AbortController();
    async function load(){
      let data:Report|null=null;
      try {
        const response=await fetch("/api/admin?"+query,{
          headers:{Authorization:"Bearer "+token},cache:"no-store",signal:controller.signal
        });
        if(response.ok) data=await response.json();
      } catch { /* Show retry below unless the panel closed. */ }
      if(!controller.signal.aborted) setResult({query,data});
    }
    void load();
    return ()=>controller.abort();
  },[token,open,query,refresh,revision]);
  const data=result?.data;
  return <section className="ops-ga signup-analysis">
    <h2><button className="signup-toggle" aria-expanded={open} onClick={()=>setOpen(!open)}>
      AI 뉴스 분석 <small>{open?"접기 −":"수집 현황 · 추천 기사 · 요약 초안 · 비용 ＋"}</small>
    </button></h2>
    {open && <>
      {data && <Summary data={data}/>}
      <div className="ops-bar my-4">
        <div className="ops-tabs" role="group" aria-label="기사 필터">
          {Object.entries(filters).map(([id,label])=><button key={id} aria-pressed={filter===id}
            onClick={()=>setView({filter:id,page:0})}>{label}</button>)}
        </div>
        <button onClick={()=>{setResult(undefined);reload(v=>v+1);}}>다시 조회 ↻</button>
      </div>
      {result?.query!==query?<p role="status">기사를 조회하고 있습니다…</p>:
        !data?<p role="alert">뉴스 분석을 불러오지 못했습니다.</p>:<>
          <small>{count(data.total)}건 · 중요도 높은 순</small>
          {!data.items.length && <p className="my-4">해당 기사가 없습니다.</p>}
          {data.items.map(item=><ArticleRow key={item.url} item={item} token={token} onSaved={edited=>{
            setResult(undefined);
            if(page>0 && data.items.length===1 && (["approved","rejected"].includes(filter) || (!edited && filter==="unreviewed"))){
              setView(current=>current.filter===filter && current.page===page
                ? {filter,page:page-1} : current);
            }
            reload(v=>v+1);
          }}/>)}
          {(page>0 || data.total>10) && <div className="ops-row mt-4">
            <button disabled={!page} onClick={()=>setView({filter,page:page-1})}>← 이전</button>
            <small>{page+1} / {Math.ceil(data.total/10)}</small>
            <button disabled={(page+1)*10>=data.total} onClick={()=>setView({filter,page:page+1})}>다음 →</button>
          </div>}
        </>}
    </>}
  </section>;
}
