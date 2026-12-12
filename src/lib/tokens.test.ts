import { afterEach, describe, expect, it, vi } from "vitest";
import {
  parseDuration,
  signAccessToken,
  signJwt,
  signRefreshToken,
  verifyAccessToken,
  verifyJwt,
  verifyRefreshToken,
} from "./tokens";

const SECRET = "test-secret-value";
const BASE = 1_700_000_000_000;

describe("parseDuration", () => {
  it("reads minutes, days, hours and seconds", () => {
    expect(parseDuration("15m", 1)).toBe(900);
    expect(parseDuration("7d", 1)).toBe(604800);
    expect(parseDuration("2h", 1)).toBe(7200);
    expect(parseDuration("45s", 1)).toBe(45);
    expect(parseDuration("90", 1)).toBe(90);
  });

  it("falls back on bad values", () => {
    expect(parseDuration(undefined, 300)).toBe(300);
    expect(parseDuration("", 300)).toBe(300);
    expect(parseDuration("soon", 300)).toBe(300);
    expect(parseDuration("0m", 300)).toBe(300);
    expect(parseDuration("-5m", 300)).toBe(300);
  });
});

describe("JWT", () => {
  it("signs and verifies a payload", () => {
    const token = signJwt({ sub: "user-1", typ: "access" }, SECRET, 60, BASE);
    const payload = verifyJwt(token, SECRET, BASE + 1000);
    expect(payload).toMatchObject({ sub: "user-1", typ: "access" });
    expect(payload?.exp).toBe(Math.floor(BASE / 1000) + 60);
  });

  it("rejects a token after expiry", () => {
    const token = signJwt({ sub: "user-1" }, SECRET, 10, BASE);
    expect(verifyJwt(token, SECRET, BASE + 10_000)).toBeNull();
    expect(verifyJwt(token, SECRET, BASE + 9000)).not.toBeNull();
  });

  it("rejects a wrong secret", () => {
    const token = signJwt({ sub: "user-1" }, SECRET, 60, BASE);
    expect(verifyJwt(token, "another-secret", BASE)).toBeNull();
  });

  it("rejects a tampered payload", () => {
    const token = signJwt({ sub: "user-1", admin: false }, SECRET, 60, BASE);
    const [head, , signature] = token.split(".");
    const forged = Buffer.from(
      JSON.stringify({ sub: "user-1", admin: true, exp: Math.floor(BASE / 1000) + 60 }),
    ).toString("base64url");
    expect(verifyJwt(`${head}.${forged}.${signature}`, SECRET, BASE)).toBeNull();
  });

  it("rejects an unsigned token", () => {
    const head = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
    const body = Buffer.from(
      JSON.stringify({ sub: "user-1", exp: Math.floor(BASE / 1000) + 60 }),
    ).toString("base64url");
    expect(verifyJwt(`${head}.${body}.`, SECRET, BASE)).toBeNull();
  });
});

describe("typed tokens", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("rejects a refresh token used as an access token", () => {
    vi.stubEnv("ACCESS_TOKEN_SECRET", SECRET);
    vi.stubEnv("REFRESH_TOKEN_SECRET", "refresh-secret");
    const refresh = signJwt({ sub: "user-1", jti: "abc", typ: "refresh" }, "refresh-secret", 60, BASE);
    expect(verifyAccessToken(refresh)).toBeNull();
  });

  it("reads access and refresh payloads", () => {
    vi.stubEnv("ACCESS_TOKEN_SECRET", SECRET);
    vi.stubEnv("REFRESH_TOKEN_SECRET", "refresh-secret");
    const now = Date.now();
    const access = signAccessToken({ id: "user-1", email: "ravi@example.com" }, now);
    const refresh = signRefreshToken("user-1", "jti-1", now);
    expect(access).not.toBeNull();
    expect(refresh).not.toBeNull();
    expect(verifyAccessToken(access ?? "")).toEqual({ id: "user-1", email: "ravi@example.com" });
    expect(verifyRefreshToken(refresh ?? "")).toEqual({ userId: "user-1", jti: "jti-1" });
  });

  it("returns null when secrets are missing", () => {
    vi.stubEnv("ACCESS_TOKEN_SECRET", "");
    vi.stubEnv("REFRESH_TOKEN_SECRET", "");
    expect(signAccessToken({ id: "user-1", email: "ravi@example.com" }, BASE)).toBeNull();
    expect(signRefreshToken("user-1", "jti-1", BASE)).toBeNull();
  });
});
