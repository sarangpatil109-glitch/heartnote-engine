/**
 * studio/verify.js
 * Verification Test Suite for HeartNote AI Website Generation & Studio Dashboard APIs
 */

import { TemplateEngine } from "./TemplateEngine.js";
import { PlaceholderEngine } from "./PlaceholderEngine.js";
import { ConfigGenerator } from "./ConfigGenerator.js";
import { ThemeEngine } from "./ThemeEngine.js";
import { MarketplaceService } from "./MarketplaceService.js";
import { AiPersonalizationService } from "./ai/AiPersonalizationService.js";

async function runTests() {
  console.log("=== HeartNote Studio Verification Suite ===");
  let passedCount = 0;
  let failedCount = 0;

  const assert = (condition, message) => {
    if (condition) {
      console.log(`  ✓ PASSED: ${message}`);
      passedCount++;
    } else {
      console.error(`  ✗ FAILED: ${message}`);
      failedCount++;
    }
  };

  // --- Test 1: TemplateEngine loading and validation ---
  try {
    const engine = new TemplateEngine();
    const templates = await engine.listTemplates();
    assert(templates.length >= 3, `Expected at least 3 templates, found ${templates.length}`);

    const sorryTmpl = await engine.loadTemplate("sorry");
    assert(sorryTmpl.id === "sorry", "Should load 'sorry' template correctly");
    assert(sorryTmpl.schema.id === "sorry", "Parsed schema ID should be 'sorry'");
    assert(typeof sorryTmpl.html === "string", "HTML content should be loaded");
  } catch (err) {
    assert(false, `TemplateEngine failed: ${err.message}`);
  }

  // --- Test 2: PlaceholderEngine rendering, XSS and arrays ---
  try {
    const render = new PlaceholderEngine();
    const data = {
      from_name: "John <script>alert(1)</script>",
      to_name: "Sarah",
      theme: { primary_color: "#ff0000" },
      gallery: [{ url: "p1.jpg" }, { url: "p2.jpg" }]
    };

    const text = "From: {{from_name}}, To: {{to_name}}, Color: {{theme.primary_color}}";
    const out = render.render(text, data);
    assert(out.includes("From: John &lt;script&gt;alert(1)&lt;/script&gt;"), "General text elements must be HTML escaped for XSS protection");
    assert(out.includes("Color: #ff0000"), "Nested path variables must resolve correctly");

    // Loop array test
    const loopTmpl = "{{#each gallery}}Item: {{url}}, {{/each}}";
    const loopOut = render.render(loopTmpl, data);
    assert(loopOut === "Item: p1.jpg, Item: p2.jpg, ", "Loop blocks (each) must render all array elements correctly");
  } catch (err) {
    assert(false, `PlaceholderEngine failed: ${err.message}`);
  }

  // --- Test 3: ConfigGenerator smart config building ---
  try {
    const generator = new ConfigGenerator();
    const mockOrder = { from_name: "A", to_name: "B", custom_message: "Hello" };
    const mockMedia = [
      { file_type: "photo", public_url: "photo1.jpg" },
      { file_type: "video", public_url: "video1.mp4" }
    ];
    const mockTemplate = {
      config: { sections_visibility: { gallery: true, video: true } },
      schema: { default_music: "music.mp3" }
    };

    const config = generator.generateConfig(mockOrder, mockMedia, mockTemplate);
    assert(config.from_name === "A", "Order data must merge over defaults");
    assert(config.hero_image === "photo1.jpg", "Cover / Hero image auto-selection must pick the first photo");
    assert(config.sections_visibility.video === true, "Section visibility must remain active for present media");
  } catch (err) {
    assert(false, `ConfigGenerator failed: ${err.message}`);
  }

  // --- Test 4: ThemeEngine CSS Variable compiler ---
  try {
    const engine = new ThemeEngine();
    const theme = { font: "Outfit", primary_color: "#0a0c14", accent_color: "#ff0055" };
    const css = engine.compileThemeVariables(theme);

    assert(css.includes("--color-bg: #0a0c14"), "CSS compilation must set --color-bg property");
    assert(css.includes('--font-display: "Outfit"'), "CSS compilation must output font families");
    assert(css.includes("--glass-blur: 16px"), "Premium visual token constants must exist");
  } catch (err) {
    assert(false, `ThemeEngine failed: ${err.message}`);
  }

  // --- Test 5: MarketplaceService Zip/Toggles/Duplicate ---
  try {
    const mService = new MarketplaceService();
    
    // Test duplication
    const dupResult = await mService.duplicateTemplate("sorry", "sorry-temp-test");
    assert(dupResult.success && dupResult.id === "sorry-temp-test", "Marketplace must support duplicating template directories");

    // Test toggle enabled state
    const toggleResult = await mService.toggleTemplate("sorry-temp-test", false);
    assert(toggleResult.enabled === false, "Marketplace must support disabling a template registry state");

    // Test zip buffer export compilation
    const zipBuffer = await mService.exportTemplateZip("sorry-temp-test");
    assert(zipBuffer instanceof Buffer && zipBuffer.length > 100, "Marketplace must compile template folder into standard zip buffer");

    // Cleanup duplicated template
    await mService.deleteTemplate("sorry-temp-test");
    const templates = await mService.getMarketplaceTemplates();
    const deletedFound = templates.find(t => t.id === "sorry-temp-test");
    assert(!deletedFound, "Marketplace must support uninstalling and deleting template folders permanently");
  } catch (err) {
    assert(false, `MarketplaceService tests failed: ${err.message}`);
  }

  // --- Test 6: Customer Portal registry flow ---
  try {
    const fs = await import("fs/promises");
    const path = await import("path");
    const regPath = path.resolve("./studio/customer_registry.json");

    // Read initial
    let reg = { customers: {} };
    try {
      reg = JSON.parse(await fs.readFile(regPath, "utf8"));
    } catch {}

    // Mock registration
    const mockEmail = "test-verification-cust@heartnote.com";
    const mockOrderId = "mock-verification-order-123456";

    if (!reg.customers[mockEmail]) {
      reg.customers[mockEmail] = {
        name: "Verification Customer",
        phone: "9999999999",
        orders: []
      };
    }
    if (!reg.customers[mockEmail].orders.includes(mockOrderId)) {
      reg.customers[mockEmail].orders.push(mockOrderId);
    }

    // Write back
    await fs.writeFile(regPath, JSON.stringify(reg, null, 2), "utf8");

    // Verify read
    const verifyReg = JSON.parse(await fs.readFile(regPath, "utf8"));
    assert(verifyReg.customers[mockEmail], "Customer registry must support saving customer metadata");
    assert(verifyReg.customers[mockEmail].orders.includes(mockOrderId), "Customer registry must record email-order associations");

    // Clean up mock
    delete verifyReg.customers[mockEmail];
    await fs.writeFile(regPath, JSON.stringify(verifyReg, null, 2), "utf8");
  } catch (err) {
    assert(false, `Customer Portal verification failed: ${err.message}`);
  }

  // --- Test 7: AI Personalization Engine ---
  try {
    const aiService = new AiPersonalizationService();
    const result = await aiService.generatePersonalization("sorry", {
      from_name: "Amit",
      to_name: "Pooja",
      message: "I am sorry for forgetting our date.",
      language: "Hindi",
      mood: "romantic"
    });

    assert(typeof result.letter === "string" && result.letter.length > 10, "AI must generate creative wish letter text content");
    assert(Array.isArray(result.timeline) && result.timeline.length > 0, "AI must recommend structured timeline events array");
    assert(typeof result.quote === "string" && result.quote.length > 0, "AI must generate occasion quotes");
    assert(typeof result.music === "string" && result.music.length > 0, "AI must suggest appropriate music tracks");
    assert(typeof result.theme.accent_color === "string" && result.theme.font, "AI must generate matching styles color scheme palette");

  } catch (err) {
    assert(false, `AI Personalization Engine verification failed: ${err.message}`);
  }

  console.log(`\n=== Verification Complete: ${passedCount} passed, ${failedCount} failed ===`);
  process.exit(failedCount > 0 ? 1 : 0);
}

runTests();
