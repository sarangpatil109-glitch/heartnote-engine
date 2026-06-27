/**
 * services/template.service.js
 * HeartNote Template Engine
 *
 * Responsibilities:
 *   - loadTemplateFiles(productType, templateId)
 *       Reads index.html, concatenated style.css, concatenated script.js,
 *       and theme.json from the correct templates/ directory.
 *       Each template may store its CSS/JS as a single flat file OR as a set
 *       of modular files in a subdirectory — this service normalises both into
 *       the single-file strings that generator.service.js publishes.
 *
 *   - buildVariables(order, publicPhotos, publicVideo, baseUrl, galleryHtml, videoHtml, theme)
 *       Maps an order record + media to the full {{placeholder}} token map.
 *
 *   - injectVariables(template, variables)
 *       Replaces every {{token}} in a string with its value from the map.
 *
 * Template directory layout (resolved relative to THIS file):
 *
 *   templates/sorry/
 *     index.html        ← main HTML (placeholders already replaced)
 *     theme.json        ← gallery layout, fonts, colors, animation config
 *     style.css   OR   assets/css/*.css   (concatenated in alpha order)
 *     script.js   OR   assets/js/*.js     (concatenated in dependency order)
 *
 *   templates/birthday/
 *     index.html
 *     theme.json
 *     src/style.css     ← single CSS file lives in src/
 *     src/script.js     ← single JS  file lives in src/
 *
 *   templates/anniversary/
 *     index.html
 *     theme.json
 *     css/*.css          (concatenated)
 *     js/*.js            (concatenated)
 *
 * Resolution priority for style/script:
 *   1. {baseDir}/style.css  (flat)          → used as-is
 *   2. {baseDir}/src/style.css              → used as-is
 *   3. {baseDir}/assets/css/*.css           → concatenated
 *   4. {baseDir}/css/*.css                  → concatenated
 *   same logic for script.js / .js files.
 *
 * Supported {{placeholders}}:
 *   {{from_name}}      {{to_name}}     {{message}}
 *   {{event_date}}     {{event_date_iso}}
 *   {{product_type}}   {{template_id}} {{website_id}}
 *   {{share_url}}      {{gallery}}     {{video}}
 *   {{og_tags}}        {{photo_1}}…{{photo_10}}
 *   {{photo_count}}    {{has_video}}
 *   {{font_url}}       {{accent_color}} {{bg_color}}
 *   {{text_color}}     {{gold_color}}
 */

import { readFile, readdir } from "fs/promises";
import { resolve, join, dirname, extname, basename } from "path";
import { fileURLToPath } from "url";

// ── Resolve templates/ relative to THIS file ─────────────────────────────────
const __filename = fileURLToPath(import.meta.url);
const __dir      = dirname(__filename);
const TMPL_ROOT  = resolve(__dir, "templates");

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Loads all template files for a given product type and optional variant.
 *
 * @param {string} productType — "sorry" | "birthday" | "anniversary"
 * @param {string} [templateId] — optional variant folder name (future A/B variants)
 * @returns {Promise<{ html: string, css: string, js: string, theme: object }>}
 */
export async function loadTemplateFiles(productType, templateId) {
  if (!productType) throw new Error("productType is required.");

  let baseDir = join(TMPL_ROOT, productType);

  // Optional variant sub-directory override
  if (templateId) {
    const variantDir = join(baseDir, templateId);
    if (await dirExists(variantDir)) baseDir = variantDir;
  }

  const [html, css, js, themeRaw] = await Promise.all([
    readTextFile(join(baseDir, "index.html")),
    loadCss(baseDir),
    loadJs(baseDir),
    readTextFile(join(baseDir, "theme.json")),
  ]);

  let theme;
  try {
    theme = JSON.parse(themeRaw);
  } catch (err) {
    throw new Error(`Invalid theme.json in ${baseDir}: ${err.message}`);
  }

  return { html, css, js, theme };
}

/**
 * Builds the complete {{placeholder}} → value map for a HeartNote order.
 *
 * @param {object}      order
 * @param {object[]}    publicPhotos
 * @param {object|null} publicVideo
 * @param {string}      baseUrl
 * @param {string}      galleryHtml
 * @param {string}      videoHtml
 * @param {object}      theme
 * @returns {Record<string, string>}
 */
export function buildVariables(
  order,
  publicPhotos,
  publicVideo,
  baseUrl,
  galleryHtml,
  videoHtml,
  theme
) {
  const shareUrl  = `${baseUrl}/w/${order.website_id}`;
  const eventDate = formatEventDate(order.event_date);
  const eventIso  = order.event_date || "";

  const photoVars = {};
  for (let i = 0; i < 10; i++) {
    photoVars[`photo_${i + 1}`] = publicPhotos[i]?.public_url || "";
  }

  const fromInitial = (order.from_name || "").charAt(0).toUpperCase();
  const toInitial   = (order.to_name   || "").charAt(0).toUpperCase();

  return {
    from_name:         escHtml(order.from_name        || ""),
    to_name:           escHtml(order.to_name          || ""),
    from_name_initial: fromInitial,
    to_name_initial:   toInitial,
    message:           escHtml(order.custom_message   || ""),
    event_date:        escHtml(eventDate),
    event_date_iso:    eventIso,
    product_type:      order.product_type  || "",
    template_id:       order.template_id   || "",
    website_id:        order.website_id    || "",
    share_url:         shareUrl,

    gallery:        galleryHtml || "",
    video:          videoHtml   || "",

    ...photoVars,
    photo_count:    String(publicPhotos.length),
    has_video:      publicVideo?.public_url ? "true" : "false",

    font_url:       theme?.fonts?.display_google_url || "",
    accent_color:   theme?.colors?.accent            || "",
    bg_color:       theme?.colors?.background        || "",
    text_color:     theme?.colors?.text              || "",
    gold_color:     theme?.colors?.gold              || "",

    // og_tags placeholder is kept intact here so generator.service.js
    // can replace it in its own injectOpenGraph() step.
    og_tags: "{{og_tags}}",
  };
}

/**
 * Replaces all {{token}} occurrences with values from the map.
 * Unmatched tokens are replaced with "" so no raw {{…}} leaks into output.
 *
 * @param {string}                template
 * @param {Record<string,string>} variables
 * @returns {string}
 */
export function injectVariables(template, variables) {
  if (!template) return "";
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    const val = variables[key];
    return val !== undefined ? val : "";
  });
}

// ─── CSS loader ───────────────────────────────────────────────────────────────

/**
 * Resolves and returns the template's CSS as a single string.
 *
 * Priority:
 *   1. {base}/style.css                 (flat single file)
 *   2. {base}/src/style.css            (birthday layout)
 *   3. {base}/assets/css/*.css         (sorry layout — concatenated)
 *   4. {base}/css/*.css                (anniversary layout — concatenated)
 */
async function loadCss(baseDir) {
  // 1. Flat
  const flat = join(baseDir, "style.css");
  if (await fileExists(flat)) return readTextFile(flat);

  // 2. src/style.css
  const srcFlat = join(baseDir, "src", "style.css");
  if (await fileExists(srcFlat)) return readTextFile(srcFlat);

  // 3. assets/css/
  const assetsCss = join(baseDir, "assets", "css");
  if (await dirExists(assetsCss)) return concatDir(assetsCss, ".css");

  // 4. css/
  const cssDir = join(baseDir, "css");
  if (await dirExists(cssDir)) return concatDir(cssDir, ".css");

  console.warn(`[Template] No CSS found in ${baseDir} — using empty string.`);
  return "";
}

// ─── JS loader ────────────────────────────────────────────────────────────────

/**
 * Resolves and returns the template's JavaScript as a single string.
 *
 * Priority:
 *   1. {base}/script.js
 *   2. {base}/src/script.js
 *   3. {base}/assets/js/*.js  (sorry layout — app.js first, rest alpha)
 *   4. {base}/js/*.js         (anniversary layout — app.js first, rest alpha)
 */
async function loadJs(baseDir) {
  // 1. Flat
  const flat = join(baseDir, "script.js");
  if (await fileExists(flat)) return readTextFile(flat);

  // 2. src/script.js
  const srcFlat = join(baseDir, "src", "script.js");
  if (await fileExists(srcFlat)) return readTextFile(srcFlat);

  // 3. assets/js/
  const assetsJs = join(baseDir, "assets", "js");
  if (await dirExists(assetsJs)) return concatDir(assetsJs, ".js", "app.js");

  // 4. js/
  const jsDir = join(baseDir, "js");
  if (await dirExists(jsDir)) return concatDir(jsDir, ".js", "app.js");

  console.warn(`[Template] No JS found in ${baseDir} — using empty string.`);
  return "";
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Reads all files with `ext` in a directory, concatenated with a newline separator.
 * If `priorityFile` is given, that file is placed first regardless of sort order.
 */
async function concatDir(dir, ext, priorityFile = null) {
  let files;
  try {
    const entries = await readdir(dir);
    files = entries
      .filter((f) => extname(f).toLowerCase() === ext)
      .sort((a, b) => {
        if (priorityFile) {
          if (basename(a) === priorityFile) return -1;
          if (basename(b) === priorityFile) return 1;
        }
        return a.localeCompare(b);
      });
  } catch (err) {
    throw new Error(`Cannot list directory "${dir}": ${err.message}`);
  }

  const chunks = await Promise.all(
    files.map((f) => readTextFile(join(dir, f)))
  );
  return chunks.join("\n\n/* --- */\n\n");
}

async function readTextFile(filePath) {
  try {
    return await readFile(filePath, "utf8");
  } catch (err) {
    throw new Error(`Cannot read template file "${filePath}": ${err.message}`);
  }
}

async function fileExists(filePath) {
  try {
    const { stat } = await import("fs/promises");
    const s = await stat(filePath);
    return s.isFile();
  } catch (_) {
    return false;
  }
}

async function dirExists(dirPath) {
  try {
    const { stat } = await import("fs/promises");
    const s = await stat(dirPath);
    return s.isDirectory();
  } catch (_) {
    return false;
  }
}

function formatEventDate(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      year: "numeric", month: "long", day: "numeric",
    });
  } catch (_) {
    return iso;
  }
}

function escHtml(str) {
  return String(str)
    .replace(/&/g,  "&amp;")
    .replace(/</g,  "&lt;")
    .replace(/>/g,  "&gt;")
    .replace(/"/g,  "&quot;")
    .replace(/'/g,  "&#39;");
}
