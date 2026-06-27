/**
 * studio/GeneratorService.js
 * HeartNote AI Website Generation Pipeline Service
 *
 * V1 Fixes applied:
 *  - Idempotency: returns immediately if order is already "live"
 *  - OG / Twitter Card meta tags injected into every generated site
 *  - window.HN_PHOTOS + window.HN_META injected for template JS
 *  - Order status moves to "generation_failed" (not just "failed") so
 *    payment.service.js can distinguish paid-but-broken orders from others
 */

import { TemplateEngine }    from "./TemplateEngine.js";
import { PlaceholderEngine } from "./PlaceholderEngine.js";
import { ConfigGenerator }   from "./ConfigGenerator.js";
import { ThemeEngine }       from "./ThemeEngine.js";

import {
  getOrderById,
  getMediaFilesByOrderId,
  createWebsiteRecord,
  updateOrderStatus,
} from "../db.service.js";

import {
  copyToSites,
  uploadTextFile,
} from "../storage.service.js";

import {
  buildGalleryHtml,
  buildVideoHtml,
} from "../media.service.js";

import env from "../config/env.js";

export class GeneratorService {
  constructor() {
    this.templateEngine    = new TemplateEngine();
    this.placeholderEngine = new PlaceholderEngine();
    this.configGenerator   = new ConfigGenerator();
    this.themeEngine       = new ThemeEngine();
  }

  /**
   * Generates and publishes the personalized website.
   *
   * @param {string} orderId
   * @returns {Promise<{ websiteId: string, publicUrl: string }>}
   */
  async generate(orderId) {
    console.log(`[GeneratorService] Starting generation pipeline for order: ${orderId}`);

    // 1. Fetch Order
    const order = await getOrderById(orderId);
    if (!order) {
      throw new Error(`Order not found: ${orderId}`);
    }

    // Idempotency guard — if already live, skip re-generation
    if (order.status === "live") {
      const publicUrl = `${env.BASE_URL}/w/${order.website_id}`;
      console.log(`[GeneratorService] Order ${orderId} already live — skipping.`);
      return { websiteId: order.website_id, publicUrl };
    }

    // Mark in-progress to prevent parallel double-generation
    await updateOrderStatus(orderId, "generated");

    try {
      const media    = await getMediaFilesByOrderId(orderId);
      const photos   = media.filter(m => m.file_type === "photo");
      const video    = media.find(m  => m.file_type === "video");

      // ── Copy media to public sites bucket ─────────────────────────────────
      const publicPhotos = [];
      for (const p of photos) {
        const destPath = `sites/${order.website_id}/media/${p.storage_path.split("/").pop()}`;
        try {
          await copyToSites(p.storage_path, destPath, p.mime_type);
        } catch (err) {
          console.error(`[GeneratorService] Photo copy failed (${p.storage_path}):`, err.message);
          // Non-fatal — continue without this photo
          continue;
        }
        publicPhotos.push({
          public_url: `${env.SUPABASE_URL}/storage/v1/object/public/${env.SUPABASE_SITES_BUCKET}/${destPath}`,
          mime_type:  p.mime_type,
        });
      }

      let publicVideo = null;
      if (video) {
        const destPath = `sites/${order.website_id}/media/${video.storage_path.split("/").pop()}`;
        try {
          await copyToSites(video.storage_path, destPath, video.mime_type);
          publicVideo = {
            public_url: `${env.SUPABASE_URL}/storage/v1/object/public/${env.SUPABASE_SITES_BUCKET}/${destPath}`,
            mime_type:  video.mime_type,
          };
        } catch (err) {
          console.error(`[GeneratorService] Video copy failed:`, err.message);
        }
      }

      // ── Load Template ─────────────────────────────────────────────────────
      const template = await this.templateEngine.loadTemplate(order.product_type);

      // ── Generate Config ───────────────────────────────────────────────────
      const fullMedia = [...publicPhotos, ...(publicVideo ? [publicVideo] : [])];
      const config    = this.configGenerator.generateConfig(order, fullMedia, template);

      // ── Compile Theme CSS variables ───────────────────────────────────────
      const themeCss = this.themeEngine.compileThemeVariables(config.theme);

      // ── Build Media HTML ──────────────────────────────────────────────────
      const galleryLayout = template.schema?.theme?.gallery?.layout || "grid";
      const galleryHtml   = buildGalleryHtml(publicPhotos, galleryLayout, order.to_name);
      const videoHtml     = buildVideoHtml(publicVideo, order.from_name);

      // ── Build Variable Map ────────────────────────────────────────────────
      const shareUrl  = `${env.BASE_URL}/w/${order.website_id}`;
      const variables = {
        ...config,
        // Names
        from_name:         esc(order.from_name || ""),
        to_name:           esc(order.to_name   || ""),
        from_name_initial: (order.from_name || "").charAt(0).toUpperCase(),
        to_name_initial:   (order.to_name   || "").charAt(0).toUpperCase(),
        message:           esc(order.custom_message || ""),
        // Media
        gallery:     galleryHtml,
        video:       videoHtml,
        qr_code:     "",  // client-side generates this
        photo_count: String(publicPhotos.length),
        has_video:   publicVideo ? "true" : "false",
        // Photo URLs 1-10
        ...Object.fromEntries(
          Array.from({ length: 10 }, (_, i) => [
            `photo_${i + 1}`,
            publicPhotos[i]?.public_url || "",
          ])
        ),
        // Dates & URLs
        website_url:    shareUrl,
        share_url:      shareUrl,
        generated_date: new Date().toLocaleDateString("en-IN"),
        event_date:     formatDate(order.event_date),
        event_date_iso: order.event_date || "",
        // Theme
        theme_variables: themeCss,
        accent_color:    config.theme?.accent_color    || "",
        bg_color:        config.theme?.primary_color   || "",
        text_color:      "#ede8df",
      };

      // ── Render HTML / CSS / JS ────────────────────────────────────────────
      let renderedHtml = this.placeholderEngine.render(template.html, variables);
      let renderedCss  = this.placeholderEngine.render(template.css, variables);
      let renderedJs   = this.placeholderEngine.render(template.js,  variables);

      // ── Inject <base> tag so relative assets resolve via CDN ──────────────
      const cdnBase = `${env.SUPABASE_URL}/storage/v1/object/public/${env.SUPABASE_SITES_BUCKET}/sites/${order.website_id}/`;
      if (!renderedHtml.includes("<base ")) {
        renderedHtml = renderedHtml.replace("<head>", `<head>\n  <base href="${cdnBase}" />`);
      }

      // ── Inject Open Graph + Twitter Card meta tags ────────────────────────
      renderedHtml = this._injectOpenGraph(renderedHtml, order, variables);

      // ── Inject window.HN_PHOTOS + window.HN_META for template JS ─────────
      const photoUrls = publicPhotos.map(p => p.public_url);
      const hnData = [
        `<script>`,
        `window.HN_PHOTOS = ${JSON.stringify(photoUrls)};`,
        `window.HN_META = ${JSON.stringify({
          websiteId:   order.website_id,
          productType: order.product_type,
          fromName:    order.from_name,
          toName:      order.to_name,
          shareUrl,
          photoCount:  publicPhotos.length,
          hasVideo:    !!publicVideo,
        })};`,
        `</script>`,
      ].join("\n");
      renderedHtml = renderedHtml.replace("</head>", `${hnData}\n</head>`);

      // ── Prepend theme CSS variables to style.css ──────────────────────────
      renderedCss = `${themeCss}\n\n${renderedCss}`;

      // ── Build site meta files ─────────────────────────────────────────────
      const manifest = {
        name:             `HeartNote for ${order.to_name}`,
        short_name:       "HeartNote",
        start_url:        "./index.html",
        display:          "standalone",
        background_color: config.theme.primary_color,
        theme_color:      config.theme.accent_color,
      };
      const robotsTxt = "User-agent: *\nAllow: /";
      const sitemapXml = [
        `<?xml version="1.0" encoding="UTF-8"?>`,
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
        `  <url><loc>${shareUrl}</loc></url>`,
        `</urlset>`,
      ].join("\n");

      // ── Upload all files to Supabase ──────────────────────────────────────
      const bucket = env.SUPABASE_SITES_BUCKET;
      const prefix = `sites/${order.website_id}`;

      await Promise.all([
        uploadTextFile(bucket, `${prefix}/index.html`,   renderedHtml, "text/html"),
        uploadTextFile(bucket, `${prefix}/style.css`,    renderedCss,  "text/css"),
        uploadTextFile(bucket, `${prefix}/script.js`,    renderedJs,   "application/javascript"),
        uploadTextFile(bucket, `${prefix}/config.json`,  JSON.stringify(config, null, 2), "application/json"),
        uploadTextFile(bucket, `${prefix}/manifest.json`,JSON.stringify(manifest, null, 2), "application/json"),
        uploadTextFile(bucket, `${prefix}/robots.txt`,   robotsTxt,    "text/plain"),
        uploadTextFile(bucket, `${prefix}/sitemap.xml`,  sitemapXml,   "application/xml"),
      ]);

      const publicUrl = shareUrl;

      // ── Record in DB and mark live ────────────────────────────────────────
      await createWebsiteRecord({
        order_id:     orderId,
        website_id:   order.website_id,
        storage_path: `${prefix}/index.html`,
        public_url:   publicUrl,
      });

      await updateOrderStatus(orderId, "live");

      console.log(`[GeneratorService] ✓ Generated live website: ${publicUrl}`);
      return { websiteId: order.website_id, publicUrl };

    } catch (err) {
      console.error(`[GeneratorService] Generation failed for order ${orderId}:`, err.message);
      // Mark as generation_failed (distinct from payment_failed) so admin can retry
      await updateOrderStatus(orderId, "generation_failed").catch(() => {});
      throw err;
    }
  }

  // ── Private Helpers ──────────────────────────────────────────────────────────

  /**
   * Injects Open Graph and Twitter Card meta tags.
   * Replaces {{og_tags}} placeholder if present, otherwise prepends to <head>.
   */
  _injectOpenGraph(html, order, variables) {
    const title = this._ogTitle(order);
    const description = order.custom_message
      ? order.custom_message.slice(0, 160)
      : `A special message from ${order.from_name} to ${order.to_name}`;
    const ogImage  = variables.photo_1 || "";
    const shareUrl = variables.share_url || "";

    const tags = [
      `<!-- Open Graph — rich previews on WhatsApp, Telegram, iMessage -->`,
      `<meta property="og:type"        content="website" />`,
      `<meta property="og:url"         content="${escAttr(shareUrl)}" />`,
      `<meta property="og:title"       content="${escAttr(title)}" />`,
      `<meta property="og:description" content="${escAttr(description)}" />`,
      ogImage ? `<meta property="og:image" content="${escAttr(ogImage)}" />` : "",
      `<meta name="twitter:card"        content="summary_large_image" />`,
      `<meta name="twitter:title"       content="${escAttr(title)}" />`,
      `<meta name="twitter:description" content="${escAttr(description)}" />`,
      ogImage ? `<meta name="twitter:image" content="${escAttr(ogImage)}" />` : "",
    ].filter(Boolean).join("\n  ");

    if (html.includes("{{og_tags}}")) {
      return html.replace("{{og_tags}}", tags);
    }
    return html.replace("<head>", `<head>\n  ${tags}`);
  }

  _ogTitle(order) {
    const map = {
      sorry:       `${order.from_name} has a heartfelt apology for ${order.to_name}`,
      birthday:    `Happy Birthday, ${order.to_name}! 🎂`,
      anniversary: `Happy Anniversary, ${order.to_name}! 💕`,
    };
    return map[order.product_type] || `A special HeartNote for ${order.to_name}`;
  }
}

// ── Utilities ──────────────────────────────────────────────────────────────────

function esc(str) {
  return String(str)
    .replace(/&/g,  "&amp;")
    .replace(/</g,  "&lt;")
    .replace(/>/g,  "&gt;")
    .replace(/"/g,  "&quot;")
    .replace(/'/g,  "&#39;");
}

function escAttr(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatDate(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      year: "numeric", month: "long", day: "numeric",
    });
  } catch (_) {
    return iso;
  }
}
