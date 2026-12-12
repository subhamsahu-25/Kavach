import { clientKey, isRateLimited } from "@/lib/server/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";
const MAX_TRANSCRIPT = 6000;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    verdict: { type: "STRING", enum: ["safe", "suspicious", "high"] },
    summary: { type: "STRING" },
    tactics: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          evidence: { type: "STRING" },
        },
        required: ["name", "evidence"],
      },
    },
    advice: { type: "STRING" },
  },
  required: ["verdict", "summary", "tactics", "advice"],
};

const PROMPT = [
  "You review a phone-call transcript from India for scam risk.",
  "Use the whole conversation, not single words: look for impersonation, urgency, secrecy, isolation, payment or OTP demands, remote access, threats, bait.",
  "Return JSON only.",
  "verdict: safe, suspicious or high.",
  "summary: one sentence under 20 words describing this call, for a worried person to read fast.",
  "tactics: only tactics actually present, each with evidence copied word for word from the transcript.",
  "advice: one sentence under 20 words telling the person what to do now.",
  "Write summary and advice in the transcript's main language; use Devanagari for Hindi.",
  "Do not invent quotes. Never mention anything that is not in the transcript.",
  "Do not give legal advice.",
].join(" ");

function json(body: unknown, status: number) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? process.env.GOOGLE_API_KEY?.trim();
  if (!apiKey) {
    return json({ error: "not_configured" }, 503);
  }

  if (isRateLimited(clientKey(request, "review"), 10, 60_000)) {
    return json({ error: "rate_limited" }, 429);
  }

  let body: { transcript?: unknown; language?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_request" }, 400);
  }

  const transcript = typeof body.transcript === "string" ? body.transcript.trim() : "";
  if (!transcript || transcript.length > MAX_TRANSCRIPT) {
    return json({ error: "bad_transcript" }, 400);
  }

  const language = body.language === "hi" ? "Hindi/Hinglish" : "English/Hinglish";

  let upstream: Response;
  try {
    upstream = await fetch(GEMINI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: `${PROMPT}\nLanguage: ${language}.\nTranscript:\n${transcript}` }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: SCHEMA,
        },
      }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    return json({ error: "unreachable" }, 502);
  }

  if (!upstream.ok) {
    return json({ error: upstream.status === 429 ? "busy" : "upstream" }, 502);
  }

  let parsed: {
    verdict?: unknown;
    summary?: unknown;
    tactics?: unknown;
    advice?: unknown;
  };
  try {
    const data = (await upstream.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    parsed = JSON.parse(text);
  } catch {
    return json({ error: "bad_reply" }, 502);
  }

  const verdict =
    parsed.verdict === "high" || parsed.verdict === "suspicious" || parsed.verdict === "safe"
      ? parsed.verdict
      : null;
  const summary = typeof parsed.summary === "string" ? parsed.summary.trim().slice(0, 200) : "";
  const advice = typeof parsed.advice === "string" ? parsed.advice.trim().slice(0, 200) : "";
  const tactics = Array.isArray(parsed.tactics)
    ? parsed.tactics
        .filter((item): item is { name: string; evidence: string } =>
          Boolean(item) &&
          typeof (item as { name?: unknown }).name === "string" &&
          typeof (item as { evidence?: unknown }).evidence === "string",
        )
        .slice(0, 5)
        .map((item) => ({
          name: item.name.slice(0, 40),
          evidence: item.evidence.slice(0, 120),
        }))
    : [];

  if (!verdict || !summary) {
    return json({ error: "incomplete" }, 502);
  }

  return json({ verdict, summary, tactics, advice }, 200);
}
