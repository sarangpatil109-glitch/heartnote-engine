/**
 * services/payment.service.js
 * Cashfree Payment Integration — HeartNote SaaS
 *
 * Responsibilities:
 *   1. createCashfreeOrder  — POST to Cashfree Orders API, return payment_session_id
 *   2. verifyWebhookSignature — validate HMAC-SHA256 from Cashfree webhook headers
 *   3. recordPayment         — write cf_payment_id, payment_status, payment_time to DB
 *   4. handlePaymentSuccess  — orchestrate: mark paid → generate website → save URL
 *
 * Dependencies (all existing, untouched):
 *   - db.service.js        → getOrderById, updateOrderStatus, updateOrderPayment
 *   - generator.service.js → generateWebsite
 *   - config/env.js        → CF_APP_ID, CF_SECRET_KEY, CF_ENV, BASE_URL
 *
 * Cashfree API version: 2023-08-01
 * Docs: https://docs.cashfree.com/reference/pg-new-apis-endpoint
 */

import crypto from "crypto";

import {
  getOrderById,
  updateOrderStatus,
  updateOrderPayment,
} from "./db.service.js";

import { generateWebsite } from "./generator.service.js";
import { createError }     from "./middleware/errorHandler.js";
import env                 from "./config/env.js";

// ─── Cashfree config ──────────────────────────────────────────────────────────

const CF_API_VERSION = "2023-08-01";

/** Base URL switches between sandbox and production based on CF_ENV */
function cfBaseUrl() {
  return env.CF_ENV === "production"
    ? "https://api.cashfree.com/pg"
    : "https://sandbox.cashfree.com/pg";
}

/** Standard headers sent on every Cashfree API call */
function cfHeaders() {
  return {
    "Content-Type":    "application/json",
    "x-api-version":   CF_API_VERSION,
    "x-client-id":     env.CF_APP_ID,
    "x-client-secret": env.CF_SECRET_KEY,
  };
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Creates a Cashfree payment order for a HeartNote order.
 *
 * Called by: POST /api/payment/create-order
 *
 * @param {string} orderId  — HeartNote internal order ID (used as cf_order_id)
 * @param {number} amount   — Order amount in INR (e.g. 499)
 * @param {object} customer — { name, email, phone }
 * @returns {Promise<{ paymentSessionId: string, cfOrderId: string }>}
 */
export async function createCashfreeOrder(orderId, amount, customer) {
  // Guard: load order and ensure it's in a payable state
  const order = await getOrderById(orderId);
  if (!order) {
    throw createError(`Order not found: ${orderId}`, 404, "ORDER_NOT_FOUND");
  }
  if (order.status === "live") {
    throw createError(
      "This order has already been paid and generated.",
      409,
      "ORDER_ALREADY_LIVE"
    );
  }
  if (!["pending", "created"].includes(order.status)) {
    throw createError(
      `Order cannot be paid in status "${order.status}".`,
      400,
      "INVALID_ORDER_STATUS"
    );
  }

  const payload = {
    order_id:       orderId,           // Cashfree uses this as the idempotency key
    order_amount:   amount,
    order_currency: "INR",
    customer_details: {
      customer_id:    orderId,         // reuse order ID — unique per customer session
      customer_name:  customer.name,
      customer_email: customer.email,
      customer_phone: customer.phone,
    },
    order_meta: {
      return_url: `${env.BASE_URL}/checkout?order_id={order_id}&order_token=cf_token`,
      notify_url: `${env.BASE_URL}/api/payment/webhook`,
    },
    order_tags: {
      product_type: order.product_type || "",
      template_id:  order.template_id  || "",
    },
  };

  const res = await fetch(`${cfBaseUrl()}/orders`, {
    method:  "POST",
    headers: cfHeaders(),
    body:    JSON.stringify(payload),
  });

  const data = await res.json();

  if (!res.ok) {
    console.error("[Payment] Cashfree create-order error:", data);
    throw createError(
      data?.message || "Failed to create Cashfree order.",
      res.status,
      "CF_ORDER_CREATE_FAILED"
    );
  }

  console.log(`[Payment] Cashfree order created: ${data.cf_order_id}`);

  return {
    paymentSessionId: data.payment_session_id,
    cfOrderId:        data.cf_order_id,
  };
}

/**
 * Verifies the HMAC-SHA256 signature on an incoming Cashfree webhook.
 *
 * Cashfree signs: timestamp + rawBody  (UTF-8 bytes)
 * Header names:   x-webhook-timestamp, x-webhook-signature
 *
 * @param {string} rawBody   — raw request body string (before JSON.parse)
 * @param {string} timestamp — from x-webhook-timestamp header
 * @param {string} signature — from x-webhook-signature header
 * @throws createError 401 if signature is invalid or timestamp is stale
 */
export function verifyWebhookSignature(rawBody, timestamp, signature) {
  if (!timestamp || !signature) {
    throw createError("Missing webhook signature headers.", 401, "MISSING_SIGNATURE");
  }

  // Reject webhooks older than 5 minutes to prevent replay attacks
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - Number(timestamp)) > 300) {
    throw createError("Webhook timestamp is stale.", 401, "STALE_TIMESTAMP");
  }

  const message = timestamp + rawBody;
  const expected = crypto
    .createHmac("sha256", env.CF_SECRET_KEY)
    .update(message, "utf8")
    .digest("base64");

  // Constant-time comparison to prevent timing attacks
  if (!crypto.timingSafeEqual(
    Buffer.from(expected,  "base64"),
    Buffer.from(signature, "base64")
  )) {
    throw createError("Webhook signature mismatch.", 401, "INVALID_SIGNATURE");
  }
}

/**
 * Handles a verified PAYMENT_SUCCESS webhook event.
 *
 * Pipeline:
 *   1. Load order and guard against duplicate processing
 *   2. Record payment data on the order row (cf_payment_id, payment_time, etc.)
 *   3. Mark order status → "paid"
 *   4. Trigger generateWebsite() — existing generator, untouched
 *   5. Store the returned publicUrl on the order row
 *
 * Idempotent: if order is already "live", generateWebsite() returns early.
 *
 * @param {object} event — parsed Cashfree webhook payload (data.order + data.payment)
 * @returns {Promise<{ websiteId: string, publicUrl: string }>}
 */
export async function handlePaymentSuccess(event) {
  const cfOrder   = event?.data?.order;
  const cfPayment = event?.data?.payment;

  const orderId        = cfOrder?.order_id;
  const cfPaymentId    = cfPayment?.cf_payment_id;
  const paymentStatus  = cfPayment?.payment_status;   // "SUCCESS"
  const paymentTime    = cfPayment?.payment_completion_time;
  const paymentAmount  = cfPayment?.payment_amount;

  if (!orderId) {
    throw createError("Webhook payload missing order_id.", 400, "MISSING_ORDER_ID");
  }

  console.log(`[Payment] SUCCESS webhook for order: ${orderId}, cf_payment_id: ${cfPaymentId}`);

  // ── 1. Load order ─────────────────────────────────────────────────────────
  const order = await getOrderById(orderId);
  if (!order) {
    throw createError(`Order not found: ${orderId}`, 404, "ORDER_NOT_FOUND");
  }

  // ── 2. Idempotency guard ──────────────────────────────────────────────────
  if (order.status === "live") {
    console.log(`[Payment] Order ${orderId} already live — skipping duplicate webhook.`);
    return { websiteId: order.website_id, publicUrl: buildPublicUrl(order.website_id) };
  }

  // ── 3. Record payment fields on order row ─────────────────────────────────
  await updateOrderPayment(orderId, {
    cf_payment_id:   String(cfPaymentId),
    payment_status:  paymentStatus,
    payment_time:    paymentTime  || new Date().toISOString(),
    payment_amount:  paymentAmount,
  });

  // ── 4. Mark order paid ───────────────────────────────────────────────────
  await updateOrderStatus(orderId, "paid");

  // ── 5. Trigger generator (existing, untouched) ───────────────────────────
  let result;
  try {
    result = await generateWebsite(orderId);
  } catch (err) {
    // Generator failure: order is already marked paid, so it can be retried
    // by admin / retry worker without re-charging the customer.
    // Mark as generation_failed so admin can identify and retry these orders.
    console.error(`[Payment] Generator failed for order ${orderId}:`, err.message);
    try {
      const { updateOrderStatus } = await import("./db.service.js");
      await updateOrderStatus(orderId, "generation_failed");
    } catch (statusErr) {
      console.error(`[Payment] Could not mark generation_failed for ${orderId}:`, statusErr.message);
    }
    throw createError(
      `Payment recorded but site generation failed: ${err.message}`,
      500,
      "GENERATOR_FAILED"
    );
  }

  // ── 6. Store website URL on order row ────────────────────────────────────
  // updateOrderPayment is reused here with just the website_url field.
  await updateOrderPayment(orderId, { website_url: result.publicUrl }).catch((err) => {
    // Non-fatal — the site is live; URL can be reconstructed from website_id
    console.warn(`[Payment] Could not store website_url for ${orderId}:`, err.message);
  });

  console.log(`[Payment] ✓ Order ${orderId} → live at ${result.publicUrl}`);
  return result;
}

/**
 * Handles PAYMENT_FAILED webhook — marks order status "payment_failed".
 * Customer can retry payment without losing their form data.
 *
 * @param {object} event — parsed Cashfree webhook payload
 */
export async function handlePaymentFailed(event) {
  const orderId     = event?.data?.order?.order_id;
  const cfPaymentId = event?.data?.payment?.cf_payment_id;

  if (!orderId) return;

  console.warn(`[Payment] FAILED webhook for order: ${orderId}, cf_payment_id: ${cfPaymentId}`);

  await updateOrderPayment(orderId, {
    cf_payment_id:  String(cfPaymentId || ""),
    payment_status: "FAILED",
    payment_time:   new Date().toISOString(),
  }).catch(() => {});

  await updateOrderStatus(orderId, "payment_failed").catch(() => {});
}

/**
 * Handles PAYMENT_USER_DROPPED — user abandoned checkout.
 * Marks order "abandoned" so it can be retried later.
 *
 * @param {object} event
 */
export async function handlePaymentDropped(event) {
  const orderId = event?.data?.order?.order_id;
  if (!orderId) return;

  console.log(`[Payment] USER_DROPPED for order: ${orderId}`);
  await updateOrderStatus(orderId, "abandoned").catch(() => {});
}

/**
 * Checks Cashfree for payments on a given order.
 * Returns formatted event if a successful payment is found.
 *
 * @param {string} orderId
 * @returns {Promise<object|null>}
 */
export async function checkCashfreePaymentStatus(orderId) {
  try {
    const res = await fetch(`${cfBaseUrl()}/orders/${orderId}/payments`, {
      method:  "GET",
      headers: cfHeaders(),
    });

    if (!res.ok) {
      console.warn(`[Payment] checkCashfreePaymentStatus got HTTP ${res.status}`);
      return null;
    }

    const payments = await res.json();
    if (!Array.isArray(payments)) return null;

    const successPayment = payments.find(
      (p) => p.payment_status === "SUCCESS"
    );

    if (successPayment) {
      return {
        data: {
          order: { order_id: orderId },
          payment: {
            cf_payment_id:           successPayment.cf_payment_id,
            payment_status:          successPayment.payment_status,
            payment_completion_time: successPayment.payment_time,
            payment_amount:          successPayment.payment_amount,
          }
        }
      };
    }
  } catch (err) {
    console.error("[Payment] checkCashfreePaymentStatus error:", err.message);
  }
  return null;
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function buildPublicUrl(websiteId) {
  return `${env.BASE_URL}/w/${websiteId}`;
}
