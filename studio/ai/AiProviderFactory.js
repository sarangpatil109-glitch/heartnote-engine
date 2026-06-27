/**
 * studio/ai/AiProviderFactory.js
 * AI Provider Factory Pattern Orchestrator
 */

import { GeminiProvider } from "./providers/GeminiProvider.js";
import { OpenAiProvider } from "./providers/OpenAiProvider.js";
import { ClaudeProvider } from "./providers/ClaudeProvider.js";
import { MockProvider } from "./providers/MockProvider.js";
import env from "../../config/env.js";

export class AiProviderFactory {
  /**
   * Resolves and returns the active AI provider adapter based on config environment.
   *
   * @returns {import("./BaseAiProvider").BaseAiProvider}
   */
  static getProvider() {
    // Read AI provider type from environment or configs
    const providerType = (process.env.AI_PROVIDER || env.AI_PROVIDER || "mock").toLowerCase();

    switch (providerType) {
      case "gemini":
        if (!env.GEMINI_API_KEY) {
          console.warn("[AiProviderFactory] GEMINI_API_KEY is missing. Falling back to mock.");
          return new MockProvider();
        }
        return new GeminiProvider(env.GEMINI_API_KEY);

      case "openai":
        if (!env.OPENAI_API_KEY) {
          console.warn("[AiProviderFactory] OPENAI_API_KEY is missing. Falling back to mock.");
          return new MockProvider();
        }
        return new OpenAiProvider(env.OPENAI_API_KEY);

      case "claude":
        if (!env.CLAUDE_API_KEY) {
          console.warn("[AiProviderFactory] CLAUDE_API_KEY is missing. Falling back to mock.");
          return new MockProvider();
        }
        return new ClaudeProvider(env.CLAUDE_API_KEY);

      case "mock":
      default:
        return new MockProvider();
    }
  }
}
