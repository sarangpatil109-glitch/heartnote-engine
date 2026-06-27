/**
 * studio/ConfigGenerator.js
 * HeartNote Dynamic Site Configuration Builder
 */

export class ConfigGenerator {
  /**
   * Generates a site-specific config.json.
   *
   * @param {object} order      — Order record from DB
   * @param {object[]} media    — Media records list (photos/videos) from DB
   * @param {object} template   — Loaded Template object (including schema and default config)
   * @returns {object} Compiled configuration object
   */
  generateConfig(order, media = [], template = {}) {
    const photos = media.filter(m => m.file_type === "photo" || m.file_type === "image");
    const videos = media.filter(m => m.file_type === "video");

    // 1. Establish defaults from template's base config.json
    const baseConfig = template.config || {};
    const schema = template.schema || {};

    // 2. Select the best cover/hero image
    let heroImage = "";
    if (photos.length > 0) {
      // Pick the first photo as the cover photo
      heroImage = photos[0].public_url || "";
    } else {
      // Fallback placeholder pattern
      heroImage = "https://images.unsplash.com/photo-1518199266791-5375a83190b7?q=80&w=800";
    }

    // 3. Automatically arrange wishes/gallery items
    const galleryItems = photos.map((p, idx) => ({
      url: p.public_url,
      caption: `Memory #${idx + 1}`,
      aspect_ratio: "1:1"
    }));

    // 4. Section visibility auto-detection
    const sectionsVisibility = { ...baseConfig.sections_visibility };
    
    // Disable sections if they require media and none was provided
    if (photos.length === 0) {
      sectionsVisibility.gallery = false;
      sectionsVisibility.mosaic = false;
    }
    if (videos.length === 0) {
      sectionsVisibility.video = false;
      sectionsVisibility.videos = false;
    }

    // 5. Select default music track
    const selectedMusic = baseConfig.music_url || schema.default_music || "";

    // 6. Merge theme styles (fonts, colors, etc.)
    const themeSettings = {
      font: baseConfig.theme?.font || schema.theme?.fonts?.[0] || "Inter",
      primary_color: baseConfig.theme?.primary_color || schema.theme?.colors?.background || "#0a0c14",
      secondary_color: baseConfig.theme?.secondary_color || schema.theme?.colors?.surface || "#111422",
      accent_color: baseConfig.theme?.accent_color || schema.theme?.colors?.accent || "#c9645a"
    };

    // 7. Compile final config.json payload
    return {
      from_name: order.from_name || baseConfig.from_name || "Someone",
      to_name: order.to_name || baseConfig.to_name || "Someone Special",
      message: order.custom_message || baseConfig.message || "",
      event_date: order.event_date || baseConfig.event_date || "",
      hero_image: heroImage,
      gallery: galleryItems,
      music_url: selectedMusic,
      has_video: videos.length > 0,
      video_url: videos[0]?.public_url || "",
      theme: themeSettings,
      sections_visibility: sectionsVisibility
    };
  }
}
