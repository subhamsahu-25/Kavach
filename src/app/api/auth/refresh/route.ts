import { authConfigured, clearSessionCookies, rotateSession } from "@/lib/auth";

export async function POST() {
  if (!authConfigured()) {
    return Response.json({ error: "Accounts are not set up yet." }, { status: 503 });
  }
  try {
    const rotated = await rotateSession();
    if (!rotated) {
      await clearSessionCookies();
      return Response.json({ error: "Session expired. Sign in again." }, { status: 401 });
    }
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Could not refresh the session right now." }, { status: 503 });
  }
}
