/**
 * studio/ai/AiPersonalizationService.js
 * HeartNote AI Personalization Orchestration Service
 */

import { readFile } from "fs/promises";
import { resolve, join } from "path";
import { AiProviderFactory } from "./AiProviderFactory.js";

export class AiPersonalizationService {
  constructor() {
    this.promptsPath = resolve("./studio/ai/prompts.json");
    this.provider = AiProviderFactory.getProvider();
  }

  /**
   * Generates custom, emotional creative text content.
   *
   * @param {string} category
   * @param {object} params
   * @returns {Promise<object>} Compiled personalization result
   */
  async generatePersonalization(category, params = {}) {
    const prompts = await this.readPrompts();
    const activeProvider = AiProviderFactory.getProvider();

    const fromName = params.from_name || "Someone";
    const toName = params.to_name || "Someone Special";
    const message = params.message || "";
    const language = params.language || "English";
    const mood = params.mood || "emotional";

    // Setup templates replacements helper
    const fillTemplate = (tmpl) => {
      return tmpl
        .replace(/{category}/g, category)
        .replace(/{from_name}/g, fromName)
        .replace(/{to_name}/g, toName)
        .replace(/{message}/g, message)
        .replace(/{language}/g, language)
        .replace(/{mood}/g, mood);
    };

    // 1. Generate Letter
    const letterPrompt = fillTemplate(prompts.letter_prompt);
    const letterResult = await activeProvider.generateText(
      "You are a helpful assistant.",
      letterPrompt
    );

    // 2. Generate Timeline
    const timelinePrompt = fillTemplate(prompts.timeline_prompt);
    let timelineEvents = [];
    try {
      const timelineResult = await activeProvider.generateText(
        "You are an assistant that outputs raw JSON.",
        timelinePrompt
      );
      timelineEvents = JSON.parse(timelineResult);
    } catch {
      // Fallback
      timelineEvents = [
        { "title": "First Meeting", "description": "The moment our story began." },
        { "title": "First Date", "description": "Laughter, dreams, and sparks." },
        { "title": "Journey Together", "description": "Growing, loving, and sharing memories." },
        { "title": "Today & Beyond", "description": "Hand in hand forever." }
      ];
    }

    // 3. Generate Quotes
    const quotePrompt = fillTemplate(prompts.quote_prompt);
    const quoteResult = await activeProvider.generateText(
      "You are a helpful assistant.",
      quotePrompt
    );

    // 4. Recommend Music
    const musicPrompt = fillTemplate(prompts.music_prompt);
    const musicResult = await activeProvider.generateText(
      "You are a helpful assistant.",
      musicPrompt
    );

    // 5. Generate Theme variables
    const themePrompt = fillTemplate(prompts.theme_prompt);
    let themeConfig = {};
    try {
      const themeResult = await activeProvider.generateText(
        "You are an assistant that outputs raw JSON.",
        themePrompt
      );
      themeConfig = JSON.parse(themeResult);
    } catch {
      // Fallback
      themeConfig = {
        "primary_color": "#0a0c14",
        "secondary_color": "#111422",
        "accent_color": "#c9645a",
        "font": "Inter"
      };
    }

    return {
      letter: letterResult,
      timeline: timelineEvents,
      quote: quoteResult,
      music: musicResult,
      theme: themeConfig
    };
  }

  async readPrompts() {
    try {
      const text = await readFile(this.promptsPath, "utf8");
      return JSON.parse(text);
    } catch {
      return {
        letter_prompt: "Write a letter for {category} from {from_name} to {to_name}.",
        timeline_prompt: "Suggest a timeline for {category}.",
        quote_prompt: "Suggest a quote for {category}.",
        music_prompt: "Recommend music for {category}.",
        theme_prompt: "Suggest colors for {category}."
      };
    }
  }
}
