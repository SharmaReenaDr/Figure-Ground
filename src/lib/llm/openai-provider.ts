/**
 * OpenAI provider: requires OPENAI_API_KEY (paid). Used when no local/free provider is set.
 */
import type { LLMProvider } from "./types";

export function createOpenAIProvider(): LLMProvider | null {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;
  return {
    supportsVision: true,
    async chat(options) {
      const { messages, maxTokens = 1024 } = options;
      const openai = (await import("openai")).default;
      const client = new openai({ apiKey });
      const openaiMessages: { role: "user" | "assistant" | "system"; content: string | ({ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } })[] }[] = [];
      for (const m of messages) {
        if (m.images?.length) {
          const parts: { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }[] = [
            { type: "text", text: m.content },
          ];
          for (const b64 of m.images) {
            parts.push({ type: "image_url", image_url: { url: `data:image/png;base64,${b64}` } });
          }
          openaiMessages.push({ role: m.role, content: parts });
        } else {
          openaiMessages.push({ role: m.role, content: m.content });
        }
      }
      const hasImage = messages.some((m) => m.images?.length);
      const model = hasImage
        ? (process.env.OPENAI_VISION_MODEL?.trim() || "gpt-4o")
        : (process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini");
      const res = await client.chat.completions.create({
        model,
        max_tokens: maxTokens,
        messages: openaiMessages as Parameters<typeof client.chat.completions.create>[0]["messages"],
      });
      const text = res.choices?.[0]?.message?.content?.trim() ?? "";
      return { text, finishReason: res.choices?.[0]?.finish_reason ?? undefined };
    },
  };
}
