import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";

export async function localDuel() {
  const db = new PGlite();
  await db.exec(`
    create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql as
      $$ select current_setting('app.player')::uuid $$;
  `);
  await db.exec(await readFile("supabase/migrations/001_duel.sql", "utf8"));
  return {
    db,
    call(id, {action, val = "", room = null, turn = null}) {
      return db.transaction(async tx => {
        await tx.query("select set_config('app.player',$1,true)", [id]);
        const res = await tx.query("select public.morse_duel($1,$2,$3,$4) as state",
          [action,val,room,turn]);
        return res.rows[0].state;
      });
    }
  };
}
