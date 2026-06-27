import dotenv from "dotenv";

dotenv.config();
/**
 * config/env.js
 * Validated environment configuration for HeartNote.
 *
 * All process.env values are read once at startup and validated.
 * The app exits immediately if a required variable is missing —
 * fail-fast is safer than a runtime crash 10 requests later.
 *
 * Required variables (.env):
 *   SUPABASE_URL              — Supabase project URL
 *   SUPABASE_SERVICE_KEY      — Supabase service-role key (not anon)
 *   SUPABASE_UPLOADS_BUCKET   — Private uploads bucket name (e.g. "heartnote-uploads")
 *   SUPABASE_SITES_BUCKET     — Public sites bucket name  (e.g. "heartnote-sites")
 *   CF_APP_ID                 — Cashfree app ID
 *   CF_SECRET_KEY             — Cashfree secret key
 *   BASE_URL                  — Public base URL (e.g. "https://heartnote.in")
 *
 * Optional variables:
 *   PORT                      — HTTP server port (default 3000)
 *   CF_ENV                    — "sandbox" | "production" (default "sandbox")
 *   NODE_ENV                  — "development" | "production" (default "development")
 */

const REQUIRED = [
  "SUPABASE_URL",
  "SUPABASE_SERVICE_KEY",
  "SUPABASE_UPLOADS_BUCKET",
  "SUPABASE_SITES_BUCKET",
  "CF_APP_ID",
  "CF_SECRET_KEY",
  "BASE_URL",
];

// Validate on module load
const missing = REQUIRED.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(
    `[Config] ✗ Missing required environment variables:\n  ${missing.join("\n  ")}`
  );
  console.error("[Config] Create a .env file or set these in your deployment environment.");
  process.exit(1);
}

const rawSupabaseUrl = process.env.SUPABASE_URL || "";
const sanitizedSupabaseUrl = rawSupabaseUrl.replace(/\/rest\/v1\/?$/, "");

const env = Object.freeze({
  // Supabase
  SUPABASE_URL:            sanitizedSupabaseUrl,
  SUPABASE_SERVICE_KEY:    process.env.SUPABASE_SERVICE_KEY,
  SUPABASE_UPLOADS_BUCKET: process.env.SUPABASE_UPLOADS_BUCKET,
  SUPABASE_SITES_BUCKET:   process.env.SUPABASE_SITES_BUCKET,

  // Cashfree
  CF_APP_ID:    process.env.CF_APP_ID,
  CF_SECRET_KEY: process.env.CF_SECRET_KEY,
  CF_ENV:        process.env.CF_ENV || "sandbox",

  // Server
  BASE_URL: process.env.BASE_URL,
  PORT:     Number(process.env.PORT) || 3000,
  NODE_ENV: process.env.NODE_ENV || "development",
});

export default env;
