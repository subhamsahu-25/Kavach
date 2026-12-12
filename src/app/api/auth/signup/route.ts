import { MongoServerError } from "mongodb";
import { isEmail, normalizeEmail, passwordProblem } from "@/lib/account";
import { authConfigured, newOpaqueToken, sha256 } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { mailConfigured, sendVerificationEmail } from "@/lib/mail";
import { hashPassword } from "@/lib/password";
import { publicOrigin } from "@/lib/site";

const NOT_CONFIGURED =
  "Accounts are not set up yet. Add MONGODB_URI, ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET to the server environment and restart.";

const MAIL_NOT_CONFIGURED =
  "Email sending is not set up yet. Add BREVO_API_KEY and MAIL_FROM to the server environment and restart.";

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;

interface UserDoc {
  email: string;
  passwordHash: string;
  emailVerified: boolean;
  verifyTokenHash: string;
  verifyTokenExpires: Date;
  createdAt: Date;
  verifySentAt?: Date;
}

export async function POST(request: Request) {
  if (!authConfigured()) {
    return Response.json({ error: NOT_CONFIGURED }, { status: 503 });
  }
  if (!mailConfigured()) {
    return Response.json({ error: MAIL_NOT_CONFIGURED }, { status: 503 });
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
  const problem = passwordProblem(password);
  if (problem) {
    return Response.json({ error: problem }, { status: 400 });
  }

  const token = newOpaqueToken();
  const link = `${publicOrigin(request)}/verify?token=${token}`;

  try {
    const db = await getDb();
    const passwordHash = await hashPassword(password);
    const user: UserDoc = {
      email,
      passwordHash,
      emailVerified: false,
      verifyTokenHash: sha256(token),
      verifyTokenExpires: new Date(Date.now() + VERIFY_TTL_MS),
      createdAt: new Date(),
    };
    await db.collection<UserDoc>("users").insertOne(user);

    try {
      await sendVerificationEmail(email, link);
    } catch {
      return Response.json(
        {
          error:
            "Account created, but the verification email could not be sent. Sign in and use resend to try again.",
        },
        { status: 502 },
      );
    }

    await db
      .collection<UserDoc>("users")
      .updateOne({ email }, { $set: { verifySentAt: new Date() } });
    return Response.json({ ok: true, email }, { status: 201 });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      return Response.json(
        { error: "An account with this email already exists. Sign in instead." },
        { status: 409 },
      );
    }
    return Response.json(
      { error: "Could not create the account. Check the database connection and try again." },
      { status: 500 },
    );
  }
}
