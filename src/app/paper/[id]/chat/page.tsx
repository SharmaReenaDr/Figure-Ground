"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";

type Message = { role: "user" | "assistant"; content: string };

export default function PaperChatPage({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const [id, setId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paperTitle, setPaperTitle] = useState<string | null>(null);
  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const p = params as Promise<{ id: string }> | { id: string };
    if (p && typeof (p as Promise<unknown>).then === "function") {
      (p as Promise<{ id: string }>).then((res) => setId(res.id));
    } else if (p && typeof p === "object" && "id" in p) {
      setId((p as { id: string }).id);
    }
  }, [params]);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/papers/${id}/paper-json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setPaperTitle(data?.metadata?.title ?? null))
      .catch(() => setPaperTitle(null));
  }, [id]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || !id || sending) return;
    setError(null);
    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setInput("");
    setSending(true);
    try {
      const res = await fetch(`/api/papers/${id}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.reply === "string") {
        setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
      } else {
        setError(data.error ?? "Failed to get a reply.");
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.error ?? "Sorry, I couldn’t generate a reply." },
        ]);
      }
    } catch {
      setError("Network error. Try again.");
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Network error. Please try again." },
      ]);
    } finally {
      setSending(false);
    }
  };

  if (!id) {
    return (
      <AppShell>
        <div className="max-w-2xl mx-auto px-6 py-10">
          <p className="text-neutral-500 dark:text-neutral-400">Loading…</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto flex flex-col h-[calc(100vh-8rem)] px-6 py-6">
        <div className="flex items-center gap-3 mb-4">
          <Link
            href={`/workspace`}
            className="text-sm text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
          >
            ← Library
          </Link>
          <span className="text-neutral-400 dark:text-neutral-500">·</span>
          <Link
            href={`/paper/${id}/story`}
            className="text-sm text-neutral-500 dark:text-neutral-400 hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            Story
          </Link>
          <span className="flex-1" />
          <h1 className="text-lg font-semibold text-neutral-900 dark:text-white truncate max-w-[200px] sm:max-w-xs">
            {paperTitle ?? "Chat with paper"}
          </h1>
        </div>

        <div className="flex-1 overflow-y-auto rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50/50 dark:bg-neutral-900/50 p-4 space-y-4 min-h-0">
          {messages.length === 0 && (
            <p className="text-sm text-neutral-500 dark:text-neutral-400 text-center py-8">
              Ask something about this paper. Replies are based on the paper content (no external LLM).
            </p>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                  m.role === "user"
                    ? "bg-indigo-600 dark:bg-indigo-500 text-white"
                    : "bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200"
                }`}
              >
                <p className="whitespace-pre-wrap">{m.content}</p>
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 px-4 py-2.5 text-sm text-neutral-500">
                …
              </div>
            </div>
          )}
          <div ref={listEndRef} />
        </div>

        {error && (
          <p className="mt-2 text-amber-700 dark:text-amber-400 text-sm" role="alert">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about this paper…"
            className="flex-1 rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-2.5 text-neutral-900 dark:text-white placeholder-neutral-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            disabled={sending}
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="rounded-xl bg-indigo-600 dark:bg-indigo-500 text-white px-5 py-2.5 text-sm font-medium hover:bg-indigo-700 dark:hover:bg-indigo-600 disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </div>
    </AppShell>
  );
}
