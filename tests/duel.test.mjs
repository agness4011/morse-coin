import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { localDuel } from "../src/lib/local-duel.mjs";
import { readFile } from "node:fs/promises";

test("AI 대결은 최종 승리만 3점 지급하며 패배, 취소, 중복 제출 시 누적 점수를 유지한다",async t=>{
  const {db,call}=await localDuel();
  t.after(()=>db.close());
  const id=randomUUID(),other=randomUUID();
  const score=async()=> (await db.query("select points from duel.players where id=$1",[id])).rows[0].points;
  const start=async difficulty=>{
    const {room}=await call(id,{action:"join",val:"Echo",difficulty});
    const play=(action,turn,val="",letter_index=0)=>call(id,{mode:"practice",room,action,turn,val,letter_index});
    assert.equal(await call(other,{mode:"practice",action:"start",room}),null);
    assert.equal((await play("start")).phase,"live");
    assert.equal(await play("start"),null);
    return play;
  };
  const unlock=()=>db.exec("update duel.practice_rounds set ready_at=now()-interval '1 second',deadline=now()+interval '15 seconds',question_id=(select id from duel.questions where difficulty='easy' and answer='E')");
  const play=await start("easy");
  for(let turn=0;turn<3;turn++){
    await unlock();
    assert.equal((await play("answer",turn-1,".")).mine,turn);
    assert.equal(await score(),0);
    const result=await play("answer",turn,".");
    assert.equal(result.mine,turn+1);
    if(turn===2){
      assert.equal(result.phase,"done");
      assert.equal(result.points,3);
      assert.equal(result.board[0].points,3);
      assert.deepEqual(await play("status",2),result);
    }
  }
  assert.equal(await play("answer",2,"."),null);
  assert.equal((await play("status")).points,3);
  assert.equal(await score(),3);
  await db.exec("update duel.practice_rounds set expires_at=now()-interval '1 second'");
  assert.equal(await play("status"),null);
  const lose=await start("easy");
  for(let turn=0;turn<5;turn++){
    await unlock();
    if(turn>=2) await db.exec("update duel.practice_rounds set deadline=now()-interval '0.1 seconds'");
    const result=await lose("answer",turn,".");
    if(turn===4) {
      assert.deepEqual([result.phase,result.mine,result.theirs],["done",2,3]);
      assert.deepEqual(await lose("status"),result);
    }
    assert.equal(await score(),3);
  }
  const medium=await start("medium");
  await db.exec("update duel.practice_rounds set ready_at=now(),question_id=(select id from duel.questions where difficulty='medium' and answer='SUN')");
  assert.equal((await medium("answer",0,"...")).myProgress.count,1);
  await db.exec("update duel.practice_rounds set last_input=null");
  await medium("answer",0,".",1);
  await db.exec("update duel.practice_rounds set ready_at=now()-interval '5 seconds',deadline=now()-interval '1 second'");
  const missed=await medium("status");
  assert.equal(missed.solution,"SUN");
  assert.deepEqual(missed.myProgress,{count:1,wrong:true});
  assert.deepEqual((await medium("status")).myProgress,missed.myProgress);
  assert.equal(missed.theirProgress.count,3);
  await db.exec("update duel.practice_rounds set ready_at=now(),last_input=null,question_id=(select id from duel.questions where difficulty='medium' and answer='SUN')");
  const next=await medium("status");
  assert.equal(next.solution,null);
  assert.deepEqual(next.myProgress,{count:0,wrong:false});
  await medium("answer",1,"...");
  await db.exec("update duel.practice_rounds set last_input=null");
  await medium("answer",1,"..-",1);
  await db.exec("update duel.practice_rounds set last_input=null");
  const correct=await medium("answer",1,"-.",2);
  assert.equal(correct.solution,"SUN");
  assert.deepEqual(correct.myProgress,{count:3,wrong:false});
  assert.deepEqual((await medium("status")).myProgress,correct.myProgress);
  await medium("leave");
  const hard=await start("hard");
  await db.exec("update duel.practice_rounds set ready_at=now(),question_id=(select id from duel.questions where difficulty='hard' and answer='MOON')");
  assert.equal((await hard("answer",0,"-- --- --- -.")).mine,1);
  await hard("leave");
  assert.equal(await score(),3);
  assert.equal((await db.query("select * from duel.practice_rounds")).rows.length,0);
});

test("AI 전환은 내 대기방만 해제하며 실제 상대가 먼저 연결되면 기존 방과 점수를 보존한다",async t=>{
  const {db,call}=await localDuel();
  t.after(()=>db.close());
  const a=randomUUID(),b=randomUUID();
  for (const mode of ["duel","chat"]) {
    const join=(id,val)=>call(id,{mode,action:"join",val});
    const release=(id,room)=>call(id,{mode,action:"release",room});
    const first=await join(a,"Alpha");
    assert.equal(await release(b,first.room),false);
    assert.equal(await release(a,first.room),true);
    assert.equal(await release(a,first.room),false);
    const second=await join(a,"Alpha");
    assert.equal(await release(a,first.room),false);
    assert.equal((await join(b,"Bravo")).room,second.room);
    assert.equal(await release(a,second.room),false);
    assert.equal((await call(a,{mode,action:"status"})).phase,"live");
  }
  assert.equal((await db.query("select count(*)::int as n from duel.rooms")).rows[0].n,1);
  assert.equal((await db.query("select sum(points)::int as n from duel.players")).rows[0].n,0);
});

test("대결 복귀 시 기존 난이도와 대기 순서를 유지하고 직접 빠른 매칭으로 전환할 수 있다",async t=>{
  const {db,call}=await localDuel();
  t.after(()=>db.close());
  const [a,b,c,d]=Array.from({length:4},()=>randomUUID());
  const join=(id,val,difficulty)=>call(id,{action:"join",val,difficulty});
  await join(a,"Alpha","medium");
  await db.exec("update duel.players set seen=now()-interval '45 seconds'");
  const easy=await join(b,"Beta","easy");
  const medium=await join(c,"Gamma","medium");
  assert.equal(medium.phase,"waiting");
  const resumed=await call(a,{action:"status"});
  assert.equal(resumed.room,medium.room);
  assert.equal(resumed.phase,"live");
  assert.equal(resumed.difficulty,"medium");
  assert.equal((await call(c,{action:"status"})).phase,"live");
  const hard=await join(d,"Delta","hard");
  assert.equal(hard.phase,"waiting");
  const switched=await join(d,"Delta","quick");
  assert.equal(switched.room,easy.room);
  assert.equal(switched.difficulty,"easy");
  assert.equal((await db.query("select * from duel.rooms where phase='waiting'")).rows.length,0);
});

test("빠른 매칭 전환 시 대기를 유지하고 1분 넘게 끊긴 방은 복구하지 않는다",async t=>{
  const {db,call}=await localDuel();
  t.after(()=>db.close());
  const id=randomUUID();
  const join=difficulty=>call(id,{action:"join",val:"Solo",difficulty});
  const first=await join("medium");
  const quick=await join("quick");
  assert.equal(quick.room,first.room);
  assert.equal(quick.difficulty,"quick");
  await call(id,{mode:"chat",action:"join"});
  await db.exec("update duel.players set seen=now()-interval '61 seconds'; update duel.chats set seen_a=now()-interval '61 seconds'");
  assert.equal((await call(id,{action:"status"})).phase,"left");
  assert.equal((await call(id,{mode:"chat",action:"status"})).phase,"idle");
});

test("빠른 매칭은 대기 순서와 지정 난이도를 지키고 양쪽이 빠른 매칭이면 같은 난이도를 배정한다",async t=>{
  const {db,call}=await localDuel();
  t.after(()=>db.close());
  const join=(val,difficulty,id=randomUUID())=>call(id,{action:"join",val,difficulty});
  const first=await join("First","hard");
  const second=await join("Second","medium");
  const next=await join("Third","quick");
  assert.equal(next.room,first.room);
  assert.equal(next.difficulty,"hard");
  assert.equal((await join("Fourth","quick")).room,second.room);
  const waiting=await join("Fifth","quick");
  assert.equal(waiting.phase,"waiting");
  const fixed=await join("Sixth","easy");
  assert.equal(fixed.room,waiting.room);
  assert.equal(fixed.difficulty,"easy");
  const id=randomUUID();
  const a=await join("Seventh","quick",id);
  const b=await join("Eighth","quick");
  assert.equal(a.room,b.room);
  assert.equal(b.phase,"live");
  assert.ok(["easy","medium","hard"].includes(b.difficulty));
  assert.equal((await call(id,{action:"status"})).difficulty,b.difficulty);
  const {rows}=await db.query("select r.id from duel.rooms r join duel.questions q on r.question=q.id and r.difficulty=q.difficulty where r.phase='live'");
  assert.equal(rows.length,4);
});

test("상식 퀴즈 112개, 생성 권한과 중복 방지, 번역 및 모스 채점",async t=>{
  const {db,call}=await localDuel();
  t.after(()=>db.close());
  const {rows}=await db.query("select * from duel.questions where difficulty='hard'");
  assert.equal(rows.length,112);
  assert.equal(new Set(rows.map(q=>q.answer)).size,112);
  const localized=rows.filter(q=>q.translations);
  assert.equal(localized.length,100);
  for(const q of localized){
    assert.match(q.answer,/^[A-Z]{3,8}$/);
    for(const lang of ["en","ja","zh-CN"]) assert.ok(q.translations[lang]?.trim());
  }
  await db.exec("create role service_role");
  await db.exec(await readFile("supabase/migrations/014_quiz_generation.sql","utf8"));
  const claim=async()=> (await db.query("select public.claim_quiz_batch() as batch")).rows[0].batch;
  for(const role of ["anon","authenticated"]){
    await db.exec("set role "+role);
    await assert.rejects(claim,/permission denied/);
    await db.exec("reset role");
  }
  await db.exec("set role service_role");
  const batch=await claim();
  assert.equal(batch.used.length,112);
  assert.equal(await claim(),null);
  const q={ko:"태양계에서 가장 먼 행성은?",en:"Which planet is farthest from the Sun?",ja:"太陽から最も遠い惑星は？",zh:"离太阳最远的行星是哪颗？",answer:"NEPTUNE"};
  const save=async()=> (await db.query("select public.save_quiz_batch($1,$2) as added",
    [batch.day,JSON.stringify([q,q,{...q,answer:"DRAGON",ko:"기존 정답 중복"},{...q,ko:"잘못된 답",answer:"BAD!"}])])).rows[0].added;
  assert.equal(await save(),1);
  assert.equal(await save(),0);
  await db.exec("reset role");
  const a=randomUUID(),b=randomUUID();
  const {room}=await call(a,{action:"join",difficulty:"hard",val:"Alpha"});
  await call(b,{action:"join",difficulty:"hard",val:"Bravo"});
  await db.exec("update duel.rooms set ready=now(),question=(select id from duel.questions where answer='NEPTUNE')");
  for(const id of [a,b]){
    const state=await call(id,{action:"status"});
    assert.equal(state.question,q.ko);
    assert.deepEqual(state.localized,{en:q.en,ja:q.ja,"zh-CN":q.zh});
    assert.ok(!JSON.stringify(state).includes(q.answer));
  }
  const win=await call(a,{action:"answer",room,turn:0,val:"-. . .--. - ..- -. ."});
  assert.equal(win.points,1);
  assert.equal(win.solution,q.answer);
});

test("익명 매칭, 대결 채팅 차단, 중복 제출, 승리, 순위, 퇴장", async t => {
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
  assert.ok((await call(a,{action:"chat",room,val:"..."})).error);
  assert.equal("messages" in await status(b),false);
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
