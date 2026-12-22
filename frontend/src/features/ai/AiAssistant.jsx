import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { askAi } from "@/services/ai.service";
import "./ai.css";

const OPEN_EVENT = "fintrack:ask-ai";

// Call this from any page to open the Copilot, optionally with a question:
//   import { openCopilot } from "@/features/ai/AiAssistant";
//   <button onClick={() => openCopilot("Summarize my expenses")}>✦ Ask AI</button>
export function openCopilot(question = "") {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { question } }));
}

const SUGGESTIONS = [
  "Where am I overspending?",
  "How can I save more?",
  "Forecast the end of my month",
  "How are my goals doing?",
];

// Shows **bold** and "- " bullet lines without using dangerouslySetInnerHTML
function Formatted({ text }) {
  const bold = (line) =>
    line.split("**").map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part));

  const blocks = [];
  let bullets = [];
  const flush = () => {
    if (bullets.length) {
      blocks.push(
        <ul key={`ul-${blocks.length}`}>
          {bullets.map((b, i) => (
            <li key={i}>{bold(b)}</li>
          ))}
        </ul>
      );
      bullets = [];
    }
  };

  text.split("\n").forEach((raw) => {
    const line = raw.trim();
    if (/^[-•*]\s+/.test(line)) {
      bullets.push(line.replace(/^[-•*]\s+/, ""));
    } else {
      flush();
      if (line) blocks.push(<p key={`p-${blocks.length}`}>{bold(line)}</p>);
    }
  });
  flush();
  return <>{blocks}</>;
}

export default function AiAssistant() {
  const { user, token, logout } = useAuth();
  const firstName = user?.fullName?.trim().split(/\s+/)[0] || "";

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]); // { role: "user" | "assistant", content, error? }
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const listRef = useRef(null);
  const inputRef = useRef(null);
  const messagesRef = useRef(messages);
  const sendingRef = useRef(sending);
  messagesRef.current = messages;
  sendingRef.current = sending;

  const send = useCallback(
    async (text) => {
      const question = String(text || "").trim();
      if (!question || sendingRef.current || !token) return;

      // Earlier turns that count as context (the greeting and errors are not sent)
      const history = messagesRef.current
        .filter((m) => !m.error)
        .map((m) => ({ role: m.role, content: m.content }));

      setMessages((m) => [...m, { role: "user", content: question }]);
      setInput("");
      setSending(true);

      const result = await askAi(question, history, token);
      setSending(false);

      if (result.ok && result.data?.reply) {
        setMessages((m) => [...m, { role: "assistant", content: result.data.reply }]);
      } else if (result.status === 401) {
        logout();
      } else {
        setMessages((m) => [
          ...m,
          { role: "assistant", error: true, content: result.data?.message || "Something went wrong. Please try again." },
        ]);
      }
    },
    [token, logout]
  );

  // Other pages can open the Copilot with a question
  useEffect(() => {
    function onAsk(e) {
      setOpen(true);
      const q = e.detail?.question;
      if (q) send(q);
    }
    window.addEventListener(OPEN_EVENT, onAsk);
    return () => window.removeEventListener(OPEN_EVENT, onAsk);
  }, [send]);

  // Esc closes the panel
  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Focus the box when opened, keep the newest message in view
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, sending, open]);

  if (!user) return null;

  return (
    <>
      <button type="button" className="ai-fab" onClick={() => setOpen((o) => !o)}
        aria-label="Open Finance Copilot" aria-expanded={open}>
        <span>✦</span> Copilot
      </button>

      <aside className={`ai-drawer ${open ? "open" : ""}`} aria-hidden={!open} aria-label="Finance Copilot">
        <div className="ai-head">
          <div className="ai-head-main">
            <span className="ai-spark">✦</span>
            <div>
              <h2>Finance Copilot</h2>
              <div className="label-mono">reads your income, expenses, budgets &amp; goals</div>
            </div>
          </div>
          <button type="button" className="ai-close" onClick={() => setOpen(false)} aria-label="Close">✕</button>
        </div>

        <div className="ai-msgs" ref={listRef}>
          <div className="ai-m a">
            <p>
              Hi{firstName ? ` ${firstName}` : ""} ✦ I can see your income, expenses, budgets and goals.
              Ask me anything, or try a suggestion.
            </p>
          </div>
          {messages.map((m, i) => (
            <div key={i} className={`ai-m ${m.role === "user" ? "u" : "a"} ${m.error ? "err" : ""}`}>
              {m.role === "user" ? <p>{m.content}</p> : <Formatted text={m.content} />}
            </div>
          ))}
          {sending && (
            <div className="ai-m a" aria-live="polite">
              <span className="ai-dots"><i /><i /><i /></span>
            </div>
          )}
        </div>

        <div className="ai-foot">
          <div className="ai-chips">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" className="ai-chip" disabled={sending} onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>
          <form className="ai-input" onSubmit={(e) => { e.preventDefault(); send(input); }}>
            <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your money…" maxLength={1000} disabled={sending} />
            <button type="submit" disabled={sending || !input.trim()} aria-label="Send">↑</button>
          </form>
        </div>
      </aside>
    </>
  );
}