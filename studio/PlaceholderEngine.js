/**
 * studio/PlaceholderEngine.js
 * HeartNote Template Renderer & Sanitizer
 */

export class PlaceholderEngine {
  /**
   * Renders the template HTML/CSS/JS by replacing all placeholders with data.
   *
   * @param {string} templateString
   * @param {object} data
   * @returns {string} Rendered content
   */
  render(templateString, data = {}) {
    if (!templateString) return "";

    let result = templateString;

    // 1. Handle loops: {{#each key}} ... {{/each}}
    const loopRegex = /\{\{#each\s+([\w.]+)\}\}([\s\S]*?)\{\{\/each\}\}/g;
    result = result.replace(loopRegex, (match, key, content) => {
      const items = this.resolvePath(data, key);
      if (!Array.isArray(items)) return "";

      return items
        .map((item, index) => {
          // If item is string/number, wrap it; otherwise it's an object.
          const context = typeof item === "object" ? { ...item, _index: index } : { this: item, _index: index };
          return this.render(content, context);
        })
        .join("");
    });

    // 2. Handle conditionals: {{#if key}} ... {{/if}}
    const ifRegex = /\{\{#if\s+([\w.]+)\}\}([\s\S]*?)\{\{\/if\}\}/g;
    result = result.replace(ifRegex, (match, key, content) => {
      const value = this.resolvePath(data, key);
      return this.isTruthy(value) ? this.render(content, data) : "";
    });

    // 3. Handle negative conditionals: {{#unless key}} ... {{/unless}}
    const unlessRegex = /\{\{#unless\s+([\w.]+)\}\}([\s\S]*?)\{\{\/unless\}\}/g;
    result = result.replace(unlessRegex, (match, key, content) => {
      const value = this.resolvePath(data, key);
      return !this.isTruthy(value) ? this.render(content, data) : "";
    });

    // 4. Handle standard replacements: {{key}} or {{{key}}}
    const varRegex = /\{\{\{?([\w.]+)\}?\}\}/g;
    result = result.replace(varRegex, (match, key) => {
      const isTriple = match.startsWith("{{{");
      const rawValue = this.resolvePath(data, key);
      
      if (rawValue === undefined || rawValue === null) return "";

      const stringValue = String(rawValue);

      // Exempt known pre-built HTML markers or triple curly tags from escaping
      const rawKeys = ["gallery", "video", "qr_code", "music"];
      const shouldKeepRaw = isTriple || rawKeys.includes(key.toLowerCase());

      return shouldKeepRaw ? stringValue : this.escapeHtml(stringValue);
    });

    return result;
  }

  /**
   * Safe HTML escaping helper to prevent XSS.
   */
  escapeHtml(str) {
    if (typeof str !== "string") return str;
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /**
   * Resolves dot-notation strings inside an object.
   * e.g., "theme.primary_color" -> obj.theme.primary_color
   */
  resolvePath(obj, path) {
    if (!obj) return undefined;
    return path.split(".").reduce((acc, part) => {
      return acc && acc[part] !== undefined ? acc[part] : undefined;
    }, obj);
  }

  isTruthy(value) {
    if (!value) return false;
    if (Array.isArray(value) && value.length === 0) return false;
    if (typeof value === "object" && Object.keys(value).length === 0) return false;
    return true;
  }
}
