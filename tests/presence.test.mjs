import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {readFile} from "node:fs/promises";
import {localDuel} from "../src/lib/local-duel.mjs";

test("RPC 실행 통계는 앱 호출만 가중 집계하고 SQL과 입력값을 숨긴다",async t=>{
  const {db}=await localDuel();
  t.after(()=>db.close());
  await db.exec(`create role service_role;
    create schema extensions;
    create table extensions.pg_stat_statements (
      dbid oid, userid oid, toplevel boolean, stats_since timestamptz, query text,
      calls bigint, total_exec_time float8, max_exec_time float8, shared_blks_hit bigint,
      shared_blks_read bigint, temp_blks_written bigint
    );`);
  await db.exec(await readFile("supabase/migrations/037_query_performance.sql","utf8"));
  const read=async()=>(await db.query("select morse_query_performance() as data")).rows[0].data.queries;
  for(const role of ["anon","authenticated"]){
    await db.exec("set role "+role);
    await assert.rejects(read(),{code:"42501"});
    await db.exec("reset role");
  }
  assert.deepEqual(await read(),[]);
  await db.exec(`insert into extensions.pg_stat_statements
    select (select oid from pg_database where datname=current_database()),'authenticated'::regrole,
      active,now(),statement,n,ms,peak,hits,reads,1 from (values
      (true,'select "public"."morse_chat"(''private'')',3,9,4,6,2),
      (true,'select public.morse_chat($1)',1,11,11,2,0),
      (true,'select public.morse_duel()',1,2,2,0,0),
      (true,'select public.unknown()',1,100,100,0,0),
      (false,'select public.morse_chat()',1,100,100,0,0)
    ) as v(active,statement,n,ms,peak,hits,reads);
    set role service_role;`);
  const rows=await read();
  assert.equal(rows.length,2);
  assert.deepEqual(rows[0],{rpc:"morse_chat",since:rows[0].since,calls:4,total_ms:20,
    mean_ms:5,max_ms:11,hit_pct:80,temp_blocks:2});
  assert.equal(rows[1].hit_pct,null);
  assert.doesNotMatch(JSON.stringify(rows),/private|select/i);
});

test("API 성능 지표 권한, 기간, 백분위수, 오류 분리 및 만료",async t=>{
  const {db}=await localDuel();
  t.after(()=>db.close());
  await db.exec("create role service_role");
  await db.exec(await readFile("supabase/migrations/036_api_performance.sql","utf8"));
  const report=async hours=>(await db.query("select api_performance($1) as stats",[hours])).rows[0].stats;
  for(const role of ["anon","authenticated"]) {
    await db.exec("set role "+role);
    await assert.rejects(report(1),{code:"42501"});
    await assert.rejects(db.query("select record_api_sample('health',200,1,1)"),{code:"42501"});
    await db.exec("reset role");
  }
  assert.deepEqual(await report(1),{routes:[],trend:[]});
  await db.exec(`insert into duel.api_samples values
    (now()-interval '31 days','health',200,1,1),
    (now()-interval '2 hours','register',400,1,null);
    set role service_role;
    select record_api_sample('health',200,1,1);
    select record_api_sample('presence',case i when 1 then 403 when 2 then 503 else 204 end,i,
      case when i>1 then 5 end) from generate_series(1,100) i;`);
  const {routes,trend}=await report(1);
  assert.equal(routes.length,2);
  assert.deepEqual(routes[0].latency,[50,95,99]);
  assert.equal(routes[0].db_p95,5);
  assert.equal(routes[0].failures,1);
  assert.equal(routes[0].client_errors,1);
  assert.equal(trend.reduce((sum,row)=>sum+row.requests,0),101);
  assert.equal((await report(24)).routes.length,3);
  await db.exec("reset role");
  assert.equal((await db.query("select count(*)::int as n from duel.api_samples")).rows[0].n,102);
});

test("접속자 탭 중복 제거, 페이지 이동, 종료 순서, 만료와 KST 최고치",async t=>{
  const {db}=await localDuel();
  t.after(()=>db.close());
  await db.exec("create role service_role");
  await db.exec(await readFile("supabase/migrations/012_live_visitors.sql","utf8"));
  const [a,b,x,y,z]=Array.from({length:5},()=>randomUUID());
  const ping=(browser,tab,rev,page,focus=true)=>db.query(
    "select public.morse_presence($1,$2,$3,$4,$5)",[browser,tab,rev,page,focus]);
  const counts=async()=> (await db.query("select public.morse_live_counts() as stats")).rows[0].stats;
  for(const role of ["anon","authenticated"]){
    await db.exec("set role "+role);
    await assert.rejects(counts,/permission denied/);
    await assert.rejects(ping(a,x,1,"/"),/permission denied/);
    await db.exec("reset role");
  }
  await db.exec("set role service_role");
  assert.deepEqual(await counts(),{total:0,peak:0,pages:{}});
  await ping(a,x,1,"/");
  await ping(a,y,1,"/lesson");
  await ping(a,x,2,"/",false);
  assert.deepEqual(await counts(),{total:1,peak:1,pages:{"/lesson":1}});
  await ping(b,z,1,"/lesson");
  assert.deepEqual(await counts(),{total:2,peak:2,pages:{"/lesson":2}});
  await ping(a,y,2,"/chat");
  assert.deepEqual((await counts()).pages,{"/lesson":1,"/chat":1});
  await ping(a,y,4,null);
  await ping(a,y,3,"/chat",false);
  assert.deepEqual((await counts()).pages,{"/":1,"/lesson":1});
  await ping(a,x,3,null);
  await db.exec("reset role; update duel.live_tabs set seen_at=now()-interval '46 seconds'");
  assert.deepEqual(await counts(),{total:0,peak:2,pages:{}});
  await db.exec("update duel.daily_peaks set day=day-1; delete from duel.live_tabs");
  await ping(a,x,1,"/guide");
  assert.deepEqual(await counts(),{total:1,peak:1,pages:{"/guide":1}});
  await db.exec("delete from duel.daily_peaks; update duel.live_tabs set seen_at=(date_trunc('day',now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul') - interval '10 seconds'");
  await ping(a,x,2,null);
  assert.deepEqual(await counts(),{total:0,peak:1,pages:{}});
  await db.exec(await readFile("supabase/migrations/015_visitor_membership.sql","utf8"));
  await db.exec("set role service_role");
  const visit=(browser,tab,rev,page,member)=>db.query(
    "select public.morse_presence($1,$2,$3,$4,true,$5)",[browser,tab,rev,page,member]);
  await visit(a,x,3,"/",false);
  await visit(b,z,3,"/lesson",true);
  assert.deepEqual((await counts()).guest,{total:1,pages:{"/":1,"/lesson":0}});
  await visit(a,y,1,"/lesson",true);
  assert.equal((await counts()).total,2);
  assert.deepEqual((await counts()).member,{total:2,pages:{"/lesson":2}});
  await visit(a,y,2,"/lesson",false);
  await visit(a,y,1,"/lesson",true);
  assert.equal((await counts()).member.total,1);
  assert.equal((await counts()).guest.total,1);
});
