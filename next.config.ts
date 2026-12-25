import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const config: NextConfig = {
  devIndicators: false,
  serverExternalPackages: ["@electric-sql/pglite"],
};
export default withSentryConfig(config, {
  org: "agness4011",
  project: "morse-coin",
  telemetry: false,
  sourcemaps: { upload: !!process.env.SENTRY_AUTH_TOKEN },
});
