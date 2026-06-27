/**
 * services/media.service.js
 * Media Injection Engine — the single source of truth for building
 * gallery and video HTML from customer-uploaded files.
 *
 * Responsibilities:
 *   - Receive public-URL media arrays (photos, videos)
 *   - Detect media presence and counts
 *   - Build semantic gallery HTML dynamically (no hardcoded photo counts)
 *   - Build video section HTML
 *   - Return inject-ready HTML strings for the generator
 *
 * The generator calls this module. No other service should build media HTML.
 *
 * Gallery layout is driven by theme.json `gallery_layout` field:
 *   "grid"     — CSS grid, all photos visible at once (sorry template)
 *   "carousel" — horizontal scroll with dots (birthday template)
 *   "mosaic"   — first photo hero + rest in masonry grid (anniversary template)
 */

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Builds the complete gallery HTML block from an array of public photo objects.
 * Returns an empty string if there are no photos.
 *
 * @param {object[]} photos      - Public media objects: { public_url, mime_type, ... }
 * @param {string}   layout      - "grid" | "carousel" | "mosaic"
 * @param {string}   recipientName - For alt text
 * @returns {string} Ready-to-inject HTML
 */
export function buildGalleryHtml(photos, layout, recipientName) {
  if (!photos || photos.length === 0) return "";

  switch (layout) {
    case "carousel": return buildCarouselGallery(photos, recipientName);
    case "mosaic":   return buildMosaicGallery(photos, recipientName);
    case "grid":
    default:         return buildGridGallery(photos, recipientName);
  }
}

/**
 * Builds the video section HTML.
 * Returns an empty string if there is no video, so the template placeholder
 * collapses to nothing cleanly.
 *
 * @param {object|null} video       - Public media object or null
 * @param {string}      senderName  - For aria-label
 * @param {string}      label       - Section label text from theme config
 * @returns {string}
 */
export function buildVideoHtml(video, senderName, label = "A personal video message") {
  if (!video || !video.public_url) return "";

  return `
<section class="video-section" aria-label="Video message">
  <div class="video-section__inner">
    <p class="video-section__label">${escapeHtml(label)}</p>
    <video
      class="video-player"
      controls
      playsinline
      preload="metadata"
      aria-label="Video message from ${escapeHtml(senderName)}"
    >
      <source src="${video.public_url}" type="${escapeAttr(video.mime_type || "video/mp4")}" />
      Your browser does not support video playback.
    </video>
  </div>
</section>`.trim();
}

/**
 * Returns metadata about the media set — used for variable injection.
 * @param {object[]} photos
 * @param {object|null} video
 * @returns {{ photoCount: number, hasVideo: boolean, firstPhotoUrl: string }}
 */
export function getMediaMeta(photos, video) {
  return {
    photoCount:    photos.length,
    hasVideo:      !!video?.public_url,
    firstPhotoUrl: photos[0]?.public_url || "",
  };
}

// ─── Gallery Layout Builders ──────────────────────────────────────────────────

/**
 * CSS grid gallery — all photos visible at once.
 * Used by: sorry/template-1
 * The CSS uses data-photos attribute to drive responsive grid layout rules.
 */
function buildGridGallery(photos, recipientName) {
  const items = photos.map((photo, i) =>
    `    <div class="gallery__item">
      <img
        src="${photo.public_url}"
        alt="${escapeAttr(recipientName)} — memory ${i + 1}"
        loading="${i === 0 ? "eager" : "lazy"}"
        decoding="async"
      />
    </div>`
  ).join("\n");

  return `
<section class="gallery" data-photos="${photos.length}" aria-label="Photo memories">
  <div class="gallery__grid">
${items}
  </div>
</section>`.trim();
}

/**
 * Horizontal carousel gallery with dot navigation.
 * Used by: birthday/template-1
 * JS reads window.HN_PHOTOS to build items at runtime — this HTML is the container.
 * We also render <noscript> img tags so photos appear without JS.
 */
function buildCarouselGallery(photos, recipientName) {
  // Container for JS-built carousel, plus noscript fallback
  const noscriptItems = photos.map((photo, i) =>
    `      <img src="${photo.public_url}" alt="${escapeAttr(recipientName)} — photo ${i + 1}" loading="${i === 0 ? "eager" : "lazy"}" />`
  ).join("\n");

  return `
<section class="gallery" data-photos="${photos.length}" aria-label="Photo memories">
  <div class="gallery__track" id="gallery-track">
    <!-- Built dynamically by script.js using window.HN_PHOTOS -->
  </div>
  <div class="gallery__dots" id="gallery-dots" aria-label="Gallery navigation" role="tablist"></div>
  <noscript>
${noscriptItems}
  </noscript>
</section>`.trim();
}

/**
 * Mosaic gallery — first photo is the hero, rest form a CSS masonry grid.
 * Used by: anniversary/template-1
 * JS (script.js) builds the mosaic from window.HN_PHOTOS[1..n].
 * We render the hero image directly in HTML for fast LCP.
 */
function buildMosaicGallery(photos, recipientName) {
  const heroPhoto  = photos[0];
  const mosaicCount = photos.length;

  const heroHtml = heroPhoto ? `
<section class="hero-photo" aria-label="Featured photo">
  <div class="hero-photo__frame">
    <img
      src="${heroPhoto.public_url}"
      alt="${escapeAttr(recipientName)}"
      class="hero-photo__img"
      id="hero-photo-img"
      loading="eager"
    />
    <div class="hero-photo__overlay">
      <p class="hero-photo__caption">Us.</p>
    </div>
  </div>
</section>` : "";

  const mosaicHtml = mosaicCount > 1 ? `
<section class="mosaic" data-photos="${mosaicCount}" aria-label="Photo memories">
  <div class="mosaic__grid" id="mosaic-grid">
    <!-- Built dynamically by script.js using window.HN_PHOTOS[1..n] -->
  </div>
</section>` : "";

  return (heroHtml + mosaicHtml).trim();
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function escapeHtml(str) {
  return String(str)
    .replace(/&/g,  "&amp;")
    .replace(/</g,  "&lt;")
    .replace(/>/g,  "&gt;")
    .replace(/"/g,  "&quot;")
    .replace(/'/g,  "&#39;");
}

function escapeAttr(str) {
  return String(str)
    .replace(/&/g,  "&amp;")
    .replace(/"/g,  "&quot;")
    .replace(/</g,  "&lt;")
    .replace(/>/g,  "&gt;");
}
