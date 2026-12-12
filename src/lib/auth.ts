import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { ObjectId } from "mongodb";
import { dbConfigured, getDb } from "./db";
import {
  accessTtlSeconds,
  refreshTtlSeconds,
  signAccessToken,
  signRefreshToken,
  tokenSecretsConfigured,
  verifyAccessToken,
  verifyRefreshToken,
} from "./tokens";

export const ACCESS_COOKIE = "kavach_access";
export const REFRESH_COOKIE = "kavach_refresh";
const LEGACY_COOKIE = "kavach_session";

export interface SessionUser {
  id: string;
  email: string;
}

interface RefreshDoc {
  jti: string;
  userId: ObjectId;
  createdAt: Date;
  expiresAt: Date;
}

interface UserDoc {
  _id?: ObjectId;
  email: string;
  emailVerified?: boolean;
  verifyTokenHash?: string;
  verifyTokenExpires?: Date;
  verifySentAt?: Date;
}

export function authConfigured(): boolean {
  return dbConfigured() && tokenSecretsConfigured();
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function newOpaqueToken(): string {
  return randomBytes(32).toString("hex");
}

function cookieBase(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

async function setTokenCookies(accessToken: string, refreshToken: string): Promise<void> {
  const store = await cookies();
  store.set(ACCESS_COOKIE, accessToken, cookieBase(accessTtlSeconds()));
  store.set(REFRESH_COOKIE, refreshToken, cookieBase(refreshTtlSeconds()));
  store.delete(LEGACY_COOKIE);
}

export async function clearSessionCookies(): Promise<void> {
  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
  store.delete(LEGACY_COOKIE);
}

async function storeRefreshSession(userId: string, jti: string): Promise<void> {
  if (!ObjectId.isValid(userId)) throw new Error("Invalid user id");
  const db = await getDb();
  const now = Date.now();
  await db.collection<RefreshDoc>("sessions").insertOne({
    jti,
    userId: new ObjectId(userId),
    createdAt: new Date(now),
    expiresAt: new Date(now + refreshTtlSeconds() * 1000),
  });
}

async function issueTokens(user: SessionUser): Promise<{ accessToken: string; refreshToken: string } | null> {
  const jti = newOpaqueToken();
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user.id, jti);
  if (!accessToken || !refreshToken) return null;
  await storeRefreshSession(user.id, jti);
  return { accessToken, refreshToken };
}

export async function startSession(user: SessionUser): Promise<boolean> {
  const tokens = await issueTokens(user);
  if (!tokens) return false;
  await setTokenCookies(tokens.accessToken, tokens.refreshToken);
  return true;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  return verifyAccessToken(store.get(ACCESS_COOKIE)?.value);
}

export async function rotateSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const payload = verifyRefreshToken(store.get(REFRESH_COOKIE)?.value);
  if (!payload || !ObjectId.isValid(payload.userId)) return null;

  const db = await getDb();
  const removed = await db.collection<RefreshDoc>("sessions").findOneAndDelete({ jti: payload.jti });
  if (!removed) return null;

  const user = await db
    .collection<UserDoc>("users")
    .findOne({ _id: new ObjectId(payload.userId) }, { projection: { email: 1, emailVerified: 1 } });
  if (!user || !user.emailVerified) return null;

  const sessionUser = { id: payload.userId, email: user.email };
  const tokens = await issueTokens(sessionUser);
  if (!tokens) return null;
  await setTokenCookies(tokens.accessToken, tokens.refreshToken);
  return sessionUser;
}

export async function resolveSessionUser(): Promise<SessionUser | null> {
  const current = await getSessionUser();
  if (current) return current;
  if (!authConfigured()) return null;
  try {
    return await rotateSession();
  } catch {
    return null;
  }
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const payload = verifyRefreshToken(store.get(REFRESH_COOKIE)?.value);
  if (payload && dbConfigured()) {
    try {
      const db = await getDb();
      await db.collection<RefreshDoc>("sessions").deleteOne({ jti: payload.jti });
    } catch {}
  }
  await clearSessionCookies();
}

export async function completeVerification(token: string): Promise<SessionUser | null> {
  const db = await getDb();
  const user = await db.collection<UserDoc>("users").findOneAndUpdate(
    { verifyTokenHash: sha256(token), verifyTokenExpires: { $gt: new Date() } },
    {
      $set: { emailVerified: true },
      $unset: { verifyTokenHash: "", verifyTokenExpires: "", verifySentAt: "" },
    },
    { returnDocument: "after", projection: { email: 1 } },
  );
  if (!user) return null;
  return { id: user._id.toString(), email: user.email };
}
