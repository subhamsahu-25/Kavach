import { afterEach, describe, expect, it, vi } from "vitest";
import { mailConfigured, sendVerificationEmail, verificationMessage } from "./mail";

describe("mailConfigured", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("needs both the key and the sender", () => {
    vi.stubEnv("BREVO_API_KEY", "");
    vi.stubEnv("MAIL_FROM", "no-reply@example.com");
    expect(mailConfigured()).toBe(false);
    vi.stubEnv("BREVO_API_KEY", "key");
    vi.stubEnv("MAIL_FROM", "");
    expect(mailConfigured()).toBe(false);
    vi.stubEnv("MAIL_FROM", "no-reply@example.com");
    expect(mailConfigured()).toBe(true);
  });
});

describe("verificationMessage", () => {
  it("carries the link in text and html", () => {
    const link = "https://kavach.test/verify?token=abc";
    const message = verificationMessage(link);
    expect(message.subject).toBe("Verify your Kavach email");
    expect(message.text).toContain(link);
    expect(message.html).toContain(link);
    expect(message.text).toContain("24 hours");
  });

  it("escapes the link in html", () => {
    const message = verificationMessage('https://kavach.test/verify?token=a&b="c"');
    expect(message.html).toContain("&amp;b=&quot;c&quot;");
  });
});

describe("sendVerificationEmail", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("posts a Brevo transactional email", async () => {
    vi.stubEnv("BREVO_API_KEY", "brevo-key");
    vi.stubEnv("MAIL_FROM", "no-reply@example.com");
    vi.stubEnv("MAIL_FROM_NAME", "Kavach");
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    await sendVerificationEmail("ravi@example.com", "https://kavach.test/verify?token=abc");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(init.method).toBe("POST");
    const headers = init.headers as Record<string, string>;
    expect(headers["api-key"]).toBe("brevo-key");
    expect(headers["Content-Type"]).toBe("application/json");
    const body = JSON.parse(String(init.body)) as {
      sender: { name: string; email: string };
      to: { email: string }[];
      subject: string;
      textContent: string;
      htmlContent: string;
    };
    expect(body.sender).toEqual({ name: "Kavach", email: "no-reply@example.com" });
    expect(body.to).toEqual([{ email: "ravi@example.com" }]);
    expect(body.subject).toBe("Verify your Kavach email");
    expect(body.textContent).toContain("https://kavach.test/verify?token=abc");
    expect(body.htmlContent).toContain("https://kavach.test/verify?token=abc");
  });

  it("throws when Brevo rejects the message", async () => {
    vi.stubEnv("BREVO_API_KEY", "brevo-key");
    vi.stubEnv("MAIL_FROM", "no-reply@example.com");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 401 })));
    await expect(
      sendVerificationEmail("ravi@example.com", "https://kavach.test/verify?token=abc"),
    ).rejects.toThrow("Brevo responded 401");
  });

  it("throws when mail env is missing", async () => {
    vi.stubEnv("BREVO_API_KEY", "");
    vi.stubEnv("MAIL_FROM", "");
    await expect(
      sendVerificationEmail("ravi@example.com", "https://kavach.test/verify?token=abc"),
    ).rejects.toThrow("Mail is not configured");
  });
});
