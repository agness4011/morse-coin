import * as Sentry from "@sentry/nextjs";
import { options } from "./lib/sentry-options";

if (options.dsn && process.env.NODE_ENV === "production") Sentry.init(options);
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
