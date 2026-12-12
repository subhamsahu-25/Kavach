import { Lang } from "./coach";
import { TranscriptLine } from "./evidence";
import { Review } from "./review";
import { RiskLevel, scoreRisk } from "./risk";import { detectTactics } from "./tactics";

const KEY_PREFIX = "kavach.history.v3";
const V2_KEY = "kavach.session.v2";
const V1_KEY = "kavach.session.v1";
const MAX_SAVED_LINES = 500;
const MAX_SESSIONS = 20;

function historyKey(account: string): string {
  return `${KEY_PREFIX}:${account.trim().toLowerCase()}`;
}

interface StoredLine {
  id: string;
  at: number;
  text: string;
}

interface StoredReview {
  verdict: RiskLevel;
  summary: string;
  tactics: { name: string; evidence: string }[];
  advice: string;
}

interface StoredSessionPayload {
  id: string;
  savedAt: string;
  language: Lang;
  startedAt: number;
  endedAt: number;
  score: number;
  level: RiskLevel;
  lines: StoredLine[];
  review: StoredReview | null;
}

export interface StoredSession {
  id: string;
  savedAt: string;
  language: Lang;
  startedAt: number;
  endedAt: number;
  score: number;
  level: RiskLevel;
  lines: TranscriptLine[];
  review: Review | null;
}

function isLang(value: unknown): value is Lang {
  return value === "en" || value === "hi";
}

function isLevel(value: unknown): value is RiskLevel {
  return value === "safe" || value === "suspicious" || value === "high";
}

function isStoredLine(value: unknown): value is StoredLine {
  if (!value || typeof value !== "object") return false;
  const line = value as Record<string, unknown>;
  return (
    typeof line.id === "string" &&
    typeof line.text === "string" &&
    typeof line.at === "number" &&
    Number.isFinite(line.at)
  );
}

function parseReview(value: unknown): Review | null {
  if (!value || typeof value !== "object") return null;
  const review = value as Record<string, unknown>;
  if (!isLevel(review.verdict)) return null;
  if (typeof review.summary !== "string" || typeof review.advice !== "string") return null;
  if (!Array.isArray(review.tactics)) return null;
  return {
    verdict: review.verdict,
    summary: review.summary.slice(0, 200),
    advice: review.advice.slice(0, 200),
    tactics: review.tactics
      .filter((item): item is { name: string; evidence: string } =>
        Boolean(item) &&
        typeof (item as { name?: unknown }).name === "string" &&
        typeof (item as { evidence?: unknown }).evidence === "string",
      )
      .slice(0, 5)
      .map((item) => ({ name: item.name.slice(0, 40), evidence: item.evidence.slice(0, 120) })),
  };
}

function parseSession(value: unknown): StoredSession | null {
  if (!value || typeof value !== "object") return null;
  const parsed = value as Partial<StoredSessionPayload>;
  if (typeof parsed.id !== "string" || !parsed.id) return null;
  if (!isLang(parsed.language) || !isLevel(parsed.level)) return null;
  if (typeof parsed.startedAt !== "number" || typeof parsed.endedAt !== "number") return null;
  if (typeof parsed.score !== "number" || !Array.isArray(parsed.lines)) return null;

  const lines = parsed.lines
    .filter(isStoredLine)
    .map((line) => ({
      id: line.id,
      at: Math.max(0, Math.floor(line.at)),
      text: line.text.slice(0, 5000),
      matches: detectTactics(line.text),
    }));
  if (lines.length === 0) return null;

  return {
    id: parsed.id,
    savedAt:
      typeof parsed.savedAt === "string" && parsed.savedAt
        ? parsed.savedAt
        : new Date(parsed.endedAt).toISOString(),
    language: parsed.language,
    startedAt: parsed.startedAt,
    endedAt: parsed.endedAt,
    score: Math.min(100, Math.max(0, Math.round(parsed.score))),
    level: parsed.level,
    lines,
    review: parseReview(parsed.review),
  };
}

function readAll(account: string): StoredSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(historyKey(account));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(parseSession)
      .filter((session): session is StoredSession => Boolean(session))
      .sort((a, b) => b.endedAt - a.endedAt);
  } catch {
    return [];
  }
}

function writeAll(account: string, sessions: StoredSession[]): boolean {
  try {
    window.localStorage.setItem(
      historyKey(account),
      JSON.stringify(
        sessions.slice(0, MAX_SESSIONS).map((session) => ({
          id: session.id,
          savedAt: session.savedAt,
          language: session.language,
          startedAt: session.startedAt,
          endedAt: session.endedAt,
          score: session.score,
          level: session.level,
          lines: session.lines.slice(-MAX_SAVED_LINES).map(({ id, at, text }) => ({ id, at, text })),
          review: session.review,
        })),
      ),
    );
    return true;
  } catch {
    return false;
  }
}

function migrateV2(): StoredSession | null {
  try {
    window.localStorage.removeItem(V1_KEY);
    const raw = window.localStorage.getItem(V2_KEY);
    if (!raw) return null;
    window.localStorage.removeItem(V2_KEY);
    const parsed = JSON.parse(raw) as {
      savedAt?: string;
      language?: unknown;
      source?: unknown;
      startedAt?: unknown;
      endedAt?: unknown;
      lines?: unknown;
    };
    if (parsed.source !== "live" || !isLang(parsed.language)) return null;
    if (typeof parsed.startedAt !== "number" || typeof parsed.endedAt !== "number") return null;
    if (!Array.isArray(parsed.lines)) return null;
    const lines = parsed.lines
      .filter(isStoredLine)
      .map((line) => ({
        id: line.id,
        at: Math.max(0, Math.floor(line.at)),
        text: line.text.slice(0, 5000),
        matches: detectTactics(line.text),
      }));
    if (lines.length === 0) return null;
    const risk = scoreRisk(lines.flatMap((line) => line.matches));
    return {
      id: `migrated-${parsed.endedAt}`,
      savedAt:
        typeof parsed.savedAt === "string" && parsed.savedAt
          ? parsed.savedAt
          : new Date(parsed.endedAt).toISOString(),
      language: parsed.language,
      startedAt: parsed.startedAt,
      endedAt: parsed.endedAt,
      score: risk.score,
      level: risk.level,
      lines,
      review: null,
    };
  } catch {
    return null;
  }
}

export function saveSession(
  account: string,
  session: {
    id: string;
    language: Lang;
    lines: TranscriptLine[];
    startedAt: number;
    endedAt: number;
    score: number;
    level: RiskLevel;
    review: Review | null;
  },
): boolean {
  if (typeof window === "undefined" || session.lines.length === 0) return false;
  const all = readAll(account);
  const existing = all.find((item) => item.id === session.id);
  const next: StoredSession = {
    id: session.id,
    savedAt: existing?.savedAt ?? new Date().toISOString(),
    language: session.language,
    startedAt: session.startedAt,
    endedAt: session.endedAt || Date.now(),
    score: Math.min(100, Math.max(0, Math.round(session.score))),
    level: session.level,
    lines: session.lines,
    review: session.review,
  };
  const rest = all.filter((item) => item.id !== session.id);
  return writeAll(account, [next, ...rest]);
}

export function loadSessions(account: string): StoredSession[] {
  if (typeof window === "undefined") return [];
  const sessions = readAll(account);
  if (sessions.length > 0) return sessions;
  const migrated = migrateV2();
  if (migrated) {
    writeAll(account, [migrated]);
    return [migrated];
  }
  return [];
}

export function deleteSession(account: string, id: string): void {
  if (typeof window === "undefined") return;
  const rest = readAll(account).filter((item) => item.id !== id);
  if (rest.length === 0) {
    try {
      window.localStorage.removeItem(historyKey(account));
    } catch {
      return;
    }
    return;
  }
  writeAll(account, rest);
}

export function clearSessions(account: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(historyKey(account));
    window.localStorage.removeItem(V2_KEY);
    window.localStorage.removeItem(V1_KEY);
  } catch {
    return;
  }
}
