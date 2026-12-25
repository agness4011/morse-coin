import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { localDuel } from "../src/lib/local-duel.mjs";

test("익명 매칭, 채팅, 중복 제출, 승리, 순위, 퇴장", async t => {
  const { db, call } = await localDuel();
  t.after(() => db.close());
  const a = randomUUID(), b = randomUUID(), c = randomUUID();
  const join = (id, val) => call(id,{action:"join",val});
  const status = id => call(id,{action:"status"});
  const {room, phase} = await join(a,"별빛");
  assert.equal(phase,"waiting");
  assert.ok((await join(b,"별빛")).error);
  assert.equal((await join(b,"Moon")).room,room);
  assert.equal((await status(c)).room,null);
  assert.equal((await call(a,{action:"chat",room,val:"..."})).messages.length,1);
  assert.equal((await status(b)).messages[0].nick,"별빛");
  const codes = ".- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..".split(" ");
  for (let turn=0;turn<3;turn++) {
    await db.exec("update duel.rooms set ready=now(); update duel.players set last_input=null");
    const state = await status(a);
    const answer = {action:"answer",room,turn,val:codes[state.question.charCodeAt(0)-65]};
    assert.match((await call(b,{...answer,val:"----"})).result,/오답/);
    await db.exec("update duel.players set last_input=null");
    const [first,second]=await Promise.all([call(a,answer),call(b,answer)]);
    assert.equal(first.points,turn+1);
    assert.equal(second.points,0);
  }
  assert.equal((await status(a)).phase,"done");
  assert.deepEqual((await status(b)).board,[{nick:"별빛",points:3,place:1}]);
  const next = await join(a,"별빛");
  await join(c,"Sun");
  await call(a,{action:"leave",room:next.room});
  assert.equal((await status(c)).phase,"left");
});
