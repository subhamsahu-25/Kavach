import { ObjectId } from "mongodb";
import { isEmail, normalizeEmail } from "@/lib/account";
import { authConfigured, newOpaqueToken, sha256 } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { mailConfigured, sendVerificationEmail } from "@/lib/mail";
import { publicOrigin } from "@/lib/site";

const NOT_CONFIGURED =
  "Accounts are not set up yet. Add MONGODB_URI, ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET to the server environment and restart.";

const MAIL_NOT_CONFIGURED =
  "Email sending is not set up yet. Add BREVO_API_KEY and MAIL_FROM to the server environment and restart.";

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

interface UserDoc {
  _id?: ObjectId;
  email: string;
  emailVerified?: boolean;
  verifyTokenHash?: string;
  verifyTokenExpires?: Date;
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
    return Response.json({ error: "Send a JSON body with an email." }, { status: 400 });
  }

  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const email = typeof record.email === "string" ? normalizeEmail(record.email) : "";
  if (!isEmail(email)) {
    return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  try {
    const db = await getDb();
    const user = await db.collection<UserDoc>("users").findOne(
      { email },
      {
        projection: {
          emailVerified: 1,
          verifySentAt: 1,
          verifyTokenHash: 1,
          verifyTokenExpires: 1,
        },
      },
    );

    if (!user || user.emailVerified) {
      return Response.json({ ok: true });
    }

    if (user.verifySentAt && Date.now() - user.verifySentAt.getTime() < RESEND_COOLDOWN_MS) {
      return Response.json(
        { error: "Wait a minute before asking for another verification email." },
        { status: 429 },
      );
    }

    const previousHash = user.verifyTokenHash;
    const previousExpires = user.verifyTokenExpires;

    const token = newOpaqueToken();
    await db.collection<UserDoc>("users").updateOne(
      { _id: user._id },
      {
        $set: {
          verifyTokenHash: sha256(token),
          verifyTokenExpires: new Date(Date.now() + VERIFY_TTL_MS),
        },
      },
    );

    try {
      await sendVerificationEmail(email, `${publicOrigin(request)}/verify?token=${token}`);
    } catch {
      try {
        await db.collection<UserDoc>("users").updateOne(
          { _id: user._id },
          previousHash && previousExpires
            ? { $set: { verifyTokenHash: previousHash, verifyTokenExpires: previousExpires } }
            : { $unset: { verifyTokenHash: "", verifyTokenExpires: "" } },
        );
      } catch {}
      return Response.json(
        { error: "Could not send the email right now. Try again in a moment." },
        { status: 502 },
      );
    }

    await db
      .collection<UserDoc>("users")
      .updateOne({ _id: user._id }, { $set: { verifySentAt: new Date() } });
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "Could not resend the email. Check the database connection and try again." },
      { status: 500 },
    );
  }
}
