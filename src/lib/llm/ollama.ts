/**
 * Ollama provider: local, free. No API key required.
 * Set OLLAMA_BASE_URL (e.g. http://localhost:11434) and run: ollama pull llava
 */
import type { LLMProvider } from "./types";

export function createOllamaProvider(): LLMProvider | null {
  const base = process.env.OLLAMA_BASE_URL?.trim();
  if (!base) return null;
  return {
    supportsVision: true,
    async chat(options) {
      const { messages, maxTokens = 1024 } = options;
      const hasImage = messages.some((m) => m.role === "user" && m.images?.length);
      const model = hasImage
        ? (process.env.OLLAMA_VISION_MODEL?.trim() || "llava")
        : (process.env.OLLAMA_MODEL?.trim() || process.env.OLLAMA_VISION_MODEL?.trim() || "llava");
      const body: Record<string, unknown> = {
        model,
        messages: messages.map((m) => {
          const last = messages.indexOf(m) === messages.length - 1 && m.role === "user";
          const out: { role: string; content: string; images?: string[] } = {
            role: m.role,
            content: m.content,
          };
          if (last && m.images?.length) out.images = m.images;
          return out;
        }),
        stream: false,
      };
      if (maxTokens > 0) (body as Record<string, unknown>).options = { num_predict: maxTokens };
      const url = `${base.replace(/\/$/, "")}/api/chat`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(`Ollama ${res.status}: ${t.slice(0, 200)}`);
      }
      const data = (await res.json()) as { message?: { content?: string }; done?: boolean };
      const text = data.message?.content?.trim() ?? "";
      return { text, finishReason: data.done ? "stop" : undefined };
    },
  };
}
