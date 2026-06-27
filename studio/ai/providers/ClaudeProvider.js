/**
 * studio/ai/providers/ClaudeProvider.js
 * Anthropic Claude Provider Adapter (REST HTTP API)
 */

import { BaseAiProvider } from "../BaseAiProvider.js";

export class ClaudeProvider extends BaseAiProvider {
  constructor(apiKey) {
    super();
    this.apiKey = apiKey;
  }

  async generateText(systemPrompt, userPrompt) {
    if (!this.apiKey) {
      throw new Error("Anthropic API key is required but missing.");
    }

    const url = "https://api.anthropic.com/v1/messages";
    const payload = {
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 1024,
      system: systemPrompt,
      messages: [
        { role: "user", content: userPrompt }
      ]
    };

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Claude API error: HTTP ${res.status} - ${errText}`);
    }

    const json = await res.json();
    const resultText = json.content?.[0]?.text;
    if (!resultText) {
      throw new Error("Invalid response format received from Claude API.");
    }

    return resultText.trim();
  }
}
