/** Single message in a chat (text and/or image). */
export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
  /** Base64-encoded image(s) for vision. Optional. */
  images?: string[];
}

/** Request for chat completion. */
export interface ChatCompletionOptions {
  messages: ChatMessage[];
  maxTokens?: number;
}

/** Response from chat completion. */
export interface ChatCompletionResult {
  text: string;
  finishReason?: string;
}

/** LLM provider: local (Ollama) or paid (OpenAI). Use getLLMProvider() to get the active one. */
export interface LLMProvider {
  /** Whether this provider supports vision (image input). */
  supportsVision: boolean;
  /** Send chat completion; for vision, include base64 image in the last user message's images[]. */
  chat(options: ChatCompletionOptions): Promise<ChatCompletionResult>;
}
