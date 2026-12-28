import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";

export async function localDuel() {
  const db = new PGlite();
  await db.exec(`
    create role authenticated;
    create role anon;
    create schema auth;
    create function auth.uid() returns uuid language sql as
      $$ select current_setting('app.player')::uuid $$;
    create table auth.users(id uuid primary key, is_anonymous boolean default true,raw_app_meta_data jsonb);
    create function auth.jwt() returns jsonb language sql as $$ select '{"is_anonymous":false}'::jsonb $$;
  `);
  for (const name of ["001_duel","002_accounts","003_chat","004_player_flags","005_duel_difficulty","008_duel_answers_only","013_quiz_bank","022_quick_match","023_chat_resume","024_match_grace","026_release_waiting","027_practice_score","028_practice_recovery"]) {
    await db.exec(await readFile(`supabase/migrations/${name}.sql`, "utf8"));
  }
  return {
    db,
    call(id, {action, val = "", room = null, turn = null, mode, difficulty="easy", letter_index=null}) {
      return db.transaction(async tx => {
        await tx.query("select set_config('app.player',$1,true)", [id]);
        const res = mode==="practice"
          ? await tx.query("select public.morse_practice_duel($1,$2,$3,$4,$5) as state",[action,room,turn,val,letter_index])
          : action==="release"
          ? await tx.query("select public.morse_release_waiting($1,$2) as state",[mode,room])
          : mode==="chat"
          ? await tx.query("select public.morse_chat($1,$2,$3) as state",[action,val,room])
          : await tx.query("select public.morse_duel($1,$2,$3,$4,$5,$6) as state",[action,val,room,turn,difficulty,letter_index]);
        return res.rows[0].state;
      });
    }
  };
}
