import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { localDuel } from "../src/lib/local-duel.mjs";
import { readFile } from "node:fs/promises";

test("잠시 끊긴 대기자가 돌아오면 재참여 없이 새 대기자와 연결된다",async t=>{
  const {db,call}=await localDuel();
  t.after(()=>db.close());
  const a=randomUUID(),b=randomUUID();
  const chat=(id,action,room)=>call(id,{mode:"chat",action,room});
  const first=await chat(a,"join");
  await db.exec("update duel.chats set seen_a=now()-interval '45 seconds', labels=jsonb_build_object('a',jsonb_build_object('nick','Alice'))");
  const second=await chat(b,"join");
  assert.equal(second.phase,"waiting");
  assert.equal((await chat(b,"status",second.room)).phase,"waiting");
  const resumed=await chat(a,"status",first.room);
  assert.equal(resumed.phase,"live");
  assert.equal(resumed.room,second.room);
  const partner=await chat(b,"status",second.room);
  assert.equal(partner.participants.b.nick,"Alice");
  assert.equal(partner.phase,"live");
  assert.equal((await db.query("select * from duel.chats")).rows.length,1);
});

test("관리자 집계는 서비스 역할만 조회하며 만료된 방을 제외한다",async t=>{
  const {db,call}=await localDuel();
  t.after(()=>db.close());
  await db.exec("create role service_role");
  await db.exec(await readFile("supabase/migrations/011_admin_dashboard.sql","utf8"));
  await db.exec(await readFile("supabase/migrations/021_admin_match_queues.sql","utf8"));
  await db.exec(await readFile("supabase/migrations/025_match_grace_counts.sql","utf8"));
  const [a,b]=[randomUUID(),randomUUID()];
  const snapshot=async()=> (await db.query("select public.morse_admin_counts() as counts")).rows[0].counts;
  for(const role of ["anon","authenticated"]) {
    await db.exec("set role "+role);
    await assert.rejects(snapshot,/permission denied/);
    await db.exec("reset role");
  }
  await call(a,{action:"join",val:"Alice"});
  await call(a,{mode:"chat",action:"join"});
  await db.exec("update duel.players set seen=now()-interval '27 seconds'; update duel.chats set seen_a=now()-interval '27 seconds'");
  assert.deepEqual(await snapshot(),{duels:0,duelQueue:1,duelQueueByDifficulty:{easy:1,medium:0,hard:0,quick:0},chats:0,chatQueue:1,members:0});
  await call(randomUUID(),{action:"join",val:"Carol",difficulty:"medium"});
  await call(randomUUID(),{action:"join",val:"Dave",difficulty:"hard"});
  assert.deepEqual((await snapshot()).duelQueueByDifficulty,{easy:1,medium:1,hard:1,quick:0});
  await call(b,{action:"join",val:"Bob"});
  await call(b,{mode:"chat",action:"join"});
  await db.exec("set role service_role");
  assert.deepEqual(await snapshot(),{duels:1,duelQueue:2,duelQueueByDifficulty:{easy:0,medium:1,hard:1,quick:0},chats:1,chatQueue:0,members:0});
  await db.exec("reset role; update duel.players set seen=now()-interval '1 minute'; update duel.chats set seen_a=now()-interval '1 minute'");
  assert.deepEqual(await snapshot(),{duels:0,duelQueue:0,duelQueueByDifficulty:{easy:0,medium:0,hard:0,quick:0},chats:0,chatQueue:0,members:0});
});

test("계정별 매칭, 채팅, 가입 요청 제한과 시간 경과 후 초기화",async t=>{
  const {db,call}=await localDuel();
  t.after(()=>db.close());
  await db.exec(await readFile("supabase/migrations/010_request_limits.sql","utf8"));
  const a=randomUUID(), b=randomUUID();
  await db.query("insert into auth.users(id) values ($1),($2)",[a,b]);
  const join=(id)=>call(id,{mode:"chat",action:"join"});
  for(let i=0;i<10;i++) assert.equal((await join(a)).phase,"waiting");
  assert.match((await join(a)).feedback,/10회/);
  const {room}=await join(b);
  assert.ok(room);
  await db.query("select set_config('app.player',$1,false)",[a]);
  for(let i=0;i<6;i++) {
    const result=await db.query("select public.morse_registration_attempt() as ok");
    assert.equal(result.rows[0].ok,i<5);
  }
  await db.exec("insert into duel.request_limits values(auth.uid(),'chat_send',now(),60)");
  assert.match((await call(a,{action:"send",mode:"chat",room,val:"."})).feedback,/60회/);
  await db.exec("update duel.request_limits set started=now()-interval '11 minutes'");
  assert.equal((await join(a)).phase,"live");
  for(let i=0;i<10;i++) await call(a,{action:"join",val:"Alice"});
  assert.match((await call(a,{action:"join",val:"Alice"})).error,/10회/);
  assert.ok((await call(a,{action:"status"})).phase);
});

test("채팅 매칭 분리, 메시지 검증, 상대 격리, 재매칭과 만료",async t=>{
  const {db,call}=await localDuel();
  t.after(()=>db.close());
  const [a,b,c]=[randomUUID(),randomUUID(),randomUUID()];
  const chat=(id,action="status",room=null,val="")=>call(id,{mode:"chat",action,room,val});
  const {room}=await chat(a,"join");
  assert.equal((await chat(a,"join")).phase,"waiting");
  assert.equal((await call(b,{action:"join",val:"Bob"})).phase,"waiting");
  assert.equal((await chat(b,"join")).room,room);
  assert.equal((await chat(a)).side,"a");
  for(const invalid of ["hello","......","... /","...  .",".../..",Array(41).fill(".").join(" ")])
    assert.ok((await chat(a,"send",room,invalid)).feedback);
  const code="... --- ... / .... ..";
  await chat(a,"send",room,code);
  const state=await chat(b);
  assert.equal(state.messages[0].code,code);
  assert.equal(state.messages[0].sender,"a");
  assert.ok(!JSON.stringify(state).includes(a));
  assert.equal((await chat(c,"send",room,".")).messages.length,0);
  await chat(c,"leave",room);
  assert.equal((await chat(b)).phase,"live");
  await chat(a,"leave",room);
  assert.equal((await chat(b)).phase,"idle");
  assert.equal((await chat(b,"join")).phase,"waiting");
  const next=await chat(c,"join");
  assert.equal(next.phase,"live");
  assert.equal((await chat(b,"send",room,".")).messages.length,0);
  await db.exec("update duel.chats set seen_b=now()-interval '35 seconds'");
  assert.equal((await chat(b)).phase,"idle");
});
