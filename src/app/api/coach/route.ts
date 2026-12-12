import { clampCoachLine } from "@/lib/coachLine";
import { clientKey, isRateLimited } from "@/lib/server/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";
const MAX_TRANSCRIPT = 6000;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    line: { type: "STRING" },
  },
  required: ["line"],
};

const PROMPT = [
  "You coach a person who is on a suspected scam call in India, right now.",
  "Read the transcript and write ONE safety instruction they can say or do next.",
  "Reply in the language of the transcript.",
  "One sentence, at most 90 characters, imperative and calm.",
  "Mention the caller's actual demand only if it appears in the transcript.",
  "No quotes, no emojis, no legal advice, nothing invented.",
  "Return JSON only.",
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

  if (isRateLimited(clientKey(request, "coach"), 20, 60_000)) {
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
          temperature: 0.3,
          responseMimeType: "application/json",
          responseSchema: SCHEMA,
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return json({ error: "unreachable" }, 502);
  }

  if (!upstream.ok) {
    return json({ error: upstream.status === 429 ? "busy" : "upstream" }, 502);
  }

  let parsed: { line?: unknown };
  try {
    const data = (await upstream.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    parsed = JSON.parse(text);
  } catch {
    return json({ error: "bad_reply" }, 502);
  }

  const line = typeof parsed.line === "string" ? clampCoachLine(parsed.line) : "";
  if (!line) {
    return json({ error: "incomplete" }, 502);
  }

  return json({ line }, 200);
}
