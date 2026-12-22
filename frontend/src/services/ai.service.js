const AI_URL = import.meta.env.VITE_AI_URL || "http://localhost:8090";

// Asks the AI service (not the main backend). Always returns { ok, status, data }.
// history = earlier messages [{ role: "user" | "assistant", content }]
export async function askAi(message, history, token) {
  try {
    const res = await fetch(`${AI_URL}/api/ai/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ message, history }),
    });

    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }

    return { ok: res.ok, status: res.status, data };
  } catch {
    return {
      ok: false,
      status: 0,
      data: { message: "Cannot reach the AI service. Is it running?" },
    };
  }
}