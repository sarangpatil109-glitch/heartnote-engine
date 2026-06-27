/**
 * storage.service.js
 * HeartNote Storage Service — Supabase Storage wrapper.
 *
 * Wraps Supabase Storage operations needed by the generation pipeline.
 *
 * Buckets:
 *   heartnote-uploads  (private) — raw customer uploads from customer-form.html
 *   heartnote-sites    (public)  — generated website files served to recipients
 *
 * Exported functions:
 *   copyToSites(fromPath, toPath, mimeType)
 *       Copies a file from the uploads bucket into the sites bucket at toPath.
 *       Returns { publicUrl }.
 *
 *   uploadTextFile(bucket, path, content, mimeType)
 *       Uploads a text string (HTML, CSS, JS) to the given bucket + path.
 *       Returns { publicUrl }.
 *
 * The Supabase client is shared — imported from lib/supabase.js singleton.
 */

import { supabase } from "./lib/supabase.js";

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Copies a customer-uploaded file from the private uploads bucket
 * into the public sites bucket at the given destination path.
 *
 * This is how customer photos/videos become part of the generated site.
 *
 * @param {string} fromPath  — storage path in the uploads bucket (e.g. "orders/abc/photo1.jpg")
 * @param {string} toPath    — destination path in the sites bucket  (e.g. "sites/XYZ/media/photo_1.jpg")
 * @param {string} mimeType  — MIME type for Content-Type header
 * @returns {Promise<{ publicUrl: string }>}
 */
export async function copyToSites(fromPath, toPath, mimeType) {
  // Step 1: Download from private uploads bucket
  const { data: fileData, error: downloadError } = await supabase.storage
    .from(env.SUPABASE_UPLOADS_BUCKET)
    .download(fromPath);

  if (downloadError) {
    throw new Error(
      `Storage download failed "${fromPath}": ${downloadError.message}`
    );
  }

  // Step 2: Convert Blob → ArrayBuffer for upload
  const arrayBuffer = await fileData.arrayBuffer();

  // Step 3: Upload to public sites bucket
  const { error: uploadError } = await supabase.storage
    .from(env.SUPABASE_SITES_BUCKET)
    .upload(toPath, arrayBuffer, {
      contentType: mimeType,
      upsert:      true,      // safe to re-run generation without orphaned files
    });

  if (uploadError) {
    throw new Error(
      `Storage upload failed "${toPath}": ${uploadError.message}`
    );
  }

  // Step 4: Get the public URL
  const publicUrl = getPublicUrl(env.SUPABASE_SITES_BUCKET, toPath);
  return { publicUrl };
}

/**
 * Uploads a text string (rendered HTML, CSS, or JS) directly to a storage bucket.
 *
 * @param {string} bucket   — target bucket name
 * @param {string} path     — destination path within the bucket
 * @param {string} content  — string content to upload
 * @param {string} mimeType — e.g. "text/html", "text/css", "application/javascript"
 * @returns {Promise<{ publicUrl: string }>}
 */
export async function uploadTextFile(bucket, path, content, mimeType) {
  const encoder = new TextEncoder();
  const bytes   = encoder.encode(content);

  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, bytes, {
      contentType: mimeType,
      upsert:      true,
    });

  if (error) {
    throw new Error(`Storage uploadTextFile "${path}": ${error.message}`);
  }

  const publicUrl = getPublicUrl(bucket, path);
  return { publicUrl };
}

/**
 * Uploads a customer media file (binary buffer) to the uploads bucket.
 *
 * @param {string} bucket   — target bucket name
 * @param {string} path     — destination path within the bucket
 * @param {Buffer} buffer   — buffer content to upload
 * @param {string} mimeType — MIME type for Content-Type header
 * @returns {Promise<{ publicUrl: string }>}
 */
export async function uploadBinaryFile(bucket, path, buffer, mimeType) {
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, buffer, {
      contentType: mimeType,
      upsert:      true,
    });

  if (error) {
    throw new Error(`Storage uploadBinaryFile "${path}": ${error.message}`);
  }

  const publicUrl = getPublicUrl(bucket, path);
  return { publicUrl };
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

/**
 * Returns the permanent public URL for a file in a public Supabase Storage bucket.
 * Uses the Supabase SDK's getPublicUrl helper to build the correct CDN URL.
 *
 * @param {string} bucket
 * @param {string} path
 * @returns {string}
 */
function getPublicUrl(bucket, path) {
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}
