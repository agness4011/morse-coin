import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { localDuel } from "../src/lib/local-duel.mjs";

test("관리자만 가입 아이디와 선택 국가를 페이지별로 조회", async t => {
  const {db}=await localDuel();
  t.after(()=>db.close());
  await db.exec("create role service_role");
  await db.exec(await readFile("supabase/migrations/017_admin_members.sql","utf8"));
  for(const role of ["anon","authenticated"]) {
    await db.exec("set role "+role);
    await assert.rejects(db.query("select * from public.morse_admin_members(0)"),{code:"42501"});
    await db.exec("reset role");
  }
  await db.exec(`
    insert into auth.users(id) values (gen_random_uuid());
    with users as (
      insert into auth.users(id,is_anonymous)
      select gen_random_uuid(),false from generate_series(1,12) returning id
    )
    insert into duel.accounts(id,username,country)
    select id,'member'||(100+row_number() over ()),'KR' from users;
    set role service_role;
  `);
  const page=async offset=>(await db.query("select * from public.morse_admin_members($1)",[offset])).rows;
  const first=await page(0);
  assert.equal(first.length,11);
  assert.deepEqual(first[0],{username:"member101",country:"KR"});
  assert.deepEqual(await page(10),[first[10],{username:"member112",country:"KR"}]);
});

test("가입, 기존 점수 유지, 중복 및 타인 기록 접근 차단, 진도 합산", async t => {
  const {db,call}=await localDuel();
  t.after(()=>db.close());
  const a=randomUUID(), b=randomUUID();
  await call(a,{action:"join",val:"기존이름"});
  await db.query("insert into auth.users(id) values ($1),($2)",[a,b]);
  await db.exec("update duel.players set points=7; update auth.users set is_anonymous=false");
  const register=(id,username,nick)=>db.query("update auth.users set raw_app_meta_data=$2 where id=$1",
    [id,JSON.stringify({morse:{nick,username,country:id===a?"KR":"JP"}})]);
  await register(a,"tester","연습생");
  await assert.rejects(register(b,"tester","다른이름"));
  await assert.rejects(register(b,"other","연습생"));
  await register(b,"other","두번째");
  await db.query("select set_config('app.player',$1,false)",[a]);
  const study=async (id,marks="",records=[]) => (await db.query(
    "select public.morse_study($1,$2,$3) as state",[id,marks,JSON.stringify(records)])).rows[0].state;
  await db.exec(await readFile("supabase/migrations/007_lesson_activity.sql","utf8"));
  assert.equal((await study(a)).points,7);
  await assert.rejects(study(b));
  await assert.rejects(study(a,"!"));
  await study(a,"MK",[{level:1,score:100,speed:20,effective:10}]);
  const result=await study(a,"KU");
  assert.equal(result.learned,"KMU");
  assert.equal(result.history.length,1);
  assert.deepEqual(result.activity,{});
  const grade=async (counts,records=[{level:1,score:0,speed:20,effective:10}])=>
    (await db.query("select public.morse_study($1,'',$2,null,$3) as state",
      [a,JSON.stringify(records),JSON.stringify(counts)])).rows[0].state;
  await grade({"2025-01-01":50,"2025-01-02":1},Array(50).fill(result.history[0]));
  await grade({"2025-01-01":1});
  const saved=await study(a);
  assert.equal(saved.history.length,50);
  assert.deepEqual(saved.activity,{"2025-01-01":51,"2025-01-02":1});
  await assert.rejects(grade({"2025-02-30":1}));
  await assert.rejects(grade({"2025-01-02":-1}));
  await assert.rejects(grade({"2025-01-02":1},[]));
  await assert.rejects(call(a,{action:"join",val:"가짜닉네임"}));
  const duel=await call(b,{action:"join",val:"두번째"});
  assert.equal(duel.flags[duel.opponent],"KR");
  assert.equal(duel.flags[duel.nick],"JP");
  assert.equal(duel.flags[duel.board[0].nick],"KR");
  const join={mode:"chat",action:"join",val:"profile"};
  await call(a,join);
  const chat=await call(b,join);
  assert.deepEqual(chat.participants,{a:{nick:"연습생",country:"KR"},b:{nick:"두번째",country:"JP"}});
  assert.equal((await call(randomUUID(),{mode:"chat",action:"status",room:chat.room})).participants,undefined);
  await call(a,{mode:"chat",action:"leave",room:chat.room});
  await call(a,{...join,val:""});
  assert.deepEqual((await call(randomUUID(),join)).participants,{});
});

test("사용자 의견 접수, 입력 검증, 연속 제출 제한과 목록 비공개",async t=>{
  const {db}=await localDuel();
  t.after(()=>db.close());
  await db.exec(await readFile("supabase/migrations/006_feedback.sql","utf8"));
  await db.exec(await readFile("supabase/migrations/009_guide_feedback.sql","utf8"));
  await db.exec(await readFile("supabase/migrations/016_legal_feedback.sql","utf8"));
  for (const page of ["/privacy","/terms","/licenses"]) {
    await db.query("insert into public.feedback(category,message,page) values ('issue','test',$1)",[page]);
  }
  await db.exec("delete from public.feedback where message='test'");
  const a=randomUUID(), b=randomUUID();
  await db.query("insert into auth.users(id) values ($1),($2)",[a,b]);
  const selectUser=id=>db.query("select set_config('app.player',$1,false)",[id]);
  const submit=async (category,message,page="/duel")=>
    (await db.query("select public.submit_feedback($1,$2,$3) as ok",[category,message,page])).rows[0].ok;
  await db.exec("set role anon");
  await assert.rejects(submit("issue","test"));
  await db.exec("reset role; set role authenticated");
  await selectUser(a);
  await assert.rejects(submit("unknown","test"));
  await assert.rejects(submit("issue"," \n "));
  await assert.rejects(submit("issue","a".repeat(1001)));
  await assert.rejects(submit("issue","test","/invalid"));
  assert.equal(await submit("issue","  키보드 오류  "),true);
  assert.equal(await submit("issue","중복"),false);
  await selectUser(b);
  assert.equal(await submit("suggestion","색상 변경","/guide"),true);
  await assert.rejects(db.query("select * from public.feedback"));
  await assert.rejects(db.query("update public.feedback set reviewed=true"));
  await db.exec("reset role");
  assert.deepEqual((await db.query("select category,message,page,reviewed from public.feedback order by category")).rows,[
    {category:"issue",message:"키보드 오류",page:"/duel",reviewed:false},
    {category:"suggestion",message:"색상 변경",page:"/guide",reviewed:false}
  ]);
});
