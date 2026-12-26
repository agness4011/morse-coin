<h1 align="center">
  <img src="docs/morse-coin.svg" width="420" alt="Morse Coin">
</h1>

<p align="center">
  Learn Morse code by ear, fill in a 3D coin, and send your first message in dots and dashes.
</p>

<p align="center">
  <a href="https://morse-coin.vercel.app/">Explore the coin</a> ·
  <a href="https://morse-coin.vercel.app/lesson">Start a lesson</a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="docs/operations.md">Deployment and operations</a>
</p>

[![Morse Coin home screen with the 3D Morse code coin and alphabet controls](docs/home.png)](https://morse-coin.vercel.app/)

## Start with two sounds

Select **E** on the coin to hear a single dot. Select **T** to hear a dash. Drag to tilt the coin, double-click to reset it, or use the alphabet below it to replay a letter.

<p align="center">
  <img src="docs/coin-demo.gif" width="760" alt="The coin tilts as it is dragged, turns gold when E is selected, then highlights T. The signal changes from a dot to a dash.">
</p>

| Mode | What you can do |
| --- | --- |
| [Lessons](https://morse-coin.vercel.app/lesson) | Start with K and M. Add one character at a time across 40 Koch lessons. |
| [Practice](https://morse-coin.vercel.app/practice) | Send ten random letters, review letters you know, or retry only the ones you missed. |
| [Duels](https://morse-coin.vercel.app/duel) | Race another player to three points. Choose a letter, a word, or a trivia question. |
| [Random chat](https://morse-coin.vercel.app/chat) | Meet a partner, exchange Morse messages, replay signals, and toggle decoded text. |
| [Radio guide](https://morse-coin.vercel.app/guide) | Listen to Q codes, look up radio terms, and explore licensing guides and radio history. |

The interface is available in Korean, English, Japanese, and Simplified Chinese.

## Learn by ear

Listen to a short group of letters, type what you heard, then select **Check**. This first lesson uses only K and M.

![A learner types KMMKM, scores 100%, and adds the first gold square to the activity grid.](docs/lesson-demo.gif)

<details>
<summary>Adjust the speed and preview the sound in CW settings</summary>

<p align="center">
  <img src="docs/cw-demo.gif" width="340" alt="Character speed increases from 20 to 32 WPM while effective speed stays at 10 WPM. The learner previews the new timing.">
</p>

</details>

### Build your coin

Score **80% or higher** on a lesson to add the letters you identified correctly. At **90%**, the app suggests the next lesson. You can choose any lesson at any time and save your personal coin as an image.

- Grading ignores case and spaces. Each missing, extra, or substituted character counts as one error.
- CW settings control character speed, effective speed, pitch, volume, group spacing, and exercise length. They stay on your device.
- The 18-week activity grid counts every graded attempt by local date. The four shades represent 1–10, 11–30, 31–50, and 51 or more attempts in a day.
- The app keeps your current lesson and up to 50 recent results, with the latest five shown in your record. Guests use browser storage. Members can sync progress across devices.

These time lapses use simulated study history. Each day gets darker as you grade more lessons. In **My progress**, use the download icon to save your coin as a transparent PNG.

<p align="center">
  <img src="docs/activity-demo.gif" width="49%" align="top" alt="The activity grid shows all four shades at 1, 11, 31 and 51 attempts, then fills with sample study days.">
  <img src="docs/progress-demo.gif" width="40%" align="top" alt="Mina's coin fills with 26 letters. Selecting the download icon produces a 1200 by 1200 pixel file named morse-coin.png.">
</p>

## Send a signal

### Keying practice

Match each letter with dots and dashes. Submit your answer to see the result and move to the next letter.

<p align="center">
  <img src="docs/practice-demo.gif" width="520" alt="A learner keys Y, P and W with the dot and dash buttons and earns three correct answers.">
</p>

Use the on-screen keys or a keyboard.

| Key | Action |
| --- | --- |
| `.` / `-` | Enter a dot or dash |
| `Backspace` | Undo the last input |
| `Space` | Confirm a letter in chat or a trivia answer. In chat, press again for a word break. |
| `Enter` | Submit an answer or send a message |

### Duels

The duel and chat demos show two simulated users side by side, connected through a local test database.

![Mina and Theo race to key five letters. Both screens update after each round, and Mina wins 3–2.](docs/duel-demo.gif)

In **easy** duels, send one letter. In **medium**, submit an English word letter by letter. Both players see each result, and a mistake lets you retry that letter. In **hard**, answer a localized trivia question with one English word in Morse. The first complete correct answer processed by the server earns a point.

### Random chat

Watch **TX** on one screen become **RX** on the other. Guest A sends **HI**, Guest B replies **OK**, and Guest A replays the reply.

![Two guests exchange HI and OK in Morse, then the received signal lights up during playback.](docs/chat-demo.gif)

Chat has its own queue. Messages can contain up to 40 characters. You can send the final letter without pressing Space first.

## Radio guide

Search for **QTH** to find out how operators ask about station location. Select the play button to hear the code.

![Typing QTH filters the glossary to the station location entry. The play button switches to stop during playback.](docs/guide-demo.gif)

## Run locally

Use **Node.js 22** and **pnpm 10.34.3**.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The coin and lessons work without credentials. With no Supabase URL, the development server uses an in-memory PGlite database for duels and chat. Restarting the server clears that database.

To try a duel alone, open a regular window and a private window, choose different nicknames, and join the same difficulty. Tabs in one browser profile share a session.

For accounts, persistent multiplayer, and feedback, follow the [Supabase setup](docs/operations.md#connect-supabase).

### Checks

```sh
pnpm test
pnpm lint
pnpm type-check
pnpm build
pnpm test:load
```

The load test simulates 100 users in a local database. It makes no requests to production.

## Project

Built with Next.js App Router, TypeScript, React Three Fiber, Drei, the Web Audio API, Zustand, and Supabase. The [operations guide](docs/operations.md) covers deployment, monitoring, analytics, and quiz generation.

[Privacy](https://morse-coin.vercel.app/privacy) · [Terms](https://morse-coin.vercel.app/terms) · [Third-party notices](public/third-party-notices.txt) · [Contact](mailto:morsecoin.contact@gmail.com)
