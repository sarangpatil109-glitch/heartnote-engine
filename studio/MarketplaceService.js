/**
 * studio/MarketplaceService.js
 * HeartNote Template Marketplace Operations & ZIP Importer
 */

import { readdir, readFile, writeFile, mkdir, rm, cp } from "fs/promises";
import { resolve, join } from "path";
import AdmZip from "adm-zip";

export class MarketplaceService {
  constructor(templatesRoot = "./templates") {
    this.templatesRoot = resolve(templatesRoot);
    this.registryPath = join(this.templatesRoot, "registry.json");
  }

  /**
   * Loads all installed templates, mapping their registry status.
   */
  async getMarketplaceTemplates() {
    const registry = await this.readRegistry();
    const entries = await readdir(this.templatesRoot, { withFileTypes: true });
    const dirs = entries.filter(e => e.isDirectory()).map(e => e.name);

    const templates = [];
    for (const dir of dirs) {
      const baseDir = join(this.templatesRoot, dir);
      const manifestPath = join(baseDir, "manifest.json");

      if (await this.fileExists(manifestPath)) {
        try {
          const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
          const regEntry = registry[dir] || { enabled: true, installed: true };

          templates.push({
            id: dir,
            manifest,
            enabled: regEntry.enabled,
            installed: regEntry.installed
          });
        } catch (err) {
          console.warn(`[MarketplaceService] Failed to load manifest for "${dir}":`, err.message);
        }
      }
    }
    return templates;
  }

  /**
   * Toggles the enable/disable state of a template.
   */
  async toggleTemplate(templateId, enabled) {
    const registry = await this.readRegistry();
    if (!registry[templateId]) {
      registry[templateId] = { installed: true };
    }
    registry[templateId].enabled = enabled;
    await this.writeRegistry(registry);
    return registry[templateId];
  }

  /**
   * Deletes/archives a template from filesystem.
   */
  async deleteTemplate(templateId) {
    const baseDir = join(this.templatesRoot, templateId);
    if (await this.dirExists(baseDir)) {
      await rm(baseDir, { recursive: true, force: true });
    }

    const registry = await this.readRegistry();
    delete registry[templateId];
    await this.writeRegistry(registry);
    return { success: true };
  }

  /**
   * Duplicates/clones an existing template folder.
   */
  async duplicateTemplate(templateId, newTemplateId) {
    const srcDir = join(this.templatesRoot, templateId);
    const destDir = join(this.templatesRoot, newTemplateId);

    if (!(await this.dirExists(srcDir))) {
      throw new Error(`Source template folder "${templateId}" does not exist.`);
    }

    // Copy directory
    await cp(srcDir, destDir, { recursive: true });

    // Update manifest.json, schema.json, config.json with new ID
    const updateJsonId = async (fileName) => {
      const filePath = join(destDir, fileName);
      if (await this.fileExists(filePath)) {
        const data = JSON.parse(await readFile(filePath, "utf8"));
        data.id = newTemplateId;
        if (data.name) data.name = `${data.name} (Copy)`;
        await writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
      }
    };

    await updateJsonId("manifest.json");
    await updateJsonId("schema.json");
    await updateJsonId("config.json");

    // Register
    const registry = await this.readRegistry();
    registry[newTemplateId] = { enabled: true, installed: true };
    await this.writeRegistry(registry);

    return { success: true, id: newTemplateId };
  }

  /**
   * Validates a template directory structure.
   */
  async validateTemplateDirectory(dirPath) {
    const report = {
      isValid: true,
      errors: [],
      warnings: []
    };

    const requiredFiles = ["manifest.json", "schema.json", "config.json", "theme.json", "index.html"];
    for (const file of requiredFiles) {
      if (!(await this.fileExists(join(dirPath, file)))) {
        report.isValid = false;
        report.errors.push(`Missing required file: ${file}`);
      }
    }

    if (!report.isValid) return report;

    // Validate JSON parsing
    const validateJson = async (fileName) => {
      try {
        const text = await readFile(join(dirPath, fileName), "utf8");
        return JSON.parse(text);
      } catch (err) {
        report.isValid = false;
        report.errors.push(`Invalid JSON inside ${fileName}: ${err.message}`);
        return null;
      }
    };

    const manifest = await validateJson("manifest.json");
    const schema = await validateJson("schema.json");
    await validateJson("config.json");
    await validateJson("theme.json");

    if (manifest) {
      if (!manifest.id || !manifest.name || !manifest.category) {
        report.isValid = false;
        report.errors.push("manifest.json must specify 'id', 'name', and 'category'.");
      }
    }

    if (schema && manifest) {
      if (schema.id !== manifest.id) {
        report.warnings.push(`Mismatch: schema ID (${schema.id}) does not match manifest ID (${manifest.id}).`);
      }
    }

    return report;
  }

  /**
   * Imports a template from an uploaded ZIP buffer.
   */
  async importTemplateZip(zipBuffer, originalName = "template.zip") {
    // 1. Setup temporary workspace
    const tempId = `temp_${Date.now()}`;
    const tempDir = join(this.templatesRoot, tempId);
    await mkdir(tempDir, { recursive: true });

    try {
      // 2. Extract ZIP
      const zip = new AdmZip(zipBuffer);
      zip.extractAllTo(tempDir, true);

      // Check if extracted content is nested inside a subfolder
      let sourceDir = tempDir;
      const entries = await readdir(tempDir);
      if (entries.length === 1 && (await this.dirExists(join(tempDir, entries[0])))) {
        sourceDir = join(tempDir, entries[0]);
      }

      // 3. Run validation check
      const report = await this.validateTemplateDirectory(sourceDir);
      if (!report.isValid) {
        throw new Error(`Template validation failed: ${report.errors.join("; ")}`);
      }

      // Read manifest to get correct template ID
      const manifest = JSON.parse(await readFile(join(sourceDir, "manifest.json"), "utf8"));
      const templateId = manifest.id;

      // 4. Move to permanent location
      const destDir = join(this.templatesRoot, templateId);
      if (await this.dirExists(destDir)) {
        // Remove old template if exists
        await rm(destDir, { recursive: true, force: true });
      }

      await cp(sourceDir, destDir, { recursive: true });

      // Register template
      const registry = await this.readRegistry();
      registry[templateId] = { enabled: true, installed: true };
      await this.writeRegistry(registry);

      return { success: true, id: templateId, report };

    } finally {
      // Cleanup temp workspace
      await rm(tempDir, { recursive: true, force: true }).catch(() => {});
    }
  }

  /**
   * Compiles template folder to a ZIP buffer for export.
   */
  async exportTemplateZip(templateId) {
    const baseDir = join(this.templatesRoot, templateId);
    if (!(await this.dirExists(baseDir))) {
      throw new Error(`Template "${templateId}" folder not found.`);
    }

    const zip = new AdmZip();
    zip.addLocalFolder(baseDir);
    return zip.toBuffer();
  }

  /* ── Registry Persistence Helpers ───────────────────────────────────────── */

  async readRegistry() {
    if (!(await this.fileExists(this.registryPath))) {
      return {};
    }
    try {
      const text = await readFile(this.registryPath, "utf8");
      return JSON.parse(text);
    } catch {
      return {};
    }
  }

  async writeRegistry(registry) {
    await writeFile(this.registryPath, JSON.stringify(registry, null, 2), "utf8");
  }

  /* ── File Checkers ──────────────────────────────────────────────────────── */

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
}
