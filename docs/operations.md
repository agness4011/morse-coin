# Operating Morse Coin

[Back to the README](../README.md)

## Storybook and pull requests

Use Node.js 22.12 or newer within the 22.x line and pnpm 10.34.3. Run `pnpm install --frozen-lockfile`, then `pnpm storybook` to open [Storybook](http://localhost:6006). Run `pnpm build-storybook` for a static build. Keep fixtures in `src/stories` independent of real accounts, network requests and wall-clock dates.

Pull requests into `main` and pushes to `main` run two workflows. CI runs lint, TypeScript, database tests and the Next.js build. Storybook builds separately, including on fork PRs.

1. Connect `agness4011/morse-coin` to [Chromatic](https://www.chromatic.com/start). Save the project token as `CHROMATIC_PROJECT_TOKEN` in [GitHub Actions secrets](https://github.com/agness4011/morse-coin/settings/secrets/actions). Never put it in client variables. Fork PRs and runs without a token build locally without uploading.
2. Run **Storybook and Chromatic** on `main` to establish the baseline. Review desktop and mobile changes in Chromatic. For local publication, set the token in your shell and run `pnpm build-storybook` followed by `pnpm chromatic`.
3. Grant the [CodeRabbit GitHub App](https://github.com/apps/coderabbitai) access to this repository. Open a non-draft PR targeting `main` to verify Korean reviews. Rules live in [the review configuration](../.coderabbit.yaml).

## Deployment checks

Keep the Vercel Git integration enabled for previews and production. On a push to `main`, the deployment workflow waits for the Vercel bot's commit status and checks the production health endpoint, including database connectivity. It does not trigger a second build or roll back a failed deployment. CI runs in parallel. To require passing checks before merge, configure a GitHub ruleset for `main` after the first run.

## Connect Supabase

1. Enable anonymous sign-ins and the email provider in Supabase Auth.
2. Run the unapplied files in [supabase/migrations](../supabase/migrations) once, in numeric order. Apply database changes before deploying the matching app code.
3. Copy [the environment template](../.env.example) to `.env.local` if the file does not already exist. Set the three Supabase variables below and restart the development server.
4. Add the required variables to Vercel Production before deploying. Keep server credentials out of source control and never add the `NEXT_PUBLIC_` prefix to them.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser access under database policies |
| `SUPABASE_SECRET_KEY` | Server-side registration, health checks, and privileged database calls |

| Migrations | Features |
| --- | --- |
| 001–005 | Duels, accounts, chat, country flags, and difficulty levels |
| 006–009 | Feedback, lesson activity, answer-only duels, and guide feedback |
| 010–012 | Request limits, dashboard counts, live visitors, and daily peaks |
| 013–015 | Localized quiz bank, generation jobs, and member segmentation |
| [016](../supabase/migrations/016_legal_feedback.sql) | Feedback from the privacy, terms, and license pages |
| [017](../supabase/migrations/017_admin_members.sql) | Admin-only lookup of registered usernames and selected countries |

Registration returns HTTP 503 if the request-limit function from migration 010 is missing.

## Accounts and multiplayer

Registration asks for a case-insensitive username, password, nickname, and country. Auth uses an internal address under `morse-coin.invalid`. The app does not collect a recovery email, so email password resets are unavailable.

Signing up preserves the current anonymous session’s points and imports guest progress from the browser. Signing in to an existing account loads its saved record. Guest points belong to the anonymous session. A nickname alone cannot recover them. Personal learning progress does not affect the competitive leaderboard.

- Members display their nickname and chosen country flag independently of the interface language. Guests appear anonymously in chat.
- Realtime announces changes. Database functions return the authoritative state, and room locks prevent duplicate scores.
- Hidden tabs pause polling. A duel can end on the next state check after 25 seconds of inactivity.
- Chat keeps the latest 30 messages. Leaving deletes the room. After 30 seconds of inactivity, the next status check or match request clears the room.
- Registration allows five attempts per anonymous user per ten minutes. Duel and chat queues each allow ten joins per minute. Chat allows 60 sends per minute. These limits apply per user. Supabase Auth handles sign-in limits.

## Production checks

Check the homepage and [health endpoint](https://morse-coin.vercel.app/api/health) after deployment. HTTP 200 indicates a successful database probe. Test registration, matching, and chat separately. Monitor anonymous sign-ups and stale room data as traffic grows.

| Integration | Configuration |
| --- | --- |
| Dashboard | Set `ADMIN_DASHBOARD_KEY` to a random secret generated from at least 32 bytes. Open `/admin` over HTTPS. Locking or refreshing clears the in-memory key. |
| UptimeRobot | Use a read-only `UPTIMEROBOT_API_KEY` for the homepage and health monitors. Both check every five minutes. |
| Sentry | Set `NEXT_PUBLIC_SENTRY_DSN` for reporting. Use `SENTRY_READ_TOKEN` for unresolved production issues and a separate build-only `SENTRY_AUTH_TOKEN` for source maps. |
| GA4 | Set `NEXT_PUBLIC_GA_ID` to the measurement ID. For reports, enable the Google Analytics Data API, grant the service account Viewer access, and set `GA4_PROPERTY_ID` to the numeric property ID. Put the full single-line JSON in `GA4_SERVICE_ACCOUNT_JSON`. In local dotenv files, wrap it in single quotes. |

Production builds with a DSN send structured registration, matchmaking and failed database health checks to Sentry Logs. Do not attach request bodies, chat content, account identifiers or raw exceptions to these logs.

Session Replay samples 5% of browser sessions and buffers the rest for error-triggered capture (100% error sampling). Admin page loads skip Replay. Text and inputs are masked, media and sensitive panels are blocked, and replay breadcrumbs and network spans are discarded. Check Logs and Replays in the `morse-coin` project after deployment.

### Dashboard and live visitors

The live signup and matchmaking panels share one GA4 Realtime request every 10 seconds while the dashboard is visible. Match activity covers the current minute plus the previous 4 or 29 minutes. Counts include repeated actions and both participants in human matches. Only the original event names are counted, excluding version tracking copies. GA4 ingestion may lag behind the five-second database room and queue counts.

Live AI duel outcomes use the auxiliary events `duel_ai_win` and `duel_ai_loss` from the player's perspective. Count completions only with `duel_ai_complete`. Historical results use the registered event dimension `outcome` on that event. Both rates exclude results without a known outcome.

The AI impact panel refreshes every minute while expanded and visible. The default compares equal periods immediately before and after launch, excluding launch day and today. With today included, the comparison ends today and uses up to the selected number of days since launch. On launch day the partial day can contain pre-launch activity. AI-to-human rematching counts users with a later human connection in the same mode and period, even if they met other bots in between. Cancellation rates divide cancellation events by starts in each window.

The dashboard refreshes most metrics every 30 seconds while visible. CPU usage and transactions per second require two samples. Memory usage excludes available memory. The database and visitor charts keep up to one hour of samples in the current tab.

In Vercel Production, visible tabs send a heartbeat every 15 seconds and report navigation, hiding, and exit. The server uses a random session cookie, tab ID, page category, activity timestamps, and membership status. It omits individual shared coin codes. The last selected visible page represents each browser. Visits expire after 45 seconds without a signal. Blocked storage can prevent counting.

Live counts refresh every five seconds. The database records daily peaks in Korea time. Different browser profiles or devices count separately. Successful dashboard authentication excludes that browser from live and GA4 tracking. Use [analytics preferences](https://morse-coin.vercel.app/analytics-off) on other browsers or domains. Exclusion does not change past reports or peaks.

### Feedback and notices

Feedback requires a Supabase session and goes to `public.feedback`. The contact link opens the visitor’s email app instead. Review submissions in the dashboard or sort the table by `created_at` descending. Filter on `reviewed` to find open reports. Categories are `issue` and `suggestion`. Updates change the live database. A separate table holds the user ID and last submission time for rate limiting.

Maintain radio licensing and history sources in [guide data](../src/app/guide/data.ts). Run `node scripts/notices.mjs` after dependency changes and review the generated [third-party notices](../public/third-party-notices.txt).

## Quiz generation

Set a long random `CRON_SECRET` in Vercel Production and check your AI Gateway permissions and budget. Use a server-only `AI_GATEWAY_API_KEY` if Vercel OIDC is unavailable.

The [scheduled job](../vercel.json) calls `/api/cron/quiz` daily at 18:00 UTC (03:00 the next day in Korea). It attempts one generation and one verification pass for up to five questions. Calls can incur charges. Duplicate or rejected questions reduce the batch size. A failed run waits until the next day.

Duels draw randomly from the stored bank. Questions and translations stay together, and the server checks answers. Review generated entries in `duel.questions` for errors and inspect `duel.quiz_runs` for daily counts.

## Analytics

The Google tag loads only in Vercel Production, and only when the visitor IP is not listed in `GA_EXCLUDED_IPS`. Local development and preview deployments do not load it. Set that variable in Vercel Production to the public IPs used for checks. A home IP can change, so update the list when it does. The app turns off the automatic first page view and sends `page_view` itself so each hit includes `content_group` and `experiment_group`. In enhanced measurement, keep page views on, and turn off **Page changes based on browser history events**. Leaving history changes on records a second `page_view` without those groups. Avoid sending duplicate page views through a second tag.

GA4 active users cover the last 30 minutes on the dashboard. Page views include repeat visits and may arrive late. The `content_group` parameter distinguishes signed-in members (`member`) from guests (`guest`). Earlier unclassified visits appear only in overall totals. Visitors who sign in can appear in both groups. The dashboard requests distinct overall users separately.

| Area | Events |
| --- | --- |
| Coin | `coin_click`, `coin_download` |
| Lessons | `lesson_start`, `lesson_replay`, `lesson_submit`, `cw_settings_open` |
| Practice | `practice_start`, `practice_hint`, `practice_complete` |
| Duels | `duel_start`, `duel_match`, `duel_cancel`, `duel_complete` |
| Chat | `chat_start`, `chat_match`, `chat_cancel`, `chat_preview`, `chat_send`, `chat_play` |
| Matchmaking | `match_wait_prompt` (first visible prompt after 20 seconds per waiting screen), `match_wait_refresh` (refresh button click). Split by `page_group` (chat or duel) and duel `difficulty`. Reloading restarts the timer. |
| Guide | `guide_section`, `guide_country`, `guide_search`, `guide_listen` |
| Accounts and contact | `sign_up`, `login`, `contact_click`, `feedback_submit` |

### Release funnels

Prepend each release to `src/lib/releases.ts` with a unique version such as `v1.2.0`. The footer, update history and dashboard use this list. The newest entry supplies `site_version` for the running build. The existing `release_version` on update links identifies the release being read.

Open **버전별 전환 퍼널** in the dashboard. Version mode compares two releases over the same recent 1–90 days, including today. Tracking begins with the instrumented v1.1.0 deployment. For older releases, use date mode to select two non-overlapping periods of equal length. Exclude rollout days if possible. Date mode includes every build, so the comparison is approximate.

Only events listed in `src/lib/versionFunnels.ts` produce a second GA event such as `vf_1_1_0_lesson_start`. These copies let every step of a closed funnel match the same build without requiring a registered dimension. Exclude the `vf_` prefix from raw event totals to avoid double counting. Keep generated event names within 40 characters. Each comparison makes 12 funnel requests on demand.

### Exploration dimensions

Register these event-scoped dimensions in GA4 Custom definitions for use in Explorations.

```text
site_version  page_group  control  letter  lesson_level  wpm  practice_mode
difficulty  outcome  guide_section  guide_region  feedback_type
```

- **Accuracy** — Register `accuracy` as a standard metric from 0 to 100. Filter to the relevant event and divide the sum by the event count.
- **Matching** — Divide matches by accepted starts for the same mode and period. Immediate matches count. Restoring an active room does not count again. Time boundaries and early exits can affect the ratio.
- **Lesson activity** — Divide `lesson_submit` events by distinct users of that event.
- **Retention** — Compare active users over 1, 7, and 30 days and inspect cohorts by first visit.

Keep nicknames, account IDs, messages, answers, search terms, and feedback text out of custom analytics events.
