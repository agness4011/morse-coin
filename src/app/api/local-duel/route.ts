import { NextRequest, NextResponse } from "next/server";
import type { localDuel } from "@/lib/local-duel.mjs";

const local = globalThis as typeof globalThis & {
  duelDb?: ReturnType<typeof localDuel>;
};

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV !== "development" || process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return new Response(null, { status: 404 });
  }
  const { localDuel } = await import("@/lib/local-duel.mjs");
  const db = await (local.duelDb ??= localDuel());
  const id = request.cookies.get("morse-local")?.value ?? crypto.randomUUID();
  const response = NextResponse.json(await db.call(id, await request.json()));
  response.cookies.set("morse-local", id, { httpOnly: true, sameSite: "strict", path: "/" });
  return response;
}
