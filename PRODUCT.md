# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People in India who are on, or have just ended, a suspicious phone call: fake digital arrest, OTP request, KYC block, parcel, prize or payment scams. They are often on a phone, with the caller on speaker, under pressure, and not technical. A second audience is the person reviewing a saved transcript after the call, or a judge watching the hackathon demo.

## Product Purpose

Kavach is a browser console that sits beside a suspicious call. It transcribes the call, flags manipulation tactics as they appear, keeps one risk score, gives one safe sentence to say, and writes a text evidence pack plus a complaint draft. Success means the user stops complying and verifies through an official channel, and leaves with text they can file.

## Positioning

A deterministic, explainable tactic detector with one risk number and one sentence, running beside a live Hindi-English call. It requires an account for the console, never stores audio, and works without a paid speech provider by falling back to the browser's speech stack.

## Operating Context

The phone is on speaker. The room may be noisy. The user has seconds, not minutes, and may be frightened or alone. The console runs mid-call on a second device beside the calling phone (a laptop, or a phone when the call is on another phone), because Android and iOS block mic capture on the phone that is on the call. The demo replay is watched in a browser during a pitch. Saved transcripts are reviewed after the call.

## Capabilities and Constraints

- 12 tactic rules, each explainable from the transcript text; risk score 0-100 with floors and combo bonuses.
- Live capture in WAV chunks (max 3 seconds, flushed early on silence) through a server proxy to Gnani Prisma STT, or browser Web Speech when no key is set.
- Coach sentence per risk level, spoken through Gnani Timbre TTS when configured, browser voice otherwise.
- Text evidence pack (JSON), complaint draft (TXT), clipboard copy, print / save as PDF with the full transcript.
- Opt-in transcript in localStorage with review and delete; never uploaded.
- Hindi and English UI and demo scripts, including Hindi-English code-mix speech.
- Synthetic demo calls only. No database, no account, no server copy of evidence.
- No audio is stored by Kavach; short live chunks go only to the speech provider.
- The detector is a rule engine, not an LLM classifier. It can miss a scam that uses none of the known phrases and can flag a normal call.
- Kavach is not a police or government service.

## Brand Commitments

The name Kavach. Hindi and English only. Never present the prototype as a live government or police service. Never claim audio is stored or that detection is smarter than the rule engine.

## Evidence on Hand

Synthetic demo scripts in code, for English and Hindi. No real call recordings, no real phone numbers, no testimonials, no user data, no benchmarks. Any demonstration data in the UI is labelled synthetic.

## Product Principles

1. The safe sentence is the product; analysis supports it.
2. Every flag must be traceable to words in the transcript.
3. Nothing leaves the device except short transcription clips.
4. It must be readable at a glance, in two languages, by a frightened person.
5. Never claim more detection power than the rules actually have.

## Accessibility & Inclusion

Hindi and English at equal standing, including mixed speech. Keyboard focus, visible focus, reduced motion, and a 375px layout are required. Text and state colours must stay readable under stress and on a dim phone screen.
