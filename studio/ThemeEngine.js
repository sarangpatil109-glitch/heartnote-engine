/**
 * studio/ThemeEngine.js
 * HeartNote CSS Variables Compiler
 */

export class ThemeEngine {
  /**
   * Compiles theme settings into standard CSS custom properties.
   *
   * @param {object} themeConfig — theme segment of config.json
   * @returns {string} Compiled CSS variables block
   */
  compileThemeVariables(themeConfig = {}) {
    const font = themeConfig.font || "Inter";
    const primary = themeConfig.primary_color || "#0a0c14";
    const secondary = themeConfig.secondary_color || "#111422";
    const accent = themeConfig.accent_color || "#c9645a";

    // Build RGB overlays for alpha calculations
    const primaryRgb = this.hexToRgb(primary);
    const accentRgb = this.hexToRgb(accent);

    return `
:root {
  --color-bg: ${primary};
  --color-surface: ${secondary};
  --color-accent: ${accent};
  --color-accent-rgb: ${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b};
  --color-bg-rgb: ${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b};
  
  /* Font Families */
  --font-display: "${font}", serif;
  --font-body: "${font}", sans-serif;
  
  /* Luxury styling tokens */
  --glass-bg: rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, 0.65);
  --glass-border: rgba(255, 255, 255, 0.08);
  --glass-shadow: 0 16px 40px rgba(0, 0, 0, 0.35);
  --glass-blur: 16px;
  
  --radius-lg: 16px;
  --radius-md: 12px;
  --radius-sm: 8px;
}
    `.trim();
  }

  /**
   * Helper to convert HEX color string to RGB.
   */
  hexToRgb(hex) {
    // Expand shorthand form (e.g. "03F") to full form (e.g. "0033FF")
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    const fullHex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);

    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex);
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16)
        }
      : { r: 10, g: 12, b: 20 }; // Fallback Wine dark
  }
}
