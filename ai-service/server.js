import "dotenv/config";
import express from "express";
import cors from "cors";
import { buildSystemPrompt, loadUserContext } from "./context.js";

const PORT = Number(process.env.PORT) || 8090;
const BACKEND_URL = (process.env.BACKEND_URL || "http://localhost:8080").replace(/\/$/, "");
const XAI_BASE_URL = (process.env.XAI_BASE_URL || "https://api.x.ai/v1").replace(/\/$/, "");
const XAI_API_KEY = process.env.XAI_API_KEY;
const XAI_MODEL = process.env.XAI_MODEL || "grok-4.7";
const ORIGINS = (process.env.ALLOWED_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

if (!XAI_API_KEY) {
  console.error("Missing XAI_API_KEY. Copy .env.example to .env and add your key.");
  process.exit(1);
}

const app = express();
app.use(cors({ origin: ORIGINS }));
app.use(express.json({ limit: "20kb" }));

// ---- very small rate limit: 20 questions per minute per user token ----
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 20;
const hits = new Map();
function isLimited(key) {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > MAX_PER_WINDOW;
}
setInterval(() => {
  const now = Date.now();
  for (const [key, times] of hits) {
    if (!times.some((t) => now - t < WINDOW_MS)) hits.delete(key);
  }
}, WINDOW_MS).unref();

app.get("/health", (_req, res) => res.json({ ok: true }));

app.post("/api/ai/chat", async (req, res) => {
  const auth = req.headers.authorization || "";
  if (!auth.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Please log in again." });
  }

  const message = String(req.body?.message || "").trim().slice(0, 1000);
  if (!message) return res.status(400).json({ message: "Write a question first." });

  const history = (Array.isArray(req.body?.history) ? req.body.history : [])
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-8)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));

  if (isLimited(auth)) {
    return res.status(429).json({ message: "Too many questions. Please wait a minute." });
  }

  try {
    // Loads the real data with the user's own token (also checks that it is valid)
    const ctx = await loadUserContext(BACKEND_URL, auth);

    const aiRes = await fetch(`${XAI_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${XAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: XAI_MODEL,
        messages: [{ role: "system", content: buildSystemPrompt(ctx) }, ...history, { role: "user", content: message }],
      }),
      signal: AbortSignal.timeout(90_000),
    });

    if (!aiRes.ok) {
      const detail = await aiRes.text().catch(() => "");
      console.error(`Grok error ${aiRes.status}:`, detail.slice(0, 300));
      return res.status(502).json({ message: "The AI is not available right now. Try again in a moment." });
    }

    const data = await aiRes.json();
    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) return res.status(502).json({ message: "The AI sent an empty answer. Please try again." });

    res.json({ reply });
  } catch (err) {
    if (err?.status === 401) return res.status(401).json({ message: "Please log in again." });
    console.error("AI chat failed:", err?.message || err);
    res.status(502).json({ message: "Could not reach the AI right now. Please try again." });
  }
});

app.listen(PORT, () => console.log(`FinTrack AI service running on http://localhost:${PORT}`));