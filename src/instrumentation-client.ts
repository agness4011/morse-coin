import * as Sentry from "@sentry/nextjs";
import { options } from "./lib/sentry-options";

if (options.dsn && process.env.NODE_ENV === "production") {
  const replay = !/^\/admin(?:\/|$)/.test(window.location.pathname);
  Sentry.init({
    ...options,
    replaysSessionSampleRate: replay ? 0.05 : 0,
    replaysOnErrorSampleRate: replay ? 1 : 0,
    integrations: replay ? [Sentry.replayIntegration({
      maskAllText: true,
      maskAllInputs: true,
      blockAllMedia: true,
      block: [".ops", ".account-box", ".feedback", ".chat-panel", ".player-name", ".duel .arena"],
      networkCaptureBodies: false,
      // Keep DOM playback without console, click details or network spans.
      beforeAddRecordingEvent: event => event.data.tag === "options" ? event : null,
    })] : [],
  });
}
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
