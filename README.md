# Kavach

Kavach is a browser console that sits beside you on a suspicious phone call. It transcribes the call, flags
manipulation tactics as they appear, keeps one risk score, gives you one safe sentence to say, and writes a text
evidence pack you can review before filing a complaint.

Built for HackOdisha 6.0. Hindi and English.

![Landing page](public/screenshots/landing.png)

## What works

- Live transcription with Gnani Prisma v3.0 (`prisma-v3.0`) while the phone is on speaker. The browser cuts the
  mic into 3-second WAV chunks (or sooner after a pause) and posts them to a server route; the route calls Gnani STT. Detection runs on each
  returned line, so the score updates through the call. Without a Gnani key it falls back to the browser Web Speech
  API in Chrome or Edge.
- Coach voice with Gnani Timbre v3.0 (`timbre-v3.0`) when a key is set. The safe sentence is synthesized on the
  server and played as MP3. It falls back to the browser voice if TTS fails.
- A replay demo with a synthetic digital-arrest script in English and Hindi. It runs in any browser.
- 12 tactic rules: OTP, payment, remote access, threat, authority, secrecy, isolation, urgency, courier, KYC,
  prize and identity pressure. Each match is highlighted in the transcript.
- Risk score with combo bonuses and a 100 cap. A lone OTP or remote-access request floors at high risk. A lone
  threat or payment request floors at suspicious.
- Coach line that changes with the risk level: neutral early caution, amber verify, red hang up.
- Text evidence pack (JSON), a complaint draft (TXT), clipboard copy, and print / save as PDF with the full
  transcript.
- Opt-in transcript in localStorage with review and delete. It is never uploaded.
- Hindi UI where the console needs it, including coach advice and status labels.

## What this prototype does not do

- It does not record or store call audio. Live WAV chunks are sent to Gnani only for transcription and are not
  written to disk by Kavach. With no key, the browser's speech service processes the audio instead.
- There is no database and no account. The only server code is a thin Next.js proxy that keeps the Gnani key off
  the browser and rate-limits the two endpoints.
- The detector is a deterministic rule engine, not an LLM classifier. It can miss a scam that uses none of the
  known phrases and it can flag a normal call that uses words like "parcel".
- The complaint draft is a draft, not a legal filing. Kavach is not a police or government service.
- Gnani REST takes clips up to 30 seconds, so the live transcript arrives in chunks rather than word by word.
  The last partial chunk (under the chunk length) is dropped when you end the call.

## Run

```bash
npm install
```

Create `.env.local` in the project root and add your Gnani key. It is already gitignored. Never use a
`NEXT_PUBLIC_` prefix here, or the key ships to the browser.

```bash
GNANI_API_KEY=your-key
```

```bash
npm run dev
```

Open http://localhost:3000. The console is at `/call`. The sample call is at `/call?mode=demo`.

Without a key the app still runs: live capture uses the browser Web Speech API, coach audio uses the browser
voice, and `/api/transcribe` plus `/api/speak` return `503 not_configured`.

Browser speech is best-effort. In some browsers and networks it stays connected but never returns a word, so
the live slip can sit at zero lines while the mic meter moves. If that happens, the sample call still works, and
a Gnani key is the fix for real live transcription.

Checks:

```bash
npm run typecheck
npm test
npm run build
```

## Privacy

- Audio: never saved by Kavach. With a Gnani key, short WAV chunks go to Gnani Prisma for transcription. Without
  one, the browser speech service handles them.
- Transcript: saved only when you tick the box. Stored in localStorage on this device. You can review or delete
  it from the setup screen.
- Evidence: generated in the page and downloaded by you. No server copy.

## Three-minute demo

1. Open the landing page and point at the live readout: one score, highlighted phrases, one coach line.
2. Open the console, tick consent and the save box, and play the sample call.
3. Let the score climb to high. Show the coach block turning red and the flags list filling up.
4. The call ends by itself. The evidence sheet opens with tactics, transcript, and buttons.
5. Show print / PDF (full transcript) and the complaint download.
6. Close, press New call, then Review last transcript to show the opt-in save. Delete it to show the cleanup.
7. Switch the spoken language to Hindi and replay. Mention the limits: rule engine, chunked STT, not a legal
   service.
8. If the Gnani key is set, open a live line and let it run for about 20 seconds. New lines appear roughly every
   few seconds, and the coach sentence is spoken by Timbre.

## Layout and design

Charge-slip direction: the console is a printed merchant copy on cool thermal paper. Each manipulation is a
charge with a dotted leader, a capped subtotal and combo bonuses; the safe sentence sits in a solid coach band,
and a rubber stamp (Declined, On hold, Monitoring) lands with the level. Navy is the institutional ground, stamp
red is the alarm, and there are no shadows, gradients or rounded corners. Checked at 1440px and 375px, with
keyboard focus and reduced-motion handling.

The screenshots below are captures of this production build at 1440px (`landing.png`, live sample call,
merchant copy); `mobile.png` is the 375px landing page. The design system is written up in `DESIGN.md`.

![Console](public/screenshots/console.png)

![Evidence sheet](public/screenshots/evidence.png)

## Tests

32 Vitest tests cover the tactic rules, risk floors and combos, coach copy, evidence output, WAV encoding, and
five scripted calls in each language. They are in `src/lib/*.test.ts`. Gnani itself needs a live key, so the
proxies are checked by hand, not in CI.
