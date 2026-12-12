import { TranscriptLine } from "./evidence";
import { formatClock, sessionRef } from "./format";
import { StoredSession } from "./storage";
import { TacticMatch, uniqueTactics } from "./tactics";

export function transcriptOf(lines: TranscriptLine[]): string {
  return lines.map((line) => line.text).join("\n");
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function transcriptHash(lines: TranscriptLine[]): Promise<string> {
  return sha256Hex(transcriptOf(lines));
}

export function dossierCharges(session: StoredSession): TacticMatch[] {
  return uniqueTactics(session.lines.flatMap((line) => line.matches));
}

export function dossierFileName(session: StoredSession): string {
  const stamp = new Date(session.endedAt).toISOString().slice(0, 16).replaceAll(":", "-");
  return `kavach-dossier-${stamp}.txt`;
}

export function dossierText(session: StoredSession, hash: string): string {
  const duration = formatClock(Math.floor((session.endedAt - session.startedAt) / 1000));
  const charges = dossierCharges(session);
  const review = session.review
    ? [
        `Verdict: ${session.review.verdict}`,
        session.review.summary,
        ...session.review.tactics.map((tactic) => `- ${tactic.name} — "${tactic.evidence}"`),
        `Advice: ${session.review.advice}`,
      ]
    : ["No Gemini review for this call."];

  return [
    "KAVACH CALL DOSSIER",
    `Slip: ${sessionRef(session.endedAt)}`,
    `Saved: ${new Date(session.savedAt).toLocaleString()}`,
    `Call: ${new Date(session.startedAt).toLocaleString()} — ${duration} · ${
      session.language === "hi" ? "Hindi" : "English"
    }`,
    `Risk: ${session.score}/100 (${session.level})`,
    `Transcript SHA-256: ${hash}`,
    "",
    "CHARGES",
    ...(charges.length > 0 ? charges.map((charge) => `- ${charge.label} +${charge.weight}`) : ["- none"]),
    "",
    "FINAL REVIEW",
    ...review,
    "",
    "TRANSCRIPT",
    ...session.lines.map((line) => `${formatClock(line.at)}  ${line.text}`),
    "",
    "Audio was never stored. This dossier is a local record, not a legal verdict.",
  ].join("\n");
}
