# Kavach

Kavach is a browser console that sits beside you on a suspicious phone call. It transcribes the call, flags
manipulation tactics as they appear, keeps one risk score, gives you one safe sentence to say, and writes a text
evidence pack you can review before filing a complaint.

Built for HackOdisha 6.0. Hindi and English.

Live build: https://kavach-gc19.onrender.com. Sign-up needs an email you can open, because the account has to
confirm a verification link before it can sign in.

![Landing page](public/screenshots/landing.png)

## What works

- Live transcription with Gnani Prisma v3.0 (`prisma-v3.0`) while the call is on speaker on your phone and this
  console runs on a second device. The browser cuts the mic into 3-second WAV chunks (or sooner after a pause) and posts them to a server route; the route calls Gnani STT. Detection runs on each
  returned line, so the score updates through the call. Without a Gnani key it falls back to the browser Web Speech
  API in Chrome or Edge.
- Coach voice with Gnani Timbre v3.0 (`timbre-v3.0`) when a key is set. The safe sentence is synthesized on the
  server and played as MP3. It falls back to the browser voice if TTS fails.
- A replay demo with a synthetic digital-arrest script in English and Hindi. It needs a signed-in account, but no
  microphone or key.
- 12 tactic rules: OTP, payment, remote access, threat, authority, secrecy, isolation, urgency, courier, KYC,
  prize and identity pressure. Each match is highlighted in the transcript.
- Risk score with combo bonuses and a 100 cap. A lone OTP or remote-access request floors at high risk. A lone
  threat or payment request floors at suspicious.
- Coach line that changes with the risk level: neutral early caution, amber verify, red hang up.
- Text evidence pack (JSON), a complaint draft (TXT), clipboard copy, and print / save as PDF with the full
  transcript.
- Opt-in transcript in localStorage with review and delete. It is never uploaded.
- Hindi UI where the console needs it, including coach advice and status labels.
- An account with email and password, confirmed through a Brevo verification mail. Sessions are httpOnly
  cookies with a 15-minute access token and a 7-day refresh token. `/call` is signed-in only.
- A share link for the finished call: the text evidence pack is saved under a random id and opens at
  `/case/<id>` as a read-only receipt. That page is noindex.
- Scam-number reports: save the caller number after a call and see how many other accounts reported it.
- Alert to a trusted contact: sends the flagged call summary by email through Brevo. SMS is coded but needs a
  paid Brevo SMS add-on.
- An optional Gemini pass after the call for a second read of the transcript, and optional Gemini coach lines.
  Both are extras; with no key or a failed request, the rule engine and the built-in coach copy still run the
  call.

## What this prototype does not do

- It does not record or store call audio. Live WAV chunks are sent to Gnani only for transcription and are not
  written to disk by Kavach. With no key, the browser's speech service processes the audio instead.
- It cannot listen to a call on the same phone that is making it. Android and iOS lock the microphone for other
  apps during a call, so the live console runs on a second device beside the calling phone.
- The database is MongoDB Atlas, and it stores accounts, share-link slips and number reports. Call audio is
  still never stored; only the text pack you choose to share is saved.
- Without `MONGODB_URI` the app cannot be used at all: sign-up, sign-in, share links and number reports all need
  the database. Without `BREVO_API_KEY` and `MAIL_FROM`, sign-up stops at "mail not configured", because there is
  no manual verify path.
- SMS alerts are coded but not proven. Brevo SMS is a paid add-on and it was not active during the build, so
  email alerts are the tested path.
- The Gemini review is a second opinion, not the detector. If it is unconfigured or the request fails, the final
  review panel shows that the second opinion is unavailable, and the risk score is unaffected.
- The detector is a deterministic rule engine, not an LLM classifier. It can miss a scam that uses none of the
  known phrases and it can flag a normal call that uses words like "parcel".
- The complaint draft is a draft, not a legal filing. Kavach is not a police or government service.
- Gnani REST takes clips up to 30 seconds, so the live transcript arrives in chunks rather than word by word.
  The last partial chunk (under the chunk length) is dropped when you end the call.

## Run

```bash
npm install
```

Create `.env.local` in the project root. It is gitignored. Never put these behind a `NEXT_PUBLIC_` prefix, or
the secrets ship to the browser.

Required:

```bash
MONGODB_URI=mongodb+srv://...
ACCESS_TOKEN_SECRET=any-long-random-string
REFRESH_TOKEN_SECRET=another-long-random-string
BREVO_API_KEY=your-brevo-key
MAIL_FROM=verified-sender@yourdomain
```

Optional:

```bash
GNANI_API_KEY=your-key
GEMINI_API_KEY=your-key
APP_URL=https://your-deploy.example
BREVO_SMS_SENDER=...
```

`render.yaml` already generates the two token secrets on deploy; the rest are set by hand in the Render
dashboard.

```bash
npm run dev
```

Open http://localhost:3000. The console is at `/call` and the sample call is at `/call?mode=demo`; both send you
to `/auth` first if you are not signed in.

Without a Gnani key the call still runs: live capture uses the browser Web Speech API, coach audio uses the
browser voice, and `/api/transcribe` plus `/api/speak` return `503 not_configured`. The database and Brevo are
still required, because sign-in does not work without them.

Browser speech is best-effort. In some browsers and networks it stays connected but never returns a word, so
the live slip can sit at zero lines while the mic meter moves. If that happens, the sample call still works, and
a Gnani key is the fix for real live transcription.

Checks:

```bash
npm run typecheck
npm test
npm run build
```

## Deployment

The live build runs on Render straight from `render.yaml` (`npm ci && npm run build`, then `node server.mjs`).
`server.mjs` wraps the Next app in a Node server so the same process can also host `/ws/stt`, a small WebSocket
relay in front of Gnani. The relay exists because Vachana's realtime endpoint does not accept a browser socket
and allows one locale per session. Cloudflare sits in front of the Render URL.

The public surface is set up like this:

- Security headers in `next.config.ts`: HSTS for two years with `includeSubDomains`, `X-Content-Type-Options`,
  `Referrer-Policy`, `X-Frame-Options: DENY`, and a Permissions-Policy that allows the microphone only on this
  site.
- Metadata in `src/app/layout.tsx`: `metadataBase` from `APP_URL` (falling back to `RENDER_EXTERNAL_URL`), Open
  Graph and Twitter tags, and `/og.png` (1440×756) as the preview image.
- Canonical URLs on `/` and `/auth`; the incident receipt at `/case/<id>` is noindex.
- `src/app/robots.ts` blocks `/api/`, `/call`, `/auth`, `/verify`, `/verified` and `/case/`; `src/app/sitemap.ts`
  lists only the landing page.

There is no Content-Security-Policy yet. A strict one needs testing against the `/ws/stt` socket, the coach
audio blob and Next's inline hydration scripts, so it was left out on purpose.

## Privacy

- Audio: never saved by Kavach. With a Gnani key, short WAV chunks go to Gnani Prisma for transcription. Without
  one, the browser speech service handles them.
- Transcript: saved only when you tick the box. Stored in localStorage on this device. You can review or delete
  it from the setup screen.
- Evidence: generated in the page and downloaded by you. If you create a share link, the same text pack is
  stored in MongoDB under a random 12-character id, and anyone with that link can read it. There is no delete
  button or expiry on a slip yet.
- Account: email and a password hash in MongoDB; verification mail goes through Brevo. A number report stores
  your email in a reporter list so one account is not counted twice.

## Three-minute demo

1. Sign in with a confirmed account, then open the landing page and point at the live readout: one score,
   highlighted phrases, one coach line.
2. Open the console, tick consent and the save box, and play the sample call.
3. Let the score climb to high. Show the coach block turning red and the flags list filling up.
4. The call ends by itself. The evidence sheet opens with tactics, transcript, and buttons.
5. Show print / PDF (full transcript) and the complaint download.
6. Create the share link and open `/case/<id>` in a second tab to show the read-only receipt.
7. Press New call, then open Call history to show the locally saved call. Delete it to show the cleanup.
8. Switch the spoken language to Hindi and replay. Mention the limits: rule engine, chunked STT, not a legal
   service.
9. If the Gnani key is set, open a live line on a second device with the call on speaker on your phone, and let
   it run for about 20 seconds. New lines appear roughly every few seconds, and the coach sentence is spoken by
   Timbre.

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

104 Vitest tests in 15 files cover the tactic rules, risk floors and combos, coach copy, evidence and dossier
output, WAV encoding, five scripted calls in each language, password hashing, token handling, the verification
mail, number reports, saved sessions and the site helpers. They are in `src/lib/*.test.ts`. Gnani and Gemini need
live keys, so those routes are checked by hand, not in CI.
