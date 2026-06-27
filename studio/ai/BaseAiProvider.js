/**
 * studio/ai/BaseAiProvider.js
 * Base class for all AI provider adapters
 */

export class BaseAiProvider {
  /**
   * Generates text content based on a structured system prompt and user prompt.
   *
   * @param {string} systemPrompt
   * @param {string} userPrompt
   * @returns {Promise<string>} Generated text
   */
  async generateText(systemPrompt, userPrompt) {
    throw new Error("generateText() not implemented in BaseAiProvider subclass.");
  }
}
