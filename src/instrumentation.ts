import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (process.env.NEXT_PUBLIC_SENTRY_DSN && process.env.NODE_ENV === "production") {
    const { options } = await import("./lib/sentry-options");
    Sentry.init(options);
  }
}

export const onRequestError = Sentry.captureRequestError;
