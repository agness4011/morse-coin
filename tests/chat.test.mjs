import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { localDuel } from "../src/lib/local-duel.mjs";
import { readFile } from "node:fs/promises";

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
