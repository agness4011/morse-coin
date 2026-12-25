import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { localDuel } from "../src/lib/local-duel.mjs";

// Isolated PGlite only. Durations include time queued behind other callers.
const { db, call } = await localDuel();
try {
  await db.exec(await readFile("supabase/migrations/010_request_limits.sql", "utf8"));
  const users = Array.from({ length: 100 }, (_, i) => ({
    id: randomUUID(), mode: i < 50 ? "duel" : "chat", val: "User" + i,
  }));
  for (const { id } of users) await db.query("insert into auth.users(id) values ($1)", [id]);

  async function batch(label, group, action, check) {
    const start = performance.now();
    const times = [];
    const results = await Promise.all(group.map(async user => {
      const before = performance.now();
      const result = await call(user.id, { ...user, action });
      times.push(performance.now() - before);
      return result;
    }));
    const duration = performance.now() - start;
    results.forEach(check);
    times.sort((a,b) => a-b);
    const p95 = times[Math.ceil(times.length * 0.95) - 1];
    console.log(label, results.length, "requests, p95", Math.round(p95), "ms,", Math.round(duration), "ms total");
  }

  await batch("join", users, "join", (state,i) => {
    assert.ok(state.room);
    users[i].room = state.room;
  });
  assert.equal(new Set(users.map(user => user.room)).size, 50);
  const senders = new Set();
  const messages = users.filter(({mode,room}) => {
    if (mode !== "chat" || senders.has(room)) return false;
    senders.add(room);
    return true;
  }).map(user => ({ ...user, val: "..." }));
  await batch("send", messages, "send", state => assert.equal(state.messages.length, 1));
  for (let i=0; i<5; i++) {
    await batch("status", users, "status", (state,index) => {
      assert.equal(state.phase, "live");
      assert.equal(state.room, users[index].room);
      if (users[index].mode === "chat") assert.equal(state.messages[0].code, "...");
    });
  }
} finally {
  await db.close();
}
