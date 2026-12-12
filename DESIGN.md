---
name: Kavach
description: A charge-slip warning console for suspicious calls, printed on cool thermal paper.
colors:
  paper: "#eff1ea"
  slip: "#fbfbf6"
  ink: "#151713"
  navy: "#13294b"
  signal-red: "#c92a22"
  amber: "#9a5b00"
  safe-green: "#1d6b4f"
  carbon: "#4a4f46"
  copy: "#70766a"
  line: "#d3d6cb"
  line-strong: "#a9aea0"
  sheet: "#ffffff"
typography:
  display:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "clamp(2.6rem, 6.4vw, 4.6rem)"
    fontWeight: 700
    lineHeight: 0.96
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "2.125rem"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.15
  body:
    fontFamily: "Mukta, Nirmala UI, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.75
  label:
    fontFamily: "Spline Sans Mono, Consolas, monospace"
    fontSize: "0.6875rem"
    fontWeight: 500
    letterSpacing: "0.08em"
rounded:
  none: "0px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.signal-red}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.none}"
    padding: "12px 20px"
  button-primary-hover:
    backgroundColor: "{colors.navy}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "12px 20px"
  slip:
    backgroundColor: "{colors.slip}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "20px"
---

# Design System: Kavach

## Overview

**Creative North Star: "The Merchant Copy"**

Kavach looks like the paperwork a fraudulent charge would leave behind, repurposed to warn you. The console is a narrow thermal-paper slip with dotted leaders, a running total, itemized manipulation charges and a rubber stamp that lands when the call crosses the line. The landing page is the same slip pinned to a navy notice board. Nothing floats; everything is ruled, measured and printed.

The system is deliberately unglamorous. There are no cards inside cards, no gradients, no glows and no corner radii. Depth comes from paper bands, double rules and one element overlapping another, the way a real receipt sits on a folder. Type is a tight grotesk for verdicts, a warm humanist sans for Hindi and English body copy, and a monospace for anything that behaves like data: time, score, reference numbers, labels.

Red is an alarm, not a theme. It appears on charges, the decline stamp and the recovery band; navy carries institutional weight; amber is a hold, not a failure; green is only a calm monitoring state. The result should feel like a document you could hand to a bank or a police officer, not a startup dashboard.

**Key Characteristics:**

- One slip is the container for risk, charges and the safe sentence.
- Dotted leaders and double rules replace spacing tricks and cards.
- Monospace data, grotesk verdicts, humanist body text.
- Stamps, barcodes and reference numbers as functional evidence furniture.
- Flat, square, print-derived surfaces at every viewport.

## Colors

A cool paper field, a navy institutional ground, and one stamp-red alarm.

### Primary

- **Stamp Red** (#c92a22): the live charge amounts, primary actions, the high-risk band and the declined stamp. Never used as a background for long body text.
- **Slip Navy** (#13294b): the hero ground, the safe coach block, checkbox fills and the merchant-copy header band. It is the "official" voice.

### Secondary

- **Hold Amber** (#9a5b00): suspicious-state stamp, notice borders and meter fill. A warning to verify, not a verdict.
- **Monitoring Green** (#1d6b4f): the safe state label and its meter fill only.

### Neutral

- **Cool Paper** (#eff1ea): page ground behind every surface.
- **Thermal Slip** (#fbfbf6): the receipt surface, slightly warmer and lighter than the page.
- **Press Ink** (#151713): primary text, double rules, stamp borders and secondary button outlines.
- **Carbon** (#4a4f46): labels, captions, secondary body text on paper.
- **Copy Grey** (#70766a): disabled text and the quietest metadata.
- **Rule Line** (#d3d6cb) and **Strong Rule** (#a9aea0): hairline and dotted dividers; the strong line also draws leaders.
- **Sheet White** (#ffffff): the merchant-copy dialog and print output.

### Named Rules

**The Alarm Reserve Rule.** Stamp red marks a charge against the user. It never decorates a neutral section, and it never carries a paragraph.

**The Two Temperatures Rule.** Navy is authority and safety guidance; red is accusation. A block is one or the other, never both.

## Typography

**Display Font:** Archivo (with Arial Narrow, system-ui)
**Body Font:** Mukta (with Nirmala UI, system-ui)
**Label/Mono Font:** Spline Sans Mono (with Consolas)

**Character:** Archivo gives short verdicts the compression of a printed notice. Mukta keeps Devanagari and Latin at the same weight and rhythm, so Hindi never looks like a translation. Spline Sans Mono makes timestamps, scores and receipt references read as recorded facts.

### Hierarchy

- **Display** (700, clamp 2.6–4.6rem, 0.96): hero verdict and section headlines; sentence case, balanced, tight tracking.
- **Headline** (700, 2.125rem, 1.02): sub-section and evidence-dialog headings.
- **Title** (700, 1.125rem, 1.15): step names, caller rows and card-free section leads.
- **Body** (400, 0.9375rem, 1.75): product explanation and transcript lines; keep lines under about 70 characters.
- **Label** (500, 0.6875rem, 0.08em, uppercase): receipt field names, meter scale, status words and table headers. Never below 11px.

### Named Rules

**The Recorded Facts Rule.** If it is a number, a time, a reference or a state, set it in monospace with tabular numerals. If it is a sentence a human says, set it in Mukta.

## Layout

A centered max-width container (1280px) with 20px gutters. The landing hero is a two-column split at `lg`: verdict copy on the left, a 440px slip on the right; below `lg` the slip stacks under the copy. The call console is a two-column grid at `lg` (`minmax(0,1fr)` transcript plus a 400px slip); below `lg` the slip comes first, because the risk total and safe sentence matter more than the log while a call is live.

Sections are separated by full-width hairline rules rather than floating containers. Vertical rhythm is 56–64px per section on desktop and 40–56px on mobile. The slip uses a tighter internal rhythm: 20px side padding, 12–16px between fields, 8px between rows. All layout collapses to a single column at 375px with no horizontal scroll.

## Elevation & Depth

There are no shadows. The system is flat by doctrine. Depth is conveyed by stacking three paper values (page, slip, white sheet), by solid colour bands that interrupt the receipt, and by the merchant-copy dialog sitting on a dimmed ground. The only overlap is the rubber stamp, rotated over a band or beside the score.

### Named Rules

**The Flat-Sheet Rule.** If an element needs to look raised, give it a rule, a band or a second sheet of paper. Never a shadow, blur or gradient.

## Shapes

Everything is square. Borders are 1px hairlines, 2px section rules, 3px double rules for receipt totals and stamp frames. Corners are never rounded. The recurring silhouettes are the torn receipt edge (2px dashed bottom border), the double-rule total, the dotted leader and the rotated double-border stamp. Checkboxes are square with a 1.5px carbon outline and a navy fill when checked.

## Components

### Buttons

- **Shape:** square (0px radius), 1px border, 12px by 20px padding, 14px semibold label.
- **Primary:** stamp red ground with white text; hover swaps to navy. Disabled falls back to the line colour with copy-grey text.
- **Secondary:** transparent with press-ink border and ink text; hover inverts to ink ground with slip text.
- **Link button:** inline text with a 2px underline that turns red on hover. Icons are 1.6px-stroke line drawings, never glyphs.

### Cards / Containers

- **Corner Style:** none.
- **Background:** thermal slip on paper; white sheet inside the dialog; navy or red bands for state.
- **Shadow Strategy:** none, per the Flat-Sheet Rule.
- **Border:** 1px ink at 25% for the slip outline; 2px dashed strong line at the tear edge.
- **Internal Padding:** 20px sides; 16–20px top and bottom.

### Inputs / Fields

- **Style:** transparent ground, 1px bottom rule or 1px full border, square corners, body type.
- **Focus:** 2px stamp-red outline with 3px offset, visible on every interactive element.
- **Error:** full 1px red border with a 5% red tint, never a left stripe.

### Navigation

A single top bar with a 3px navy top rule: Archivo wordmark, Devanagari कवच, and body-font links. Links are plain ink text with an arrow on the console action; no pills, no active underline beyond weight. On mobile the nav keeps only the wordmark and the single console/overview link.

### Risk Meter

A mono label and a level stamp sit above a 64px tabular score. Twenty five-point boxes form the meter; filled boxes use the level colour, empty boxes keep a strong hairline. The scale reads 0 / 25 / 60 / 100, matching the engine thresholds. At safe the stamp is replaced by a plain mono state word.

### Rubber Stamp

An inline-block frame with a 3px double border, Archivo 800 uppercase, rotated −6°, 92% opacity. Red for declined, amber for on hold, navy for monitoring. It settles in over 420ms from −11° and 1.18 scale with an exponential ease-out; under `prefers-reduced-motion` it is static.

### Coach Block

A solid full-bleed band inside the slip: navy at safe, amber at suspicious, red at high. It carries one uppercase mono label, the single safe sentence at display size, two outline icon buttons (speak, mute), and a one-line disclaimer. It is the loudest element in the console by design.

### Transcript Log

Rows divided by dotted strong rules, mono timestamps at 11px, body speech text, and flagged phrases marked with a red 2px underline plus semibold ink. No chat bubbles, no avatars, no rounded rows. The log is a call record, not a messaging thread.

## Do's and Don'ts

### Do:

- **Do** keep risk, charges and the safe sentence inside one slip with a single reference number.
- **Do** use dotted leaders for every label-to-amount pair and a double rule above totals.
- **Do** reserve red for charges, the decline stamp and the recovery band.
- **Do** set numbers, times, references and states in tabular monospace at 11px or larger.
- **Do** give every level change a stamp or a plain state word; never leave the level implicit.
- **Do** keep the slip first on mobile and preserve the 375px single-column layout.
- **Do** label synthetic demo data as synthetic wherever it appears.

### Don't:

- **Don't** add shadows, glows, gradients, glass or rounded corners.
- **Don't** put cards inside cards or wrap the slip in a second decorative frame.
- **Don't** use side-stripe alerts; use a full border with a light tint.
- **Don't** use red behind paragraphs or as a general brand accent.
- **Don't** ship functional text below 11px or body text below 12px.
- **Don't** use emoji, glyph icons or decorative kickers above headings.
- **Don't** animate anything except the stamp settle and the live-call pulse.
