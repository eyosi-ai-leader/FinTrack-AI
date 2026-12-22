const AI_URL = import.meta.env.VITE_AI_URL || "http://localhost:8090";

// Sends one question to the AI service. Always returns { ok, reply } or { ok:false, message }.
export async function askCopilot({ message, history, token }) {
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

    if (res.ok && data?.reply) return { ok: true, reply: data.reply };
    return {
      ok: false,
      message: data?.message || `The AI service returned an error (${res.status}).`,
    };
  } catch {
    // The browser could not connect at all (service stopped, wrong port, or CORS)
    return {
      ok: false,
      message: `Cannot reach the AI service at ${AI_URL}. Is it running?`,
    };
  }
}