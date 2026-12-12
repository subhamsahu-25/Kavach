import { createHmac, timingSafeEqual } from "node:crypto";

const DEFAULT_ACCESS_SECONDS = 15 * 60;
const DEFAULT_REFRESH_SECONDS = 7 * 24 * 60 * 60;

export function parseDuration(value: string | undefined, fallbackSeconds: number): number {
  if (!value) return fallbackSeconds;
  const match = /^(\d+)\s*([smhd])?$/i.exec(value.trim());
  if (!match) return fallbackSeconds;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount) || amount <= 0) return fallbackSeconds;
  const unit = (match[2] ?? "s").toLowerCase();
  const scale = unit === "s" ? 1 : unit === "m" ? 60 : unit === "h" ? 3600 : 86400;
  return amount * scale;
}

export function accessTtlSeconds(): number {
  return parseDuration(process.env.ACCESS_TOKEN_EXPIRY, DEFAULT_ACCESS_SECONDS);
}

export function refreshTtlSeconds(): number {
  return parseDuration(process.env.REFRESH_TOKEN_EXPIRY, DEFAULT_REFRESH_SECONDS);
}

function secretFor(kind: "access" | "refresh"): string | null {
  const raw = kind === "access" ? process.env.ACCESS_TOKEN_SECRET : process.env.REFRESH_TOKEN_SECRET;
  const value = raw?.trim();
  return value ? value : null;
}

export function tokenSecretsConfigured(): boolean {
  return Boolean(secretFor("access") && secretFor("refresh"));
}

function encode(value: string): string {
  return Buffer.from(value).toString("base64url");
}

export function signJwt(
  payload: Record<string, unknown>,
  secret: string,
  ttlSeconds: number,
  now = Date.now(),
): string {
  const issued = Math.floor(now / 1000);
  const body = { ...payload, iat: issued, exp: issued + Math.max(1, Math.floor(ttlSeconds)) };
  const head = encode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const data = `${head}.${encode(JSON.stringify(body))}`;
  const signature = createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${signature}`;
}

export function verifyJwt(
  token: string,
  secret: string,
  now = Date.now(),
): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [head, body, signature] = parts;

  let header: unknown;
  try {
    header = JSON.parse(Buffer.from(head, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!header || typeof header !== "object" || (header as { alg?: unknown }).alg !== "HS256") return null;

  const expected = createHmac("sha256", secret).update(`${head}.${body}`).digest();
  const provided = Buffer.from(signature, "base64url");
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) return null;

  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!payload || typeof payload !== "object") return null;
  const exp = (payload as { exp?: unknown }).exp;
  if (typeof exp !== "number" || exp <= Math.floor(now / 1000)) return null;
  return payload as Record<string, unknown>;
}

export function signAccessToken(user: { id: string; email: string }, now = Date.now()): string | null {
  const secret = secretFor("access");
  if (!secret) return null;
  return signJwt({ sub: user.id, email: user.email, typ: "access" }, secret, accessTtlSeconds(), now);
}

export function signRefreshToken(userId: string, jti: string, now = Date.now()): string | null {
  const secret = secretFor("refresh");
  if (!secret) return null;
  return signJwt({ sub: userId, jti, typ: "refresh" }, secret, refreshTtlSeconds(), now);
}

export function verifyAccessToken(token: string | undefined): { id: string; email: string } | null {
  const secret = secretFor("access");
  if (!token || !secret) return null;
  const payload = verifyJwt(token, secret);
  if (!payload || payload.typ !== "access") return null;
  if (typeof payload.sub !== "string" || typeof payload.email !== "string") return null;
  return { id: payload.sub, email: payload.email };
}

export function verifyRefreshToken(token: string | undefined): { userId: string; jti: string } | null {
  const secret = secretFor("refresh");
  if (!token || !secret) return null;
  const payload = verifyJwt(token, secret);
  if (!payload || payload.typ !== "refresh") return null;
  if (typeof payload.sub !== "string" || typeof payload.jti !== "string") return null;
  return { userId: payload.sub, jti: payload.jti };
}
