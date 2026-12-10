const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

// Sends a POST request with JSON and always returns { ok, status, data }
export async function apiPost(path, body) {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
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
      data: { message: "Cannot reach the server. Is the backend running?" },
    };
  }
}