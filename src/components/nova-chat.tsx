"use client";

import { useEffect, useRef, useState } from "react";
import { Minus, RotateCcw, Send, Sparkles, X } from "lucide-react";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

const STORAGE_KEY = "code-crafters-nova-history";
const WELCOME =
  "Hello! Welcome to CODE.CRAFTERS. I'm NOVA. What would you like to create today?";

const prompts = [
  "I want to build a website",
  "I need a mobile application",
  "I want an AI solution",
  "What services do you offer?",
  "I want to discuss a project",
];

function createWelcomeMessage(): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role: "assistant",
    content: WELCOME,
    createdAt: new Date().toISOString(),
  };
}

export default function NovaChat() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [conversationId, setConversationId] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as { messages?: ChatMessage[]; conversationId?: string };
          if (Array.isArray(parsed.messages) && parsed.messages.length) {
            setMessages(parsed.messages);
            setConversationId(parsed.conversationId || "");
            return;
          }
        }
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
      setMessages([createWelcomeMessage()]);
    });
  }, []);

  useEffect(() => {
    if (messages.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ messages, conversationId }));
    }
  }, [messages, conversationId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading, open]);

  function resetConversation() {
    setMessages([createWelcomeMessage()]);
    setConversationId("");
    setError("");
    setLoading(false);
  }

  async function sendMessage(text = input) {
    const content = text.trim();
    if (!content || loading) return;

    setError("");
    setInput("");
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      createdAt: new Date().toISOString(),
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setLoading(true);

    const assistantMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString(),
    };
    setMessages((current) => [...current, assistantMessage]);

    try {
      const response = await fetch("/api/nova/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: conversationId || undefined,
          messages: nextMessages
            .filter((message) => message.content)
            .slice(-20)
            .map(({ role, content: messageContent }) => ({ role, content: messageContent })),
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(typeof data?.error === "string" ? data.error : "NOVA is temporarily unavailable.");
      }
      if (!response.body) throw new Error("Streaming is unavailable in this browser.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const eventBlock of events) {
          const eventType = eventBlock.match(/^event:\s*(.+)$/m)?.[1];
          const dataLine = eventBlock.match(/^data:\s*(.+)$/m)?.[1];
          if (!eventType || !dataLine) continue;

          const data = JSON.parse(dataLine);
          if (eventType === "conversation" && typeof data.conversationId === "string") {
            setConversationId(data.conversationId);
          } else if (eventType === "delta") {
            setMessages((current) =>
              current.map((message) =>
                message.id === assistantMessage.id
                  ? { ...message, content: message.content + data.text }
                  : message,
              ),
            );
          } else if (eventType === "error") {
            throw new Error(data.message);
          }
        }
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "NOVA is temporarily unavailable.");
      setMessages((current) =>
        current.map((message) =>
          message.id === assistantMessage.id
            ? { ...message, content: "I’m unable to continue right now. Please try again shortly." }
            : message,
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          className="nova-launcher"
          aria-label="Open NOVA AI assistant"
          onClick={() => {
            setOpen(true);
            setMinimized(false);
          }}
        >
          <span className="nova-launcher-glow" />
          <span className="nova-launcher-icon" aria-hidden="true">
            <svg viewBox="0 0 40 40" focusable="false">
              <path className="nova-orbit" d="M20 4.5 33 12v16L20 35.5 7 28V12Z" />
              <path className="nova-core" d="m20 10 8.2 4.75v10.5L20 30l-8.2-4.75v-10.5Z" />
              <path d="M20 14v12M14.2 17l11.6 6M25.8 17l-11.6 6" />
              <circle cx="20" cy="20" r="2.2" />
              <circle cx="14.2" cy="17" r="1" />
              <circle cx="25.8" cy="17" r="1" />
              <circle cx="20" cy="14" r="1" />
            </svg>
          </span>
          <span>NOVA</span>
        </button>
      )}

      {open && (
        <section
          className={`nova-panel ${minimized ? "is-minimized" : ""}`}
          role="dialog"
          aria-label="NOVA AI assistant"
          aria-modal="false"
        >
          <header className="nova-header">
            <div className="nova-brand">
              <span className="nova-brand-mark"><Sparkles size={16} /></span>
              <div>
                <strong>NOVA</strong>
                <span>CODE.CRAFTERS AI</span>
              </div>
            </div>
            <div className="nova-actions">
              <button type="button" aria-label="Reset conversation" title="New conversation" onClick={resetConversation}>
                <RotateCcw size={15} />
              </button>
              <button type="button" aria-label={minimized ? "Maximize NOVA" : "Minimize NOVA"} onClick={() => setMinimized((value) => !value)}>
                <Minus size={15} />
              </button>
              <button type="button" aria-label="Close NOVA" onClick={() => setOpen(false)}>
                <X size={16} />
              </button>
            </div>
          </header>

          {!minimized && (
            <>
              <div className="nova-messages" ref={scrollRef} aria-live="polite">
                {messages.map((message) => (
                  <div key={message.id} className={`nova-message nova-message-${message.role}`}>
                    <div className="nova-message-bubble">{message.content}</div>
                    <time dateTime={message.createdAt}>
                      {new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </time>
                  </div>
                ))}
                {loading && (
                  <div className="nova-message nova-message-assistant">
                    <div className="nova-typing" aria-label="NOVA is typing">
                      <i /><i /><i />
                    </div>
                  </div>
                )}
                {messages.length <= 1 && (
                  <div className="nova-prompts">
                    {prompts.map((prompt) => (
                      <button type="button" key={prompt} onClick={() => sendMessage(prompt)} disabled={loading}>
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {error && <div className="nova-error" role="alert">{error}</div>}

              <form
                className="nova-composer"
                onSubmit={(event) => {
                  event.preventDefault();
                  void sendMessage();
                }}
              >
                <input
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  maxLength={4000}
                  placeholder="Ask NOVA anything..."
                  aria-label="Message NOVA"
                  disabled={loading}
                />
                <button type="submit" aria-label="Send message" disabled={loading || !input.trim()}>
                  <Send size={17} />
                </button>
              </form>
            </>
          )}
        </section>
      )}
    </>
  );
}
