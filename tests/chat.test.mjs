import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { localDuel } from "../src/lib/local-duel.mjs";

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
