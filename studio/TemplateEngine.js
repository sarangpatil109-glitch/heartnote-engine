/**
 * studio/TemplateEngine.js
 * HeartNote Template Loader & Validator
 */

import { readFile, readdir } from "fs/promises";
import { resolve, join, extname } from "path";

/**
 * Service to load and validate site templates.
 */
export class TemplateEngine {
  constructor(templatesRoot = "./templates") {
    this.templatesRoot = resolve(templatesRoot);
  }

  /**
   * Loads a template by its ID/folder name.
   *
   * @param {string} templateId
   * @returns {Promise<object>} Normalized template object
   */
  async loadTemplate(templateId) {
    if (!templateId) {
      throw new Error("templateId is required to load a template.");
    }

    const baseDir = join(this.templatesRoot, templateId);

    // 1. Verify files exist
    const requiredFiles = ["index.html", "schema.json", "config.json"];
    for (const file of requiredFiles) {
      const path = join(baseDir, file);
      if (!(await this.fileExists(path))) {
        throw new Error(`Template "${templateId}" validation error: Missing required file "${file}"`);
      }
    }

    // 2. Load core files
    const html = await this.readTextFile(join(baseDir, "index.html"));
    const schemaRaw = await this.readTextFile(join(baseDir, "schema.json"));
    const configRaw = await this.readTextFile(join(baseDir, "config.json"));

    // 3. Load CSS/JS (which could be single files or directories)
    const css = await this.loadCss(baseDir);
    const js = await this.loadJs(baseDir);

    // 4. Parse JSON
    let schema, config;
    try {
      schema = JSON.parse(schemaRaw);
    } catch (err) {
      throw new Error(`Invalid schema.json in template "${templateId}": ${err.message}`);
    }

    try {
      config = JSON.parse(configRaw);
    } catch (err) {
      throw new Error(`Invalid config.json in template "${templateId}": ${err.message}`);
    }

    // 5. Validate schema requirements
    this.validateSchema(schema, templateId);

    return {
      id: templateId,
      html,
      css,
      js,
      schema,
      config,
      baseDir
    };
  }

  /**
   * Dynamic scanner: returns list of all available templates.
   */
  async listTemplates() {
    const entries = await readdir(this.templatesRoot, { withFileTypes: true });
    const dirs = entries.filter(e => e.isDirectory()).map(e => e.name);

    const templates = [];
    for (const dir of dirs) {
      try {
        const tmpl = await this.loadTemplate(dir);
        templates.push({
          id: tmpl.id,
          name: tmpl.schema.name,
          category: tmpl.schema.category,
          version: tmpl.schema.version,
          schema: tmpl.schema,
          config: tmpl.config
        });
      } catch (err) {
        // Skip invalid templates silently for list
        console.warn(`[TemplateEngine] Skipping template directory "${dir}":`, err.message);
      }
    }
    return templates;
  }

  /* ── Validation Helpers ────────────────────────────────────────────────── */

  validateSchema(schema, templateId) {
    const fields = ["id", "name", "category", "version", "supported_media", "fields", "theme", "sections"];
    for (const field of fields) {
      if (schema[field] === undefined) {
        throw new Error(`Template "${templateId}" schema validation error: Missing required property "${field}"`);
      }
    }
  }

  /* ── Asset Loading Helpers ─────────────────────────────────────────────── */

  async loadCss(baseDir) {
    const singleCss = join(baseDir, "style.css");
    if (await this.fileExists(singleCss)) {
      return this.readTextFile(singleCss);
    }
    const srcCss = join(baseDir, "src", "style.css");
    if (await this.fileExists(srcCss)) {
      return this.readTextFile(srcCss);
    }
    const cssFolder = join(baseDir, "css");
    if (await this.dirExists(cssFolder)) {
      return this.concatDir(cssFolder, ".css");
    }
    const assetsCss = join(baseDir, "assets", "css");
    if (await this.dirExists(assetsCss)) {
      return this.concatDir(assetsCss, ".css");
    }
    return "";
  }

  async loadJs(baseDir) {
    const singleJs = join(baseDir, "script.js");
    if (await this.fileExists(singleJs)) {
      return this.readTextFile(singleJs);
    }
    const srcJs = join(baseDir, "src", "script.js");
    if (await this.fileExists(srcJs)) {
      return this.readTextFile(srcJs);
    }
    const jsFolder = join(baseDir, "js");
    if (await this.dirExists(jsFolder)) {
      return this.concatDir(jsFolder, ".js");
    }
    const assetsJs = join(baseDir, "assets", "js");
    if (await this.dirExists(assetsJs)) {
      return this.concatDir(assetsJs, ".js");
    }
    return "";
  }

  async concatDir(dir, ext) {
    const entries = await readdir(dir);
    const files = entries
      .filter(f => extname(f).toLowerCase() === ext)
      .sort((a, b) => a.localeCompare(b));

    const chunks = [];
    for (const file of files) {
      chunks.push(await this.readTextFile(join(dir, file)));
    }
    return chunks.join("\n\n/* --- */\n\n");
  }

  async fileExists(filePath) {
    try {
      const { stat } = await import("fs/promises");
      const info = await stat(filePath);
      return info.isFile();
    } catch {
      return false;
    }
  }

  async dirExists(dirPath) {
    try {
      const { stat } = await import("fs/promises");
      const info = await stat(dirPath);
      return info.isDirectory();
    } catch {
      return false;
    }
  }

  async readTextFile(filePath) {
    return readFile(filePath, "utf8");
  }
}
