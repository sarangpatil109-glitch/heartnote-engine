/**
 * db.service.js
 * HeartNote Database Service — Supabase PostgREST wrapper.
 *
 * All DB operations used by the generation pipeline live here.
 * No raw SQL. No ORM. Pure Supabase JS client calls.
 *
 * Tables used:
 *   orders      — customer orders (status, names, message, product_type, etc.)
 *   media_files — uploaded photos and videos linked to an order
 *   websites    — generated website records (website_id, public_url, storage_path)
 *
 * Exported functions:
 *   getOrderById(orderId)
 *   getMediaFilesByOrderId(orderId)
 *   updateOrderStatus(orderId, status)
 *   updateOrderPayment(orderId, fields)
 *   createWebsiteRecord(data)
 *
 * The Supabase client is initialised once with the service-role key
 * so it bypasses Row Level Security — required for server-side generation.
 */

import { supabase } from "./lib/supabase.js";

// ─── Orders ───────────────────────────────────────────────────────────────────

/**
 * Fetches a single order by its primary key.
 *
 * @param {string} orderId
 * @returns {Promise<object|null>} order row, or null if not found
 */
export async function getOrderById(orderId) {
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null; // row not found
    throw new Error(`DB getOrderById(${orderId}): ${error.message}`);
  }
  return data;
}

/**
 * Inserts a new order into the database.
 * 
 * @param {object} orderData
 * @returns {Promise<object>} The inserted order row
 */
export async function createOrder(orderData) {
  const { data, error } = await supabase
    .from("orders")
    .insert([orderData])
    .select()
    .single();

  if (error) {
    throw new Error(`DB createOrder: ${error.message}`);
  }
  return data;
}

/**
 * Sets order.status to the given value and stamps updated_at.
 *
 * @param {string} orderId
 * @param {string} status  — "paid" | "generated" | "live" | "failed" | "payment_failed" | "abandoned"
 */
export async function updateOrderStatus(orderId, status) {
  const { error } = await supabase
    .from("orders")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", orderId);

  if (error) {
    throw new Error(`DB updateOrderStatus(${orderId}, ${status}): ${error.message}`);
  }
}

/**
 * Updates payment-related fields on an order row.
 * Accepts a partial object — only the provided keys are written.
 *
 * Accepted keys:
 *   cf_payment_id   — Cashfree's internal payment ID
 *   payment_status  — "SUCCESS" | "FAILED" | "PENDING"
 *   payment_time    — ISO timestamp of payment completion
 *   payment_amount  — amount actually charged (may differ from order amount)
 *   website_url     — public URL of the generated site (set after generation)
 *
 * @param {string} orderId
 * @param {Partial<{ cf_payment_id, payment_status, payment_time, payment_amount, website_url }>} fields
 */
export async function updateOrderPayment(orderId, fields) {
  const { error } = await supabase
    .from("orders")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", orderId);

  if (error) {
    throw new Error(`DB updateOrderPayment(${orderId}): ${error.message}`);
  }
}

// ─── Media Files ──────────────────────────────────────────────────────────────

/**
 * Returns all media_files rows for a given order, ordered by created_at.
 *
 * Each row contains at minimum:
 *   id, order_id, file_type ("photo"|"video"), storage_path, mime_type, created_at
 *
 * @param {string} orderId
 * @returns {Promise<object[]>}
 */
export async function getMediaFilesByOrderId(orderId) {
  const { data, error } = await supabase
    .from("media_files")
    .select("*")
    .eq("order_id", orderId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`DB getMediaFilesByOrderId(${orderId}): ${error.message}`);
  }
  return data || [];
}

/**
 * Inserts one or more media file metadata rows.
 *
 * @param {object[]} mediaFiles
 * @returns {Promise<object[]>} The inserted rows
 */
export async function createMediaFiles(mediaFiles) {
  const { data, error } = await supabase
    .from("media_files")
    .insert(mediaFiles)
    .select();

  if (error) {
    throw new Error(`DB createMediaFiles: ${error.message}`);
  }
  return data || [];
}

// ─── Websites ─────────────────────────────────────────────────────────────────

/**
 * Inserts a new row into the websites table.
 *
 * Called once per order after generation succeeds.
 * Idempotent via upsert on (order_id) — safe to call if webhook fires twice.
 *
 * @param {{ order_id: string, website_id: string, storage_path: string, public_url: string }} data
 */
export async function createWebsiteRecord(data) {
  const { error } = await supabase
    .from("websites")
    .upsert(
      {
        order_id:     data.order_id,
        website_id:   data.website_id,
        storage_path: data.storage_path,
        public_url:   data.public_url,
        generated_at: new Date().toISOString(),
      },
      { onConflict: "order_id" }  // re-running generation overwrites, not duplicates
    );

  if (error) {
    throw new Error(`DB createWebsiteRecord(${data.order_id}): ${error.message}`);
  }
}
