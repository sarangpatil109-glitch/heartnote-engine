/**
 * studio/ai/providers/MockProvider.js
 * Mock AI Provider for local verification and zero-key config testing
 */

import { BaseAiProvider } from "../BaseAiProvider.js";

export class MockProvider extends BaseAiProvider {
  async generateText(systemPrompt, userPrompt) {
    console.log(`[AiMockProvider] generateText received prompts.`);
    
    // Check if JSON format expected
    if (userPrompt.toLowerCase().includes("json")) {
      if (userPrompt.toLowerCase().includes("timeline")) {
        return JSON.stringify([
          { "title": "First Glance", "description": "The moment our eyes met and the world slowed down." },
          { "title": "Late Night Chats", "description": "Talking for hours under the stars, sharing secrets." },
          { "title": "Our First Date", "description": "A perfect evening of laughter and shared dreams." },
          { "title": "The Proposal", "description": "Saying yes to a lifetime of love and togetherness." }
        ]);
      }
      
      if (userPrompt.toLowerCase().includes("color")) {
        return JSON.stringify({
          "primary_color": "#0e0a0c",
          "secondary_color": "#180d12",
          "accent_color": "#b8445a",
          "font": "Cormorant Garamond"
        });
      }
    }

    return "This is a premium, AI-personalized letter crafted automatically with love and magic. It celebrates our unique memories, journey, and dreams together.";
  }
}
