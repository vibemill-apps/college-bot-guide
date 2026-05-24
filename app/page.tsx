"use client";

import { useState, useRef, useEffect, FormEvent } from "react";
import { Message, SYSTEM_PROMPT, starterMessages, suggestedPrompts } from "@/lib/data";

export default function Home() {
  const [messages, setMessages] = useState<Message[]>(starterMessages);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [puterReady, setPuterReady] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load Puter.js
  useEffect(() => {
    if (typeof document !== "undefined") {
      const script = document.createElement("script");
      script.src = "https://js.puter.com/v2/";
      script.async = true;
      script.onload = () => setPuterReady(true);
      document.body.appendChild(script);
    }
  }, []);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: Message = { role: "user", content: text.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    // Build conversation history for context
    const history: Message[] = [...messages, userMsg];

    try {
      let replyText = "";
      if (puterReady && (window as any).puter?.ai?.chat) {
        const puter = (window as any).puter;
        // Use system prompt injected as first message
        const reply = await puter.ai.chat(
          `${SYSTEM_PROMPT}\n\nUser: ${text}`
        );
        replyText = reply?.message?.content || reply?.toString() || "";
      } else {
        // Fallback to LLM7
        const res = await fetch("https://api.llm7.io/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "gpt-3.5-turbo",
            messages: [
              { role: "system", content: SYSTEM_PROMPT },
              ...history.map((m) => ({ role: m.role, content: m.content })),
            ],
          }),
        });
        const data = await res.json();
        replyText = data.choices?.[0]?.message?.content || "";
      }

      if (!replyText) throw new Error("Empty response");
      const botMsg: Message = { role: "assistant", content: replyText };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      // Flaky – generic error
      const errorMsg: Message = {
        role: "assistant",
        content: "Sorry, something went wrong. Try again.",
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const clearChat = () => {
    setMessages(starterMessages);
    setInput("");
  };

  return (
    <div className="flex flex-col h-screen bg-gradient-to-b from-indigo-50 to-white">
      {/* Header */}
      <header className="flex items-center gap-3 px-5 py-4 bg-white border-b border-indigo-100 shadow-sm">
        <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow">
          🧭
        </div>
        <div className="flex-1">
          <h1 className="text-lg font-bold text-gray-800">Navi — College Navigator</h1>
          <p className="text-sm text-gray-500">Your first-gen friendly guide through college bureaucracy</p>
        </div>
        <button
          onClick={clearChat}
          className="text-xs px-3 py-1.5 rounded-full border border-gray-300 text-gray-500 hover:bg-gray-100 transition"
          title="Clear conversation"
        >
          Clear
        </button>
      </header>

      {/* Chat messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 max-w-2xl mx-auto w-full">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex items-start gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {msg.role === "assistant" && (
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-sm flex-shrink-0">
                🧭
              </div>
            )}
            <div
              className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                msg.role === "user"
                  ? "bg-indigo-600 text-white rounded-br-md"
                  : "bg-white border border-gray-200 text-gray-800 rounded-bl-md"
              }`}
            >
              {msg.content}
            </div>
            {msg.role === "user" && (
              <div className="w-8 h-8 rounded-full bg-indigo-200 flex items-center justify-center text-sm flex-shrink-0">
                👤
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex items-start gap-2">
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-sm">
              🧭
            </div>
            <div className="max-w-[80%] px-4 py-2.5 rounded-2xl bg-white border border-gray-200 text-gray-600 text-sm">
              <span className="inline-flex gap-1">
                <span className="animate-bounce">●</span>
                <span className="animate-bounce delay-100">●</span>
                <span className="animate-bounce delay-200">●</span>
              </span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested prompts */}
      <div className="hidden md:flex gap-2 px-4 py-2 overflow-x-auto max-w-2xl mx-auto w-full">
        {suggestedPrompts.map((prompt, i) => (
          <button
            key={i}
            onClick={() => sendMessage(prompt)}
            disabled={loading}
            className="text-xs whitespace-nowrap px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input bar */}
      <div className="border-t border-gray-200 bg-white px-4 py-3">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 max-w-2xl mx-auto"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about financial aid, housing, classes..."
            className="flex-1 px-4 py-2.5 rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent text-sm"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-5 py-2.5 rounded-full bg-indigo-600 text-white font-medium text-sm hover:bg-indigo-700 transition disabled:opacity-40 disabled:cursor-not-allowed shadow"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
