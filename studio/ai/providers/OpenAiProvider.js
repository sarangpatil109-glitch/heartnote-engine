/**
 * studio/ai/providers/OpenAiProvider.js
 * OpenAI Provider Adapter (REST HTTP API)
 */

import { BaseAiProvider } from "../BaseAiProvider.js";

export class OpenAiProvider extends BaseAiProvider {
  constructor(apiKey) {
    super();
    this.apiKey = apiKey;
  }

  async generateText(systemPrompt, userPrompt) {
    if (!this.apiKey) {
      throw new Error("OpenAI API key is required but missing.");
    }

    const url = "https://api.openai.com/v1/chat/completions";
    const payload = {
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.7
    };

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${this.apiKey}`
      },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`OpenAI API error: HTTP ${res.status} - ${errText}`);
    }

    const json = await res.json();
    const resultText = json.choices?.[0]?.message?.content;
    if (!resultText) {
      throw new Error("Invalid response format received from OpenAI API.");
    }

    return resultText.trim();
  }
}
