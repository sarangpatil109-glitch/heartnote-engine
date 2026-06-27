/**
 * customer.route.js
 * HeartNote Customer Portal Router
 *
 * V1 Fixes:
 *  - Customer registry migrated from JSON file to Supabase `customer_profiles` table
 *    → eliminates read-modify-write race conditions under concurrent requests
 *  - File extensions now derived from MIME type map (not originalname) — no path traversal
 *  - Media regeneration uses safe MIME extension map
 */

import express from "express";
import multer  from "multer";
import { supabase }              from "./lib/supabase.js";
import env                       from "./config/env.js";
import { GeneratorService }      from "./studio/GeneratorService.js";
import { AiPersonalizationService } from "./studio/ai/AiPersonalizationService.js";
import { getOrderById, getMediaFilesByOrderId, createMediaFiles } from "./db.service.js";
import { uploadBinaryFile }      from "./storage.service.js";

const router = express.Router();



const aiPersonalizationService = new AiPersonalizationService();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

const uploadFields = upload.fields([
  { name: "photos", maxCount: 10 },
  { name: "videos", maxCount: 1  },
]);

// Safe MIME → extension map (no user-supplied extensions allowed)
const MIME_TO_EXT = {
  "image/jpeg":      "jpg",
  "image/png":       "png",
  "image/webp":      "webp",
  "image/heic":      "heic",
  "video/mp4":       "mp4",
  "video/quicktime": "mov",
  "video/x-msvideo": "avi",
};
function safeExt(mimetype) {
  return MIME_TO_EXT[mimetype] || "bin";
}

const generatorService = new GeneratorService();

// ── Customer Registry helpers (Supabase-backed, race-condition-free) ───────────

/**
 * Upserts a customer profile and links the given orderId.
 * Uses Supabase's upsert on email so concurrent calls are safe.
 */
async function registerCustomerOrder(email, orderId, name, phone) {
  const cleanEmail = email.toLowerCase().trim();

  // 1. Upsert the customer profile row (idempotent on email)
  const { error: profileErr } = await supabase
    .from("customer_profiles")
    .upsert(
      { email: cleanEmail, name: name || "Customer", phone: phone || "" },
      { onConflict: "email", ignoreDuplicates: false }
    );

  if (profileErr) {
    // Non-fatal if table doesn't exist yet — fall through gracefully
    console.warn("[Customer] customer_profiles upsert failed:", profileErr.message);
    return;
  }

  // 2. Upsert the link between customer and order (idempotent on email+order_id)
  const { error: linkErr } = await supabase
    .from("customer_orders")
    .upsert(
      { email: cleanEmail, order_id: orderId },
      { onConflict: "email,order_id", ignoreDuplicates: true }
    );

  if (linkErr) {
    console.warn("[Customer] customer_orders upsert failed:", linkErr.message);
  }
}

/**
 * Returns the customer profile and all linked order IDs for the given email.
 */
async function getCustomerData(email) {
  const cleanEmail = email.toLowerCase().trim();

  const { data: profile } = await supabase
    .from("customer_profiles")
    .select("*")
    .eq("email", cleanEmail)
    .single();

  if (!profile) return { customer: null, orderIds: [] };

  const { data: links } = await supabase
    .from("customer_orders")
    .select("order_id")
    .eq("email", cleanEmail);

  return {
    customer: profile,
    orderIds: (links || []).map(l => l.order_id),
  };
}

// ─── POST /api/customer/register ────────────────────────────────────────────
router.post("/register", async (req, res, next) => {
  try {
    const { email, orderId, phone, name } = req.body;
    if (!email || !orderId) {
      return res.status(400).json({ success: false, message: "Email and orderId are required." });
    }

    await registerCustomerOrder(email, orderId, name, phone);
    return res.status(200).json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/customer/orders/:email ────────────────────────────────────────
router.get("/orders/:email", async (req, res, next) => {
  try {
    const { email } = req.params;
    const { customer, orderIds } = await getCustomerData(email);

    if (!customer) {
      return res.status(200).json({ customer: null, orders: [] });
    }

    if (orderIds.length === 0) {
      return res.status(200).json({ customer, orders: [] });
    }

    const { data: orders, error } = await supabase
      .from("orders")
      .select("*")
      .in("id", orderIds)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return res.status(200).json({ customer, orders });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/customer/website/:orderId ─────────────────────────────────────
router.get("/website/:orderId", async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const order = await getOrderById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    const media     = await getMediaFilesByOrderId(orderId);
    const mappedMedia = media.map(m => ({
      ...m,
      public_url: `${env.SUPABASE_URL}/storage/v1/object/public/${env.SUPABASE_UPLOADS_BUCKET}/${m.storage_path}`,
    }));
    return res.status(200).json({ order, media: mappedMedia });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/customer/website/update/:orderId ──────────────────────────────
router.post("/website/update/:orderId", uploadFields, async (req, res, next) => {
  try {
    const { orderId }                    = req.params;
    const { custom_message, event_date } = req.body;

    const order = await getOrderById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    // 1. Update text fields
    const { error: updateErr } = await supabase
      .from("orders")
      .update({
        custom_message: custom_message || order.custom_message,
        event_date:     event_date     || order.event_date,
        updated_at:     new Date().toISOString(),
      })
      .eq("id", orderId);

    if (updateErr) throw updateErr;

    // 2. Replace media if uploaded
    const mediaFiles = [];
    const bucket     = env.SUPABASE_UPLOADS_BUCKET;

    if (req.files?.photos && req.files.photos.length > 0) {
      await supabase.from("media_files").delete().eq("order_id", orderId).eq("file_type", "photo");

      for (let i = 0; i < req.files.photos.length; i++) {
        const photo = req.files.photos[i];
        const path  = `orders/${orderId}/photo_${i + 1}.${safeExt(photo.mimetype)}`;
        await uploadBinaryFile(bucket, path, photo.buffer, photo.mimetype);
        mediaFiles.push({
          order_id:     orderId,
          file_type:    "photo",
          storage_path: path,
          mime_type:    photo.mimetype,
        });
      }
    }

    if (req.files?.videos?.[0]) {
      await supabase.from("media_files").delete().eq("order_id", orderId).eq("file_type", "video");

      const video = req.files.videos[0];
      const path  = `orders/${orderId}/video_1.${safeExt(video.mimetype)}`;
      await uploadBinaryFile(bucket, path, video.buffer, video.mimetype);
      mediaFiles.push({
        order_id:     orderId,
        file_type:    "video",
        storage_path: path,
        mime_type:    video.mimetype,
      });
    }

    if (mediaFiles.length > 0) {
      await createMediaFiles(mediaFiles);
    }

    // 3. Trigger live re-generation
    const buildResult = await generatorService.generate(orderId);

    return res.status(200).json({ success: true, publicUrl: buildResult.publicUrl });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/customer/website/regenerate/:orderId ──────────────────────────
router.post("/website/regenerate/:orderId", async (req, res, next) => {
  try {
    const { orderId }  = req.params;
    const buildResult  = await generatorService.generate(orderId);
    return res.status(200).json({ success: true, publicUrl: buildResult.publicUrl });
  } catch (err) {
    next(err);
  }
});

// ─── DELETE /api/customer/website/:orderId ───────────────────────────────────
router.delete("/website/:orderId", async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { error } = await supabase
      .from("orders")
      .update({ status: "deleted", updated_at: new Date().toISOString() })
      .eq("id", orderId);

    if (error) throw error;
    return res.status(200).json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/customer/ai/generate ──────────────────────────────────────────
router.post("/ai/generate", async (req, res, next) => {
  try {
    const { category, from_name, to_name, message, language, mood } = req.body;
    if (!category) {
      return res.status(400).json({ success: false, message: "Category occasion is required." });
    }
    const result = await aiPersonalizationService.generatePersonalization(category, {
      from_name, to_name, message, language, mood,
    });
    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
