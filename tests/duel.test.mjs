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

test("난이도별 매칭, 중급 글자 판정 공유, 상급 단어 채점", async t => {
  const {db,call}=await localDuel();
  t.after(()=>db.close());
  const [a,b,c,d,e]=Array.from({length:5},()=>randomUUID());
  const join=(id,val,difficulty)=>call(id,{action:"join",val,difficulty});
  const status=id=>call(id,{action:"status"});
  const unlock=()=>db.exec("update duel.rooms set ready=now(); update duel.players set last_input=null");
  assert.ok((await join(a,"alpha","invalid")).error);
  const medium=await join(a,"alpha","medium");
  const hard=await join(b,"beta","hard");
  assert.equal((await join(e,"echo","easy")).phase,"waiting");
  assert.equal((await join(c,"charlie","medium")).room,medium.room);
  assert.equal((await join(d,"delta","hard")).room,hard.room);
  assert.equal((await status(a)).question,null);
  await db.exec(`
    update duel.rooms set question=(select id from duel.questions where answer='BOOK') where difficulty='medium';
    update duel.rooms set question=(select id from duel.questions where answer='DRAGON') where difficulty='hard';
  `);
  await unlock();
  assert.equal((await status(a)).question,"BOOK");
  const letter=async (id,letter_index,val)=>{
    await unlock();
    return call(id,{action:"answer",room:medium.room,turn:0,letter_index,val});
  };
  await letter(a,0,".");
  assert.deepEqual((await status(c)).theirProgress,{count:0,wrong:true});
  await letter(c,0,"-...");
  assert.deepEqual((await status(a)).theirProgress,{count:1,wrong:false});
  assert.equal((await letter(a,0,"-...")).myProgress.count,1);
  assert.equal((await letter(a,1,"---")).points,0);
  assert.equal((await letter(a,1,"---")).myProgress.count,2);
  await letter(a,2,"---");
  const win=await letter(a,3,"-.-");
  assert.equal(win.points,1);
  assert.equal((await status(c)).theirProgress.count,4);
  await unlock();
  assert.equal((await status(c)).myProgress,null);
  const quiz=await status(b);
  assert.match(quiz.question,/날개/);
  assert.equal(JSON.stringify(quiz).includes("DRAGON"),false);
  const answer=(id,val)=>call(id,{action:"answer",room:hard.room,turn:0,val});
  assert.equal((await answer(b,"DRAGON")).points,0);
  await unlock();
  assert.equal((await answer(b,"-..")).points,0);
  await unlock();
  const code="-.. .-. .- --. --- -.";
  const result=await answer(b,code);
  assert.equal(result.solution,"DRAGON");
  assert.equal(result.points,1);
  assert.equal((await answer(d,code)).points,0);
});
