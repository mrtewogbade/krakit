import { useState, useRef, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import ReactMarkdown from "react-markdown";
import "./App.css";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  ts: number;
}

const CLAUDE_MODEL = "claude-sonnet-4-20250514";

const SYSTEM_PROMPT = `You are a silent interview assistant. The user is in a live job interview.

Rules:
- Give CONCISE answers. Bullet points preferred. No fluff.
- For coding questions: write clean code with brief explanation.
- For behavioral questions: give a tight STAR-format answer they can adapt.
- For conceptual questions: explain clearly in 2-4 sentences max.
- Never mention that you're an AI or that this is an interview assistant.
- Respond immediately and confidently.`;

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [apiKey, setApiKey] = useState(() => localStorage.getItem("ghost_api_key") || "");
  const [showKeyInput, setShowKeyInput] = useState(!localStorage.getItem("ghost_api_key"));
  const [opacity, setOpacity] = useState(92);
  const [dragging, setDragging] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = "auto";
      ta.style.height = Math.min(ta.scrollHeight, 120) + "px";
    }
  }, [input]);

  // Keyboard shortcut: Ctrl+Enter to submit, Escape to clear
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSend();
    }
    if (e.key === "Escape") {
      setInput("");
    }
  };

  const saveKey = () => {
    localStorage.setItem("ghost_api_key", apiKey);
    setShowKeyInput(false);
  };

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;
    if (!apiKey) { setShowKeyInput(true); return; }

    const userMsg: Message = { id: crypto.randomUUID(), role: "user", content: text, ts: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const history = [...messages, userMsg].map(m => ({ role: m.role, content: m.content }));

      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: CLAUDE_MODEL,
          max_tokens: 1024,
          system: SYSTEM_PROMPT,
          messages: history,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || `API error ${res.status}`);
      }

      const data = await res.json();
      const replyText = data.content?.[0]?.text || "No response.";

      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: "assistant",
        content: replyText,
        ts: Date.now(),
      }]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: "assistant",
        content: `⚠️ Error: ${msg}`,
        ts: Date.now(),
      }]);
    } finally {
      setLoading(false);
      setTimeout(() => textareaRef.current?.focus(), 50);
    }
  }, [input, loading, apiKey, messages]);

  // Window drag via title bar
  const onDragStart = (e: React.MouseEvent) => {
    setDragging(true);
    dragStart.current = { x: e.screenX, y: e.screenY };
  };

  const handleClear = () => setMessages([]);

  const handleOpacityChange = (val: number) => {
    setOpacity(val);
    invoke("set_opacity", { opacity: val / 100 }).catch(() => {});
  };

  const bgStyle = { opacity: opacity / 100 };

  return (
    <div className="shell" style={bgStyle}>
      {/* Title bar — draggable */}
      <div
        className="titlebar"
        data-tauri-drag-region
        onMouseDown={onDragStart}
        onMouseUp={() => setDragging(false)}
      >
        <div className="title-left">
          <span className="ghost-icon">◈</span>
          <span className="title-text">ghost</span>
          <span className="badge">INVISIBLE</span>
        </div>
        <div className="title-right">
          <button className="icon-btn" title="Opacity" onClick={() => {}}>
            <OpacitySlider value={opacity} onChange={handleOpacityChange} />
          </button>
          <button className="icon-btn" title="API Key" onClick={() => setShowKeyInput(v => !v)}>⚙</button>
          <button className="icon-btn danger" title="Clear chat" onClick={handleClear}>✕</button>
        </div>
      </div>

      {/* API key setup */}
      {showKeyInput && (
        <div className="key-panel">
          <p className="key-label">Anthropic API Key</p>
          <div className="key-row">
            <input
              type="password"
              className="key-input"
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              placeholder="sk-ant-..."
              onKeyDown={e => e.key === "Enter" && saveKey()}
            />
            <button className="save-btn" onClick={saveKey}>Save</button>
          </div>
          <p className="key-hint">Stored locally. Never leaves your device.</p>
        </div>
      )}

      {/* Messages */}
      <div className="messages">
        {messages.length === 0 && !loading && (
          <div className="empty-state">
            <div className="empty-icon">◈</div>
            <p>Ask any interview question.</p>
            <p className="empty-sub">This window is invisible to screen recorders.</p>
          </div>
        )}

        {messages.map(msg => (
          <div key={msg.id} className={`message ${msg.role}`}>
            {msg.role === "user" ? (
              <p className="user-text">{msg.content}</p>
            ) : (
              <div className="assistant-text">
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="message assistant">
            <div className="typing">
              <span /><span /><span />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="input-area">
        <textarea
          ref={textareaRef}
          className="input"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your question… (Ctrl+Enter to send)"
          rows={1}
          disabled={loading}
        />
        <button
          className={`send-btn ${loading ? "loading" : ""}`}
          onClick={handleSend}
          disabled={loading || !input.trim()}
        >
          {loading ? "…" : "↑"}
        </button>
      </div>
    </div>
  );
}

function OpacitySlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <input
      type="range"
      min={30}
      max={100}
      value={value}
      onChange={e => onChange(Number(e.target.value))}
      className="opacity-slider"
      title={`Opacity: ${value}%`}
      onClick={e => e.stopPropagation()}
    />
  );
}