import { measureApi } from "@/app/api/performance";
import { logger } from "@sentry/nextjs";

export function GET() {
  return measureApi("health",handle);
}

async function handle(dbFetch:typeof fetch) {
  const started = performance.now();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  let healthy = false;

  if (url && secret) {
    try {
      // Check PostgREST and PostgreSQL without retrieving any feedback rows.
      const response = await dbFetch(new URL("/rest/v1/feedback?select=id&limit=0", url), {
        method: "HEAD",
        headers: { apikey: secret },
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(3000),
      });
      healthy = response.ok;
    } catch {
      // Keep upstream errors and configuration out of this public response.
      healthy = false;
    }
  }

  const latency = Math.round(performance.now() - started);
  if (!healthy) logger.error("Database health check failed", {latency_ms:latency});
  return Response.json({
    status: healthy ? "healthy" : "unhealthy",
    database: healthy ? "connected" : "unavailable",
    latency,
  }, {
    status: healthy ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
