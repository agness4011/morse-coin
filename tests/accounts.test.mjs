import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { localDuel } from "../src/lib/local-duel.mjs";

test("가입, 기존 점수 유지, 중복 및 타인 기록 접근 차단, 진도 합산", async t => {
  const {db,call}=await localDuel();
  t.after(()=>db.close());
  await db.exec(`
    create table auth.users(id uuid primary key, is_anonymous boolean default true,raw_app_meta_data jsonb);
    create function auth.jwt() returns jsonb language sql as $$ select '{"is_anonymous":false}'::jsonb $$;
  `);
  await db.exec(await readFile("supabase/migrations/002_accounts.sql","utf8"));
  await db.exec(await readFile("supabase/migrations/004_player_flags.sql","utf8"));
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
  assert.equal((await study(a)).points,7);
  await assert.rejects(study(b));
  await assert.rejects(study(a,"!"));
  await study(a,"MK",[{level:1,score:100,speed:20,effective:10}]);
  const result=await study(a,"KU");
  assert.equal(result.learned,"KMU");
  assert.equal(result.history.length,1);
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
