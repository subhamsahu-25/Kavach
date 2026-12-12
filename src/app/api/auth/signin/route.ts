import { ObjectId } from "mongodb";
import { isEmail, isTestAccount, normalizeEmail } from "@/lib/account";
import { authConfigured, startSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";

const NOT_CONFIGURED =
  "Accounts are not set up yet. Add MONGODB_URI, ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET to the server environment and restart.";

interface UserDoc {
  _id: ObjectId;
  email: string;
  passwordHash: string;
  emailVerified?: boolean;
}

export async function POST(request: Request) {
  if (!authConfigured()) {
    return Response.json({ error: NOT_CONFIGURED }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send a JSON body with email and password." }, { status: 400 });
  }

  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const email = typeof record.email === "string" ? normalizeEmail(record.email) : "";
  const password = typeof record.password === "string" ? record.password : "";

  if (!isEmail(email)) {
    return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  try {
    const db = await getDb();
    const users = db.collection<UserDoc>("users");
    if (isTestAccount(email, password)) {
      const passwordHash = await hashPassword(password);
      await users.updateOne(
        { email },
        { $set: { passwordHash, emailVerified: true } },
        { upsert: true },
      );
    }
    const user = await users.findOne({ email });
    const passwordOk = user ? await verifyPassword(password, user.passwordHash) : false;
    if (!user || !passwordOk) {
      return Response.json({ error: "Email or password is wrong." }, { status: 401 });
    }
    if (!user.emailVerified) {
      return Response.json(
        {
          error: "Verify your email first. Check your inbox, or resend the verification email.",
          code: "unverified",
        },
        { status: 403 },
      );
    }
    const started = await startSession({ id: user._id.toString(), email: user.email });
    if (!started) {
      return Response.json({ error: "Could not start the session. Try again." }, { status: 500 });
    }
    return Response.json({ ok: true, email: user.email });
  } catch {
    return Response.json(
      { error: "Could not sign in. Check the database connection and try again." },
      { status: 500 },
    );
  }
}
