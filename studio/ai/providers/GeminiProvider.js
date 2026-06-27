/**
 * studio/ai/providers/GeminiProvider.js
 * Google Gemini AI Provider Adapter (REST HTTP fallback)
 */

import { BaseAiProvider } from "../BaseAiProvider.js";

export class GeminiProvider extends BaseAiProvider {
  constructor(apiKey) {
    super();
    this.apiKey = apiKey;
  }

  async generateText(systemPrompt, userPrompt) {
    if (!this.apiKey) {
      throw new Error("Gemini API key is required but missing.");
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`;
    const payload = {
      contents: [
        {
          role: "user",
          parts: [
            { text: `${systemPrompt}\n\nUser request:\n${userPrompt}` }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1000
      }
    };

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini API error: HTTP ${res.status} - ${errText}`);
    }

    const json = await res.json();
    const candidateText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) {
      throw new Error("Invalid response format received from Gemini API.");
    }

    return candidateText.trim();
  }
}
