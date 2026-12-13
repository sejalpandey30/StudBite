"use client";

import { useState } from "react";
import { Bot, Send, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  aiPowered?: boolean;
}

const PROMPT_CHIPS = [
  "What fits a ₹150 veg dinner budget near Hostel Zone A?",
  "Should I cook with my hostel pantry tonight or order?",
  "How am I doing on my monthly food budget?",
  "Which live bubbles can I join right now?",
];

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Hi! I am the StudBite Campus Intelligence Assistant. Ask me about ₹150 MealMatch options, nearby hostel bubbles, your shared pantry stock, or your MoneyMap budget.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function sendPrompt(text: string) {
    if (!text.trim() || loading) return;
    setMessages((prev) => [...prev, { role: "user", text }]);
    setInput("");
    setLoading(true);

    const res = await fetch("/api/ai/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text }),
    });
    const data = await res.json();
    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        text: data.reply ?? "Sorry, could not fetch a response.",
        aiPowered: Boolean(data.aiPowered),
      },
    ]);
    setLoading(false);
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-saffron-600">
            CampusBite Intelligence Engine
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            StudBite AI Assistant
          </h1>
          <p className="text-sm text-muted">
            Grounded in your live budget, pantry inventory, and active campus
            demand bubbles.
          </p>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {PROMPT_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => sendPrompt(chip)}
              className="shrink-0 rounded-full border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 shadow-card transition hover:border-saffron-400 hover:text-saffron-700"
            >
              {chip}
            </button>
          ))}
        </div>

        <div className="flex h-[calc(100vh-300px)] min-h-[420px] flex-col rounded-3xl border border-stone-200 bg-white shadow-card">
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[78%] ${
                    m.role === "user"
                      ? "bg-saffron-500 text-white shadow-sm"
                      : "border border-stone-200 bg-canvas text-ink"
                  }`}
                >
                  {m.role === "assistant" && (
                    <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-saffron-700">
                      {m.aiPowered ? (
                        <Sparkles className="h-3.5 w-3.5" />
                      ) : (
                        <Bot className="h-3.5 w-3.5" />
                      )}
                      {m.aiPowered
                        ? "Gemini 4 Hydrogen"
                        : "Context-Grounded Engine"}
                    </div>
                  )}
                  <p>{m.text}</p>
                </div>
              </div>
            ))}
            {loading && (
              <p className="text-xs font-medium text-muted">
                Checking your budget, bubbles, and pantry...
              </p>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="flex gap-2 border-t border-stone-200 p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about meals under ₹150, bubbles, or pantry..."
              className="min-h-[44px] flex-1 rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={loading}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-800"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
