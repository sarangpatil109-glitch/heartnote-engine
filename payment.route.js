/**
 * routes/payment.route.js
 * Cashfree Payment Routes — HeartNote SaaS
 *
 * Routes:
 *   POST /api/payment/create-order
 *     — Called by checkout.html before redirecting to Cashfree.
 *     — Validates the order, calls Cashfree Orders API, returns payment_session_id.
 *
 *   POST /api/payment/webhook
 *     — Cashfree calls this after every payment event (SUCCESS / FAILED / DROPPED).
 *     — Raw body is preserved for HMAC verification before JSON parsing.
 *     — Triggers handlePaymentSuccess → generateWebsite on SUCCESS.
 *
 * Mount in app.js:
 *   import paymentRouter from "./routes/payment.route.js";
 *   app.use("/api/payment", paymentRouter);
 *
 * IMPORTANT: the webhook route must receive the RAW body (Buffer / string) so
 * that the HMAC signature can be recomputed correctly. Express's json() middleware
 * must NOT run before this route — see rawBodyMiddleware below.
 */

import express from "express";

import {
  createCashfreeOrder,
  verifyWebhookSignature,
  handlePaymentSuccess,
  handlePaymentFailed,
  handlePaymentDropped,
  checkCashfreePaymentStatus,
} from "./payment.service.js";

import { getOrderById, getMediaFilesByOrderId } from "./db.service.js";
import { createError }  from "./middleware/errorHandler.js";
import env              from "./config/env.js";

const router = express.Router();

// ─── Middleware: preserve raw body for webhook route ─────────────────────────
/**
 * Express's built-in json() middleware replaces req.body with the parsed
 * object and discards the raw buffer needed for HMAC verification.
 * We attach the raw body as req.rawBody before json() parses it.
 *
 * Usage: apply this middleware ONLY to the webhook route.
 */
function rawBodyMiddleware(req, res, next) {
  let raw = "";
  req.setEncoding("utf8");
  req.on("data", (chunk) => { raw += chunk; });
  req.on("end", () => {
    req.rawBody = raw;
    try {
      req.body = JSON.parse(raw);
    } catch (_) {
      req.body = {};
    }
    next();
  });
}

// ─── POST /api/payment/create-order ──────────────────────────────────────────
/**
 * Request body:
 *   {
 *     order_id: string,          // HeartNote internal order ID
 *     customer: {
 *       name:  string,
 *       email: string,
 *       phone: string,           // 10-digit Indian mobile
 *     }
 *   }
 *
 * Response:
 *   {
 *     paymentSessionId: string,  // passed to Cashfree JS SDK
 *     cfOrderId:        string,  // Cashfree's own order ID (for reference)
 *   }
 */
router.post("/create-order", async (req, res, next) => {
  try {
    const { order_id, customer } = req.body;

    // ── Input validation ────────────────────────────────────────────────────
    if (!order_id || typeof order_id !== "string") {
      return next(createError("order_id is required.", 400, "MISSING_ORDER_ID"));
    }

    if (!customer?.name || !customer?.email || !customer?.phone) {
      return next(createError(
        "customer.name, customer.email and customer.phone are required.",
        400,
        "MISSING_CUSTOMER_DETAILS"
      ));
    }

    // Basic phone validation (10-digit Indian mobile)
    if (!/^[6-9]\d{9}$/.test(String(customer.phone))) {
      return next(createError(
        "customer.phone must be a valid 10-digit Indian mobile number.",
        400,
        "INVALID_PHONE"
      ));
    }

    // ── Load order to get the price ─────────────────────────────────────────
    const order = await getOrderById(order_id);
    if (!order) {
      return next(createError(`Order not found: ${order_id}`, 404, "ORDER_NOT_FOUND"));
    }

    // order.amount_inr is set when the order is created (by /api/orders)
    const amount = Number(order.amount_inr);
    if (!amount || amount <= 0) {
      return next(createError(
        "Order has no valid amount. Contact support.",
        500,
        "INVALID_ORDER_AMOUNT"
      ));
    }

    // ── Create Cashfree order ───────────────────────────────────────────────
    const result = await createCashfreeOrder(order_id, amount, customer);

    return res.status(200).json({
      paymentSessionId: result.paymentSessionId,
      cfOrderId:        result.cfOrderId,
    });

  } catch (err) {
    next(err);
  }
});

// ─── POST /api/payment/webhook ────────────────────────────────────────────────
/**
 * Cashfree webhook endpoint.
 *
 * Security:
 *   1. Verify HMAC-SHA256 signature (x-webhook-timestamp + x-webhook-signature)
 *   2. Check timestamp freshness (≤ 5 minutes)
 *   3. Guard against duplicate processing (idempotent pipeline in payment.service)
 *
 * Supported event types:
 *   PAYMENT_SUCCESS     → verify → mark paid → generate website → redirect
 *   PAYMENT_FAILED      → mark payment_failed (customer can retry)
 *   PAYMENT_USER_DROPPED→ mark abandoned
 *   (all others)        → acknowledge without action (return 200)
 *
 * Cashfree requires a 200 response within 30 s. We respond immediately after
 * signature verification and run the generator asynchronously to avoid timeouts.
 */
router.post(
  "/webhook",
  rawBodyMiddleware,  // must run BEFORE express.json() for this route
  async (req, res) => {
    const timestamp = req.headers["x-webhook-timestamp"];
    const signature = req.headers["x-webhook-signature"];
    const rawBody   = req.rawBody || "";

    // ── 1. Verify signature ───────────────────────────────────────────────────
    try {
      verifyWebhookSignature(rawBody, timestamp, signature);
    } catch (err) {
      console.warn("[Webhook] Signature verification failed:", err.message);
      return res.status(401).json({ error: err.message, code: err.code });
    }

    const event     = req.body;
    const eventType = event?.type;                 // e.g. "PAYMENT_SUCCESS"
    const orderId   = event?.data?.order?.order_id;

    console.log(`[Webhook] Event: ${eventType} | Order: ${orderId}`);

    // ── 2. Acknowledge Cashfree immediately ───────────────────────────────────
    // We must respond 200 before running the generator (which can take seconds).
    res.status(200).json({ received: true });

    // ── 3. Process event asynchronously ──────────────────────────────────────
    setImmediate(async () => {
      try {
        switch (eventType) {

          case "PAYMENT_SUCCESS":
            await handlePaymentSuccess(event);
            break;

          case "PAYMENT_FAILED":
            await handlePaymentFailed(event);
            break;

          case "PAYMENT_USER_DROPPED":
            await handlePaymentDropped(event);
            break;

          default:
            console.log(`[Webhook] Unhandled event type: ${eventType} — acknowledged.`);
        }
      } catch (err) {
        // Log only — response already sent; Cashfree will retry on HTTP errors,
        // but we've already responded 200 so retries won't re-trigger.
        // Use a dead-letter queue or admin alert for persistent failures.
        console.error(`[Webhook] Processing error for order ${orderId}:`, err.message);
      }
    });
  }
);

// ─── GET /api/payment/status/:orderId ────────────────────────────────────────
/**
 * Polled by checkout.html to check if a PENDING payment has resolved.
 * Returns the current order status and website_url (if live).
 *
 * This is a lightweight status endpoint — no Cashfree API call is made.
 * Cashfree's webhook is the authoritative source; polling is just a UI fallback.
 */
router.get("/status/:orderId", async (req, res, next) => {
  try {
    const { orderId } = req.params;

    if (!orderId) {
      return next(createError("orderId is required.", 400, "MISSING_ORDER_ID"));
    }

    let order = await getOrderById(orderId);
    if (!order) {
      return next(createError(`Order not found: ${orderId}`, 404, "ORDER_NOT_FOUND"));
    }

    // Direct Cashfree polling check for created/pending orders (e.g. localhost fallback)
    if (order.status === "created" || order.status === "pending") {
      const event = await checkCashfreePaymentStatus(orderId);
      if (event) {
        console.log(`[Status API] Order ${orderId} successful payment detected via active status polling. Triggering success flow.`);
        try {
          await handlePaymentSuccess(event);
          const freshOrder = await getOrderById(orderId);
          if (freshOrder) order = freshOrder;
        } catch (genErr) {
          console.error(`[Status API] Error running success flow for order ${orderId}:`, genErr.message);
        }
      }
    }

    let heroImage = null;
    if (order.status === "live") {
      try {
        const media = await getMediaFilesByOrderId(orderId);
        const firstPhoto = media.find(m => m.file_type === "photo");
        if (firstPhoto && order.website_id) {
          const extMap = {
            "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic"
          };
          const ext = extMap[firstPhoto.mime_type] || "jpg";
          heroImage = `${env.SUPABASE_URL}/storage/v1/object/public/${env.SUPABASE_SITES_BUCKET}/sites/${order.website_id}/media/photo_1.${ext}`;
        }
      } catch (e) {
        console.error("[Status API] Failed to fetch media for hero image", e);
      }
    }
    
    return res.status(200).json({
      orderId:       order.id,
      status:        order.status,
      websiteUrl:    order.website_url  || null,
      websiteId:     order.website_id   || null,
      productType:   order.product_type || null,
      recipientName: order.to_name      || null,
      fromName:      order.from_name    || null,
      generatedAt:   order.updated_at   || null,
      heroImage:     heroImage
    });

  } catch (err) {
    next(err);
  }
});

export default router;
