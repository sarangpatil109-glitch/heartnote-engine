/**
 * app.js
 * HeartNote Express Application Entry Point
 *
 * V1 Launch hardening:
 *  - Added compression middleware (gzip)
 *  - Added CORS headers
 *  - Added rate limiting on order + payment routes
 *  - Added Content-Security-Policy header
 *  - Added robots.txt endpoint
 *  - Added favicon.ico endpoint (SVG favicon inline)
 *  - Replaced local Supabase createClient with shared singleton
 *  - Added custom HTML 404 page
 *
 * Start the server:
 *   node -r dotenv/config app.js
 *
 * Environment:
 *   All config is validated in ./config/env.js on import.
 *   The server will not start if required env vars are missing.
 */

import express            from "express";
import compression        from "compression";
import cors               from "cors";
import rateLimit          from "express-rate-limit";

import env                           from "./config/env.js";
import { supabase }                  from "./lib/supabase.js";
import { errorHandler, createError } from "./middleware/errorHandler.js";
import paymentRouter                 from "./payment.route.js";
import orderRouter                   from "./order.route.js";
import adminRouter                   from "./admin.route.js";
import customerRouter                from "./customer.route.js";

const app = express();

// ─── Compression ──────────────────────────────────────────────────────────────
app.use(compression());

// ─── CORS ─────────────────────────────────────────────────────────────────────
app.use(cors({
  origin: env.NODE_ENV === "production"
    ? [env.BASE_URL]
    : "*",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "x-admin-key"],
}));

// ─── Security headers ─────────────────────────────────────────────────────────
app.use((req, res, next) => {
  // Content-Security-Policy — restrictive but allows Google Fonts, Supabase CDN, Cashfree
  res.setHeader("Content-Security-Policy", [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://sdk.cashfree.com https://unpkg.com https://fonts.googleapis.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://fonts.gstatic.com",
    "font-src 'self' https://fonts.gstatic.com",
    `img-src 'self' data: blob: ${env.SUPABASE_URL} https://api.qrserver.com https://images.unsplash.com`,
    `connect-src 'self' ${env.SUPABASE_URL} https://api.cashfree.com https://sandbox.cashfree.com`,
    "frame-src 'self'",
    "object-src 'none'",
  ].join("; "));
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

// ─── Rate limiting ────────────────────────────────────────────────────────────
const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max:      30,               // max 30 order attempts per IP per window
  standardHeaders: true,
  legacyHeaders:   false,
  message: { success: false, message: "Too many requests. Please try again in 15 minutes." },
});

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      20,
  standardHeaders: true,
  legacyHeaders:   false,
  message: { success: false, message: "Too many payment requests. Please try again in 15 minutes." },
});

// ─── Body parsing ─────────────────────────────────────────────────────────────
// NOTE: The webhook route uses rawBodyMiddleware (inside payment.route.js)
//       to preserve the raw body for HMAC verification.
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));

// ─── Request logging (minimal, structured) ───────────────────────────────────
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ─── robots.txt ───────────────────────────────────────────────────────────────
app.get("/robots.txt", (_req, res) => {
  res.type("text/plain").send([
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /studio.html",
    "Disallow: /customer.html",
    "Disallow: /checkout.html",
    "Disallow: /success.html",
    `Sitemap: ${env.BASE_URL}/sitemap.xml`,
  ].join("\n"));
});

// ─── favicon.ico ─────────────────────────────────────────────────────────────
// Inline SVG favicon — a heart shape using the brand coral accent color
const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <path fill="#c9645a" d="M16 28s-14-8.5-14-17a8 8 0 0116 0 8 8 0 0116 0c0 8.5-14 17-14 17z"/>
</svg>`;

app.get("/favicon.ico", (_req, res) => {
  res.type("image/svg+xml").set("Cache-Control", "public, max-age=86400").send(FAVICON_SVG);
});

app.get("/favicon.svg", (_req, res) => {
  res.type("image/svg+xml").set("Cache-Control", "public, max-age=86400").send(FAVICON_SVG);
});

// ─── Static files ─────────────────────────────────────────────────────────────
// Serve frontend pages: customer-form.html, checkout.html, success.html, etc.
// Cache static HTML pages for 5 minutes (short TTL for easy updates)
app.use(express.static(".", {
  index:    false,      // do not auto-serve index.html at /
  dotfiles: "ignore",
  extensions: ["html"], // allow /success to resolve to success.html
  setHeaders(res, filePath) {
    if (filePath.endsWith(".html")) {
      res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=3600");
    } else if (/\.(css|js|woff2?|png|jpg|webp|svg)$/.test(filePath)) {
      res.setHeader("Cache-Control", "public, max-age=604800, immutable");
    }
  }
}));

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use("/api/payment", paymentLimiter, paymentRouter);
app.use("/api/orders",  orderLimiter,   orderRouter);
app.use("/api/admin",   adminRouter);
app.use("/api/customer", customerRouter);

// ─── Website Viewer: GET /w/:websiteId ───────────────────────────────────────
/**
 * Proxies the generated index.html from Supabase Storage to the browser.
 * Serves through /w/:websiteId as the canonical shareable link.
 */
app.get("/w/:websiteId", async (req, res, next) => {
  const { websiteId } = req.params;

  // Basic slug validation — only alphanumeric + dashes allowed
  if (!/^[a-zA-Z0-9_-]{4,32}$/.test(websiteId)) {
    return next(createError("Invalid website ID.", 400, "INVALID_WEBSITE_ID"));
  }

  try {
    const storagePath = `sites/${websiteId}/index.html`;

    const { data, error } = await supabase.storage
      .from(env.SUPABASE_SITES_BUCKET)
      .download(storagePath);

    if (error || !data) {
      return next(createError("Website not found.", 404, "WEBSITE_NOT_FOUND"));
    }

    const cdnBase = `${env.SUPABASE_URL}/storage/v1/object/public/${env.SUPABASE_SITES_BUCKET}/sites/${websiteId}/`;

    let html = await data.text();

    // Inject <base href="..."> immediately after <head> if not already present
    if (!html.includes("<base ")) {
      html = html.replace("<head>", `<head>\n  <base href="${cdnBase}" />`);
    }

    res
      .status(200)
      .set("Content-Type", "text/html; charset=utf-8")
      .set("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400")
      .send(html);

  } catch (err) {
    next(err);
  }
});

// ─── Health check ─────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString(), env: env.NODE_ENV });
});

// ─── 404 handler — returns pretty HTML page ──────────────────────────────────
app.use((req, res) => {
  const is404Api = req.path.startsWith("/api/");
  if (is404Api) {
    return res.status(404).json({ success: false, message: "Route not found.", code: "NOT_FOUND" });
  }
  res.status(404).set("Content-Type", "text/html; charset=utf-8").send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex">
  <title>Page Not Found — HeartNote</title>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=Inter:wght@300;400;500&display=swap" rel="stylesheet">
  <style>
    :root { --bg:#0a0c14; --text:#ede8df; --muted:#7a7485; --accent:#c9645a; --gold:#c9a96e; }
    * { box-sizing:border-box; margin:0; padding:0; }
    body { font-family:"Inter",system-ui,sans-serif; background:var(--bg); color:var(--text);
           min-height:100vh; display:flex; align-items:center; justify-content:center; padding:2rem; text-align:center; }
    .wrap { max-width:420px; }
    .icon { font-size:4rem; margin-bottom:1.5rem; }
    h1 { font-family:"Cormorant Garamond",serif; font-size:2.25rem; font-weight:600; margin-bottom:0.75rem; }
    p { color:var(--muted); line-height:1.6; margin-bottom:2rem; }
    a { display:inline-block; padding:12px 28px; border-radius:10px;
        background:linear-gradient(135deg,var(--accent),#a84a41); color:#fff;
        font-weight:600; font-size:0.875rem; letter-spacing:0.05em; text-decoration:none; text-transform:uppercase; }
    a:hover { filter:brightness(1.08); }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="icon">💔</div>
    <h1>Page Not Found</h1>
    <p>This page doesn't exist or may have been moved. If you're looking for a HeartNote gift site, please check the link again.</p>
    <a href="/customer-form.html">Create a HeartNote</a>
  </div>
</body>
</html>`);
});

// ─── Global error handler ─────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Start server ─────────────────────────────────────────────────────────────
app.listen(env.PORT, () => {
  console.log(`[HeartNote] ✓ Server running on port ${env.PORT}`);
  console.log(`[HeartNote]   ENV:     ${env.NODE_ENV}`);
  console.log(`[HeartNote]   CF_ENV:  ${env.CF_ENV}`);
  console.log(`[HeartNote]   BASE:    ${env.BASE_URL}`);
});

export default app;
