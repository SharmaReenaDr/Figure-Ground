/**
 * LLM provider: use local/free first (Ollama), then OpenAI if key set.
 * Bypass paywall: set OLLAMA_BASE_URL and run `ollama pull llava`.
 */
import { createOllamaProvider } from "./ollama";
import { createOpenAIProvider } from "./openai-provider";
import type { LLMProvider } from "./types";

let _provider: LLMProvider | null | undefined = undefined;

/** Get the active LLM provider. Prefers Ollama (free) over OpenAI. */
export function getLLMProvider(): LLMProvider | null {
  if (_provider !== undefined) return _provider;
  _provider = createOllamaProvider() ?? createOpenAIProvider() ?? null;
  return _provider;
}

/** Reset cached provider (e.g. after env change in tests). */
export function resetLLMProvider(): void {
  _provider = undefined;
}

export type { LLMProvider, ChatMessage, ChatCompletionOptions, ChatCompletionResult } from "./types";
