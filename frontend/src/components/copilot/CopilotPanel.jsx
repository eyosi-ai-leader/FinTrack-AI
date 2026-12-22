import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { askCopilot } from "@/lib/aiApi";
import "./copilot.css";

const SUGGESTIONS = [
  "Forecast end of month",
  "How can I save more?",
  "Which budgets are at risk?",
];

const GREETING = {
  id: "greeting",
  role: "assistant",
  content: "Hi ✦ I read your income, expenses, budgets and goals. Ask me anything, or try a suggestion.",
};

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Turns **bold** into <strong> (models often answer with it)
function RichText({ text }) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.length > 4 && part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

// Types the answer out letter by letter, like the design
function Typed({ text, animate, onTick }) {
  const [count, setCount] = useState(animate ? 0 : text.length);

  useEffect(() => {
    if (!animate) return;
    if (reducedMotion()) {
      setCount(text.length);
      return;
    }
    let i = 0;
    const step = Math.max(2, Math.ceil(text.length / 100));
    const timer = setInterval(() => {
      i += step;
      setCount(Math.min(i, text.length));
      onTick?.();
      if (i >= text.length) clearInterval(timer);
    }, 16);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, animate]);

  return <RichText text={text.slice(0, count)} />;
}

export default function CopilotPanel() {
  const { token, user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([GREETING]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const sendRef = useRef(null);

  const scrollDown = () => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  };

  useEffect(scrollDown, [messages, loading, open]);

  // Esc closes the drawer
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Focus the input when the drawer opens
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 320);
  }, [open]);

  async function send(text) {
    const message = (text ?? input).trim();
    if (!message || loading) return;

    const history = messages
      .filter((m) => m.id !== "greeting" && !m.error)
      .map(({ role, content }) => ({ role, content }));

    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "user", content: message }]);
    setInput("");
    setLoading(true);

    const result = await askCopilot({ message, history, token });

    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        role: "assistant",
        content: result.ok ? result.reply : result.message,
        error: !result.ok,
        fresh: true,
      },
    ]);
    setLoading(false);
  }
  sendRef.current = send;

  // Lets other pages (like the dashboard chips) open the copilot with a question:
  // window.dispatchEvent(new CustomEvent("copilot:ask", { detail: { message: "..." } }))
  useEffect(() => {
    function onAsk(e) {
      setOpen(true);
      const message = e.detail?.message;
      if (message) setTimeout(() => sendRef.current?.(message), 0);
    }
    window.addEventListener("copilot:ask", onAsk);
    return () => window.removeEventListener("copilot:ask", onAsk);
  }, []);

  const firstName = user?.fullName?.split(" ")[0];

  return (
    <div className="cp-root">
      {!open && (
        <button type="button" className="cp-launch" onClick={() => setOpen(true)}>
          <span aria-hidden="true">✦</span>Copilot
        </button>
      )}

      <aside className={`cp-drawer ${open ? "open" : ""}`} role="dialog" aria-label="Finance Copilot" aria-hidden={!open}>
        <div className="cp-head">
          <div className="cp-head-main">
            <span className="cp-spark" aria-hidden="true">✦</span>
            <div>
              <h2>Finance Copilot</h2>
              <div className="cp-lbl">{firstName ? `Reads ${firstName}'s real data` : "Reads your real data"}</div>
            </div>
          </div>
          <div className="cp-head-actions">
            {messages.length > 1 && (
              <button type="button" className="cp-ib" onClick={() => setMessages([GREETING])} aria-label="New chat" title="New chat">
                ↺
              </button>
            )}
            <button type="button" className="cp-ib" onClick={() => setOpen(false)} aria-label="Close copilot">
              ✕
            </button>
          </div>
        </div>

        <div className="cp-msgs" ref={listRef}>
          {messages.map((m) => (
            <div key={m.id} className={`cp-m ${m.role === "user" ? "u" : "a"} ${m.error ? "err" : ""}`}>
              {m.role === "assistant" && !m.error ? (
                <Typed text={m.content} animate={Boolean(m.fresh)} onTick={scrollDown} />
              ) : (
                m.content
              )}
            </div>
          ))}
          {loading && (
            <div className="cp-m a cp-dots" aria-label="Thinking">
              <i /><i /><i />
            </div>
          )}
        </div>

        <div className="cp-foot">
          {messages.length === 1 && (
            <div className="cp-chips">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" className="cp-chip" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}
          <div className="cp-inp">
            <input
              ref={inputRef}
              placeholder="Ask about your money…"
              value={input}
              maxLength={1000}
              disabled={loading}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
            />
            <button type="button" onClick={() => send()} disabled={loading || !input.trim()} aria-label="Send">
              ↑
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}