/**
 * order.route.js
 * Order Creation Route for HeartNote.
 *
 * Responsibilities:
 *   - Parse multipart/form-data with multer (in-memory storage).
 *   - Validate form fields (From Name, To Name, Product Type, Message, Occasion, files).
 *   - Resolve product pricing and template mappings.
 *   - Generate unique Order ID, Website ID, and created_at timestamps.
 *   - Insert Order into Supabase database.
 *   - Upload photos and videos to the Supabase uploads bucket.
 *   - Insert media files metadata into Supabase.
 *   - Return JSON with success, order_id, amount, and checkout_url.
 */

import express from "express";
import crypto from "crypto";
import multer from "multer";
import { createOrder, createMediaFiles } from "./db.service.js";
import { uploadBinaryFile } from "./storage.service.js";
import { createError } from "./middleware/errorHandler.js";
import env from "./config/env.js";

const router = express.Router();

// Configure Multer for memory storage with a 50MB file size limit
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024,
  },
});

// Configure expected form fields for photos (1-10) and video (0-1)
const uploadFields = upload.fields([
  { name: "photos", maxCount: 10 },
  { name: "videos", maxCount: 1 },
]);

// Product price and template mapping config
const PRODUCT_CONFIG = {
  sorry:       { template: "sorry",       price: 999,  themeName: "Midnight Apology" },
  birthday:    { template: "birthday",    price: 1499, themeName: "Golden Celebration" },
  anniversary: { template: "anniversary", price: 1999, themeName: "Forever Story" },
  love:        { template: "anniversary", price: 1999, themeName: "Forever Story" },
  thankyou:    { template: "sorry",       price: 999,  themeName: "Midnight Apology" },
};

router.post("/", uploadFields, async (req, res, next) => {
  try {
    const {
      from_name,
      to_name,
      custom_message,
      event_date,
      product_type,
      template_id,
      email,
      phone,
    } = req.body;

    // 1. Validate Text Fields
    if (!from_name || !from_name.trim()) {
      return next(createError("From Name is required.", 400, "MISSING_FROM_NAME"));
    }
    if (!to_name || !to_name.trim()) {
      return next(createError("To Name is required.", 400, "MISSING_TO_NAME"));
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return next(createError("A valid email is required.", 400, "INVALID_EMAIL"));
    }
    if (!phone || !/^[6-9]\d{9}$/.test(phone)) {
      return next(createError("A valid 10-digit phone number is required.", 400, "INVALID_PHONE"));
    }
    if (!product_type || !product_type.trim()) {
      return next(createError("Product Type (Occasion) is required.", 400, "MISSING_PRODUCT_TYPE"));
    }
    if (!custom_message || !custom_message.trim()) {
      return next(createError("Message is required.", 400, "MISSING_MESSAGE"));
    }

    // Resolve product config
    const config = PRODUCT_CONFIG[product_type.toLowerCase()];
    if (!config) {
      return next(
        createError(
          `Product type / occasion "${product_type}" is not supported.`,
          404,
          "PRODUCT_TYPE_NOT_FOUND"
        )
      );
    }

    // Validate Event Date (must be present and today or in the future)
    if (!event_date) {
      return next(createError("Event date is required.", 400, "MISSING_EVENT_DATE"));
    }
    const today = new Date().toISOString().split("T")[0];
    if (event_date < today) {
      return next(createError("Event date cannot be in the past.", 400, "INVALID_EVENT_DATE"));
    }

    // 2. Validate Files
    const photos = req.files?.["photos"] || [];
    const videos = req.files?.["videos"] || [];

    if (photos.length === 0) {
      return next(createError("At least one photo must be uploaded.", 400, "MISSING_PHOTOS"));
    }
    if (photos.length > 10) {
      return next(createError("Maximum 10 photos are allowed.", 400, "TOO_MANY_PHOTOS"));
    }
    if (videos.length > 1) {
      return next(createError("Maximum 1 video is allowed.", 400, "TOO_MANY_VIDEOS"));
    }

    // MIME type validations
    const ALLOWED_PHOTO_MIMES = ["image/jpeg", "image/png", "image/webp", "image/heic"];
    const ALLOWED_VIDEO_MIMES = ["video/mp4", "video/quicktime", "video/x-msvideo"];

    for (const photo of photos) {
      if (!ALLOWED_PHOTO_MIMES.includes(photo.mimetype)) {
        return next(
          createError(
            `Unsupported image format: "${photo.originalname}". Only JPG, PNG, WEBP, and HEIC are supported.`,
            400,
            "INVALID_PHOTO_FORMAT"
          )
        );
      }
    }

    for (const video of videos) {
      if (!ALLOWED_VIDEO_MIMES.includes(video.mimetype)) {
        return next(
          createError(
            `Unsupported video format: "${video.originalname}". Only MP4, MOV, and AVI are supported.`,
            400,
            "INVALID_VIDEO_FORMAT"
          )
        );
      }
    }

    // 3. Generate Identifiers & Timestamps
    const orderId = crypto.randomUUID();
    const websiteId = crypto.randomBytes(4).toString("hex"); // 8 character unique slug
    const timestamp = new Date().toISOString();

    // 4. Create and Save the Order to Supabase
    let newOrder;
    try {
      newOrder = await createOrder({
        id:             orderId,
        from_name:      from_name.trim(),
        to_name:        to_name.trim(),
        custom_message: custom_message.trim(),
        event_date:     event_date,
        product_type:   config.template, // store the actual template folder name
        template_id:    template_id || "template-1",
        theme:          config.themeName,
        website_id:     websiteId,
        amount_inr:     config.price,
        status:         "created",
        payment_status: "pending",
        created_at:     timestamp,
        updated_at:     timestamp,
      });
    } catch (dbErr) {
      if (dbErr.message.includes("23505")) {
        return next(createError("Order ID conflict occurred.", 409, "ORDER_ALREADY_EXISTS"));
      }
      return next(dbErr);
    }

    // 5. Upload files to Supabase Storage & Store Metadata in DB
    const mediaFilesToInsert = [];
    const mimeToExt = (mime) => {
      const map = {
        "image/jpeg":      "jpg",
        "image/png":       "png",
        "image/webp":      "webp",
        "image/heic":      "heic",
        "video/mp4":       "mp4",
        "video/quicktime": "mov",
        "video/x-msvideo": "avi",
      };
      return map[mime] || "bin";
    };

    // Upload photos in parallel (Promise.all reduces 10-photo upload from ~10s → ~2s)
    const photoUploadResults = await Promise.all(
      photos.map(async (photo, i) => {
        const ext         = mimeToExt(photo.mimetype);
        const storagePath = `orders/${orderId}/photo_${i + 1}.${ext}`;
        await uploadBinaryFile(env.SUPABASE_UPLOADS_BUCKET, storagePath, photo.buffer, photo.mimetype);
        return {
          id:           crypto.randomUUID(),
          order_id:     orderId,
          file_type:    "photo",
          storage_path: storagePath,
          mime_type:    photo.mimetype,
          created_at:   timestamp,
        };
      })
    );
    mediaFilesToInsert.push(...photoUploadResults);


    // Upload videos (if any)
    if (videos.length > 0) {
      const video = videos[0];
      const ext = mimeToExt(video.mimetype);
      const storagePath = `orders/${orderId}/video_1.${ext}`;

      await uploadBinaryFile(env.SUPABASE_UPLOADS_BUCKET, storagePath, video.buffer, video.mimetype);

      mediaFilesToInsert.push({
        id:           crypto.randomUUID(),
        order_id:     orderId,
        file_type:    "video",
        storage_path: storagePath,
        mime_type:    video.mimetype,
        created_at:   timestamp,
      });
    }

    // Insert media metadata records in Supabase
    if (mediaFilesToInsert.length > 0) {
      await createMediaFiles(mediaFilesToInsert);
    }

    // 6. Return Success Response
    return res.status(201).json({
      success:      true,
      order_id:     orderId,
      amount:       config.price,
      checkout_url: `/checkout.html?order=${orderId}`,
    });

  } catch (err) {
    next(err);
  }
});

export default router;
