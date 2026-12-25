import type { ErrorEvent } from "@sentry/nextjs";

export const options = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  sendDefaultPii: false,
  tracesSampleRate: 0.05,
  enableLogs: true,
  maxBreadcrumbs: 0,
  beforeSend(event: ErrorEvent) {
    delete event.user;
    delete event.extra;
    delete event.request;
    return event;
  },
};
