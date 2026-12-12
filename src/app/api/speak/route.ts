import { withGnaniSlot } from "@/lib/server/gnaniQueue";
import { clientKey, isRateLimited } from "@/lib/server/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GNANI_TTS_URL = "https://api.vachana.ai/api/v1/tts/inference";
const MAX_TEXT = 500;

function json(body: unknown, status: number) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const apiKey = process.env.GNANI_API_KEY?.trim();
  if (!apiKey) {
    return json({ error: "not_configured" }, 503);
  }

  if (isRateLimited(clientKey(request, "tts"), 30, 60_000)) {
    return json({ error: "rate_limited" }, 429);
  }

  let body: { text?: unknown; language?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_request" }, 400);
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text || text.length > MAX_TEXT) {
    return json({ error: "bad_text" }, 400);
  }

  const language = body.language === "hi" ? "hi" : "en";
  const voice = language === "hi" ? "Shivani" : "Sohini";

  let response: Response;
  try {
    response = await withGnaniSlot(() =>
      fetch(GNANI_TTS_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key-ID": apiKey,
        },
        body: JSON.stringify({
          text,
          voice,
          model: "timbre-v3.0",
          language: language === "hi" ? "hi-IN" : "en-IN",
          audio_config: {
            sample_rate: 24000,
            container: "mp3",
            bitrate: "64k",
          },
        }),
        signal: AbortSignal.timeout(20_000),
      }),
    );
  } catch {
    return json({ error: "unreachable" }, 502);
  }

  if (!response.ok) {
    const error = response.status === 401 || response.status === 403
      ? "auth"
      : response.status === 429
        ? "busy"
        : "upstream";
    return json({ error }, 502);
  }

  const audio = await response.arrayBuffer();
  if (audio.byteLength === 0) {
    return json({ error: "empty" }, 502);
  }

  return new Response(audio, {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "no-store",
      "Content-Length": String(audio.byteLength),
    },
  });
}
