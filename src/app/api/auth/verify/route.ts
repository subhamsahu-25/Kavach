import { NextResponse } from "next/server";
import { authConfigured, completeVerification, startSession } from "@/lib/auth";

function failure(request: Request) {
  return NextResponse.redirect(new URL("/verify?status=failed", request.url), 303);
}

export async function POST(request: Request) {
  if (!authConfigured()) return failure(request);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return failure(request);
  }

  const value = form.get("token");
  const token = typeof value === "string" ? value : "";
  if (!/^[0-9a-f]{64}$/.test(token)) return failure(request);

  try {
    const user = await completeVerification(token);
    if (!user) return failure(request);
    const started = await startSession(user);
    if (!started) return failure(request);
    return NextResponse.redirect(new URL("/call", request.url), 303);
  } catch {
    return failure(request);
  }
}
