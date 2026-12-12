import { createServer } from "node:http";
import nextEnv from "@next/env";
import next from "next";
import { WebSocket, WebSocketServer } from "ws";

nextEnv.loadEnvConfig(process.cwd());

const dev = process.env.NODE_ENV === "development";
const port = parseInt(process.env.PORT || "3000", 10);
const hostname = process.env.HOST || "0.0.0.0";

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

const GNANI_URL = "wss://api.vachana.ai/stt/v3/stream";
const FRAME_BYTES = 1024;
const SESSION_LIMIT_MS = 15 * 60_000;
const RATES = new Set(["8000", "16000", "44100", "48000"]);
const MAX_LIVE = 8;

const connects = new Map();
const live = new Set();

function allowHandshake(ip) {
  const now = Date.now();
  const entry = connects.get(ip);
  if (!entry || entry.resetAt < now) {
    connects.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 10) return false;
  entry.count += 1;
  return true;
}

const wss = new WebSocketServer({ noServer: true });

wss.on("connection", (ws, request, url) => {
  const apiKey = process.env.GNANI_API_KEY?.trim();
  if (!apiKey) {
    ws.close(1011, "not_configured");
    return;
  }
  if (live.size >= MAX_LIVE) {
    ws.close(1013, "busy");
    return;
  }
  live.add(ws);

  const language = url.searchParams.get("language") === "hi" ? "hi" : "en";
  const rateParam = url.searchParams.get("rate") || "16000";
  const rate = RATES.has(rateParam) ? rateParam : "16000";

  const upstream = new WebSocket(GNANI_URL, {
    headers: {
      "x-api-key-id": apiKey,
      model: "prisma-v3.0",
      language_code: language === "hi" ? "hi-IN" : "en-IN",
      format: "codemix",
      "x-sample-rate": rate,
    },
  });

  let pending = Buffer.alloc(0);
  let closed = false;

  const shutdown = (code, reason) => {
    if (closed) return;
    closed = true;
    clearTimeout(limitTimer);
    live.delete(ws);
    try {
      ws.close(code, reason);
    } catch {}
    try {
      upstream.close();
    } catch {}
  };

  const limitTimer = setTimeout(() => shutdown(1000, "session_limit"), SESSION_LIMIT_MS);

  upstream.on("open", () => {
    try {
      ws.send(JSON.stringify({ type: "connected" }));
    } catch {}
  });

  upstream.on("message", (data) => {
    if (closed) return;
    let message;
    try {
      message = JSON.parse(data.toString());
    } catch {
      return;
    }
    let out = null;
    if (typeof message.transcript === "string") {
      out = {
        type: "transcript",
        text: message.transcript,
        is_final: message.is_final !== false,
      };
    } else if (message.type === "transcript") {
      out = {
        type: "transcript",
        text: String(message.text ?? ""),
        is_final: message.is_final !== false,
      };
    } else if (message.type === "error") {
      out = { type: "error", message: String(message.message ?? "upstream_error") };
    } else if (message.type === "speech_start") {
      out = { type: "speech_start" };
    }
    if (out) {
      try {
        ws.send(JSON.stringify(out));
      } catch {}
    }
  });

  upstream.on("close", () => shutdown(1011, "upstream_closed"));
  upstream.on("error", () => shutdown(1011, "upstream_error"));

  ws.on("message", (data, isBinary) => {
    if (closed || upstream.readyState !== WebSocket.OPEN) return;
    if (isBinary) {
      pending = Buffer.concat([pending, Buffer.from(data)]);
      while (pending.length >= FRAME_BYTES) {
        upstream.send(pending.subarray(0, FRAME_BYTES));
        pending = pending.subarray(FRAME_BYTES);
      }
      return;
    }
    const text = data.toString();
    try {
      const control = JSON.parse(text);
      if (control.type === "commit") {
        if (pending.length > 0) {
          upstream.send(Buffer.concat([pending, Buffer.alloc(FRAME_BYTES - pending.length)]));
          pending = Buffer.alloc(0);
        }
        upstream.send(JSON.stringify({ type: "commit" }));
      }
    } catch {}
  });

  ws.on("close", () => shutdown(1000, "client_closed"));
  ws.on("error", () => shutdown(1011, "client_error"));
});

app.prepare().then(() => {
  const server = createServer((request, response) => handle(request, response));

  const nextUpgrade = typeof app.getUpgradeHandler === "function" ? app.getUpgradeHandler() : null;

  server.on("upgrade", (request, socket, head) => {
    let url;
    try {
      url = new URL(request.url || "/", "http://localhost");
    } catch {
      socket.destroy();
      return;
    }
    if (url.pathname !== "/ws/stt") {
      if (nextUpgrade) nextUpgrade(request, socket, head);
      else socket.destroy();
      return;
    }
    const ip = request.socket.remoteAddress || "unknown";
    if (!allowHandshake(ip)) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit("connection", ws, request, url);
    });
  });

  server.listen(port, hostname, () => {
    console.log(`Kavach listening on ${hostname}:${port} (${dev ? "development" : "production"})`);
  });
});
