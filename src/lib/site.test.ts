import { afterEach, describe, expect, it, vi } from "vitest";
import { publicOrigin } from "./site";

describe("publicOrigin", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prefers APP_URL and trims trailing slashes", () => {
    vi.stubEnv("APP_URL", "https://kavach.onrender.com///");
    const request = new Request("http://localhost:3000/api/auth/signup");
    expect(publicOrigin(request)).toBe("https://kavach.onrender.com");
  });

  it("uses Render's service URL when APP_URL is missing", () => {
    vi.stubEnv("APP_URL", "");
    vi.stubEnv("RENDER_EXTERNAL_URL", "https://kavach.onrender.com");
    const request = new Request("http://localhost:3000/api/auth/signup");
    expect(publicOrigin(request)).toBe("https://kavach.onrender.com");
  });

  it("uses forwarded headers behind a proxy", () => {
    vi.stubEnv("APP_URL", "");
    const request = new Request("http://localhost:3000/api/auth/signup", {
      headers: { "x-forwarded-host": "kavach.onrender.com", "x-forwarded-proto": "https" },
    });
    expect(publicOrigin(request)).toBe("https://kavach.onrender.com");
  });

  it("falls back to the host header", () => {
    vi.stubEnv("APP_URL", "");
    const request = new Request("http://localhost:3000/api/auth/signup", {
      headers: { host: "kavach.test:8080" },
    });
    expect(publicOrigin(request)).toBe("http://kavach.test:8080");
  });

  it("falls back to the request url", () => {
    vi.stubEnv("APP_URL", "");
    const request = new Request("http://localhost:3000/api/auth/signup");
    expect(publicOrigin(request)).toBe("http://localhost:3000");
  });
});
