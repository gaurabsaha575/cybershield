"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, Bot, PhoneCall, Send, Trash2 } from "lucide-react";
import { API_BASE, apiFetch } from "@/lib/api";
import { useA11y } from "@/components/providers";
import { useMessages } from "@/lib/translations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Citation {
  title: string;
  url: string;
  kind: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  victimUrgent?: boolean;
  label?: string;
}

const SUGGESTED_QUESTIONS = [
  "Can police arrest me on a WhatsApp video call?",
  "I lost money and shared my OTP, what should I do?",
  "Why are WhatsApp .apk files dangerous?",
  "How do I spot a fake bank KYC SMS?",
];

export function ScamCoachChat({ compact = false }: { compact?: boolean }) {
  const { locale } = useA11y();
  const t = useMessages(locale);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;

    setError(null);
    const userMsg: ChatMessage = { id: `u_${Date.now()}`, role: "user", content: trimmed };
    const assistantId = `a_${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantId, role: "assistant", content: "" },
    ]);
    setInput("");
    setStreaming(true);

    try {
      const useNonStreamingFirst = process.env.NODE_ENV === "production";
      let receivedAnyContent = false;

      if (!useNonStreamingFirst) {
        try {
          const controller = new AbortController();
          const timer = window.setTimeout(() => controller.abort(), 12000);
          const res = await fetch(`${API_BASE}/api/coach/chat`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: trimmed, locale, stream: true }),
            signal: controller.signal,
          });
          window.clearTimeout(timer);

          const ct = res.headers.get("content-type") || "";
          if (res.ok && ct.includes("application/json")) {
            const json = (await res.json()) as {
              data: {
                replyText: string;
                citations?: Citation[];
                victimUrgent?: boolean;
                label?: string;
              };
            };
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      content: json.data.replyText,
                      citations: json.data.citations,
                      victimUrgent: json.data.victimUrgent,
                      label: json.data.label,
                    }
                  : m
              )
            );
            receivedAnyContent = Boolean(json.data.replyText);
          } else if (res.ok && res.body) {
            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let buffer = "";

            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });

              const events = buffer.split("\n\n");
              buffer = events.pop() || "";

              for (const ev of events) {
                const line = ev.trim();
                if (!line.startsWith("data: ")) continue;
                const payload = JSON.parse(line.slice(6)) as {
                  type: string;
                  text?: string;
                  citations?: Citation[];
                  victimUrgent?: boolean;
                  label?: string;
                };

                if (payload.type === "meta") {
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantId
                        ? {
                            ...m,
                            citations: payload.citations,
                            victimUrgent: payload.victimUrgent,
                            label: payload.label,
                          }
                        : m
                    )
                  );
                } else if (payload.type === "token" && payload.text) {
                  receivedAnyContent = true;
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantId ? { ...m, content: m.content + payload.text } : m
                    )
                  );
                }
              }
            }
          }
        } catch {
          // Fall through to robust non-streaming JSON + retry fallback below
        }
      }

      if (!receivedAnyContent) {
        const json = await apiFetch<{
          data: {
            replyText: string;
            citations?: Citation[];
            victimUrgent?: boolean;
            label?: string;
          };
        }>("/api/coach/chat?stream=0", {
          method: "POST",
          body: JSON.stringify({ message: trimmed, locale, stream: false }),
        });
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: json.data.replyText,
                  citations: json.data.citations,
                  victimUrgent: json.data.victimUrgent,
                  label: json.data.label,
                }
              : m
          )
        );
      }
    } catch {
      setError("Could not reach the Scam Coach. For urgent fraud, call 1930 or visit cybercrime.gov.in.");
      setMessages((prev) => prev.filter((m) => m.id !== assistantId));
    } finally {
      setStreaming(false);
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between border-b border-border pb-2.5 mb-3">
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-accent" />
          <div>
            <p className="text-sm font-semibold">{t.coach.title}</p>
            <p className="text-[11px] text-muted-foreground">
              {t.coach.subtitle}
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setMessages([])}
            aria-label="Clear chat"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div
        className={`flex-1 overflow-y-auto space-y-3 pr-1 ${
          compact ? "max-h-72 min-h-[14rem]" : "min-h-[22rem] max-h-[30rem]"
        }`}
      >
        {messages.length === 0 ? (
          <div className="space-y-3 py-2">
            <p className="text-xs text-muted-foreground">
              Ask a question about Phishing, Digital Arrest scams, Malicious APKs, or what to do if
              you were targeted:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendMessage(q)}
                  className="rounded-lg border border-border bg-secondary/50 px-2.5 py-1.5 text-left text-xs hover:bg-secondary transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl p-3 text-xs sm:text-sm space-y-2 ${
                m.role === "user"
                  ? "ml-8 bg-primary text-primary-foreground"
                  : "mr-4 border border-border bg-card"
              }`}
            >
              {m.role === "assistant" && m.victimUrgent && (
                <div className="rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-900 p-2 text-xs text-red-950 dark:text-red-100 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">Urgent: Call 1930 &amp; your bank right now!</span>
                  <a href="tel:1930">
                    <Button size="sm" variant="destructive" className="h-7 text-xs">
                      <PhoneCall className="h-3 w-3" /> Call 1930
                    </Button>
                  </a>
                </div>
              )}

              <p className="whitespace-pre-wrap leading-relaxed">
                {m.content || (streaming ? "Thinking..." : "")}
              </p>

              {m.citations && m.citations.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-border/60">
                  {m.citations.map((c) => (
                    <Link
                      key={c.url + c.title}
                      href={c.url}
                      className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-accent hover:underline"
                    >
                      <BookOpen className="h-3 w-3" /> {c.title}
                    </Link>
                  ))}
                </div>
              )}

              {m.role === "assistant" && m.label && (
                <Badge variant="outline" className="text-[10px]">
                  {m.label}
                </Badge>
              )}
            </div>
          ))
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-600 mt-2">
          {error}
        </p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="flex gap-2 pt-3 border-t border-border mt-3"
      >
        <Input
          placeholder="Ask the Scam Coach..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={streaming}
          aria-label="Ask the Scam Coach"
        />
        <Button type="submit" variant="accent" size="icon" disabled={streaming || !input.trim()} aria-label="Send message">
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
