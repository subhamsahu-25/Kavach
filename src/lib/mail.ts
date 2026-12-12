const BREVO_URL = "https://api.brevo.com/v3/smtp/email";

const BREVO_SMS_URL = "https://api.brevo.com/v3/transactionalSMS/sms";

export function mailConfigured(): boolean {
  return Boolean(process.env.BREVO_API_KEY?.trim() && process.env.MAIL_FROM?.trim());
}

export function smsConfigured(): boolean {
  return Boolean(process.env.BREVO_API_KEY?.trim() && process.env.BREVO_SMS_SENDER?.trim());
}

export interface AlertDetails {
  callerNumber: string;
  score: number;
  level: string;
  summary: string;
  advice: string;
}

export function alertEmail(details: AlertDetails): { subject: string; text: string; html: string } {
  const subject = "Kavach alert: a call on your family member's phone looked like a scam";
  const text = [
    "Kavach flagged a call on your family member's phone.",
    "",
    `Caller: ${details.callerNumber || "not recorded"}`,
    `Risk: ${details.score}/100 (${details.level})`,
    details.summary,
    details.advice ? `Suggested next step: ${details.advice}` : "",
    "",
    "Please call them now on another number. If money has moved, report to 1930 and your bank.",
    "This alert came from Kavach. Call audio was never stored.",
  ].join("\n");
  const html = `<div style="background:#eff1ea;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#151713">
  <div style="max-width:520px;margin:0 auto;background:#fbfbf6;border:1px solid #a9aea0;padding:24px">
    <p style="margin:0 0 12px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#c92a22">Kavach alert</p>
    <h1 style="margin:0 0 12px;font-size:22px">A call looked like a scam</h1>
    <p style="margin:0 0 8px;font-size:15px;line-height:1.5"><strong>Caller:</strong> ${escapeHtml(
      details.callerNumber || "not recorded",
    )}</p>
    <p style="margin:0 0 8px;font-size:15px;line-height:1.5"><strong>Risk:</strong> ${details.score}/100 (${escapeHtml(
      details.level,
    )})</p>
    <p style="margin:0 0 8px;font-size:15px;line-height:1.5">${escapeHtml(details.summary)}</p>
    ${
      details.advice
        ? `<p style="margin:0 0 8px;font-size:15px;line-height:1.5"><strong>Next step:</strong> ${escapeHtml(
            details.advice,
          )}</p>`
        : ""
    }
    <p style="margin:16px 0 0;font-size:15px;line-height:1.5">Please call them now on another number. If money has moved, report to 1930 and your bank.</p>
    <p style="margin:12px 0 0;font-size:12px;line-height:1.5;color:#4a4f46">Call audio was never stored. This is a guidance alert, not a legal verdict.</p>
  </div>
</div>`;
  return { subject, text, html };
}

async function brevoDetail(response: Response): Promise<string> {
  const body = await response.text().catch(() => "");
  try {
    const parsed = JSON.parse(body) as { message?: unknown; error?: unknown };
    if (typeof parsed.message === "string") return parsed.message;
    if (typeof parsed.error === "string") return parsed.error;
  } catch {}
  return body.slice(0, 300) || "no detail";
}

export async function sendAlertEmail(to: string, details: AlertDetails): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const from = process.env.MAIL_FROM?.trim();
  if (!apiKey || !from) throw new Error("Mail is not configured");
  const message = alertEmail(details);
  const response = await fetch(BREVO_URL, {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: process.env.MAIL_FROM_NAME?.trim() || "Kavach", email: from },
      to: [{ email: to }],
      subject: message.subject,
      textContent: message.text,
      htmlContent: message.html,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Brevo email ${response.status}: ${await brevoDetail(response)}`);
}

export async function sendAlertSms(to: string, details: AlertDetails): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const sender = process.env.BREVO_SMS_SENDER?.trim();
  if (!apiKey || !sender) throw new Error("SMS is not configured");
  const content = [
    "Kavach alert: a call on your family member's phone looked like a scam.",
    `Caller ${details.callerNumber || "unknown"}, risk ${details.score}/100.`,
    "Call them now on another number. If money moved, report to 1930.",
  ].join(" ");
  const response = await fetch(BREVO_SMS_URL, {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender,
      recipient: to.replace(/\D/g, ""),
      content,
      type: "transactional",
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Brevo SMS ${response.status}: ${await brevoDetail(response)}`);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function verificationMessage(link: string): { subject: string; text: string; html: string } {
  const subject = "Verify your Kavach email";
  const text = [
    "Confirm your email to open the Kavach console.",
    "",
    link,
    "",
    "This link works once and expires in 24 hours.",
    "If you did not create a Kavach account, ignore this email.",
  ].join("\n");
  const safeLink = escapeHtml(link);
  const html = `<div style="background:#eff1ea;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#151713">
  <div style="max-width:520px;margin:0 auto;background:#fbfbf6;border:1px solid #a9aea0;padding:24px">
    <p style="margin:0 0 12px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#c92a22">Kavach</p>
    <h1 style="margin:0 0 12px;font-size:24px">Confirm your email</h1>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.5">One click opens the console. This link works once and expires in 24 hours.</p>
    <a href="${safeLink}" style="display:inline-block;background:#c92a22;color:#ffffff;padding:12px 20px;text-decoration:none;font-weight:bold">Confirm email</a>
    <p style="margin:20px 0 0;font-size:12px;line-height:1.5;color:#4a4f46">If the button does not work, paste this link:<br>${safeLink}</p>
    <p style="margin:12px 0 0;font-size:12px;line-height:1.5;color:#4a4f46">If you did not create a Kavach account, ignore this email.</p>
  </div>
</div>`;
  return { subject, text, html };
}

export async function sendVerificationEmail(to: string, link: string): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const from = process.env.MAIL_FROM?.trim();
  if (!apiKey || !from) throw new Error("Mail is not configured");
  const message = verificationMessage(link);
  const response = await fetch(BREVO_URL, {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: process.env.MAIL_FROM_NAME?.trim() || "Kavach", email: from },
      to: [{ email: to }],
      subject: message.subject,
      textContent: message.text,
      htmlContent: message.html,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Brevo responded ${response.status}`);
}
