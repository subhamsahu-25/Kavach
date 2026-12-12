const BREVO_URL = "https://api.brevo.com/v3/smtp/email";

export function mailConfigured(): boolean {
  return Boolean(process.env.BREVO_API_KEY?.trim() && process.env.MAIL_FROM?.trim());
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
