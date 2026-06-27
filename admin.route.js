/**
 * admin.route.js
 * HeartNote Studio Administration Router
 */

import express from "express";
import multer from "multer";
import { TemplateEngine }      from "./studio/TemplateEngine.js";
import { GeneratorService }    from "./studio/GeneratorService.js";
import { MarketplaceService }  from "./studio/MarketplaceService.js";
import { createOrder, createMediaFiles } from "./db.service.js";
import { uploadBinaryFile }   from "./storage.service.js";
import { requireAdminKey }    from "./middleware/adminAuth.js";
import { supabase }           from "./lib/supabase.js";
import env                    from "./config/env.js";

const router = express.Router();

// ─── Require admin API key on all admin routes ────────────────────────────────
router.use(requireAdminKey);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }
});

const uploadFields = upload.fields([
  { name: "photos", maxCount: 10 },
  { name: "videos", maxCount: 1 }
]);

const templateEngine    = new TemplateEngine();
const generatorService  = new GeneratorService();
const marketplaceService = new MarketplaceService();


// ─── GET /api/admin/stats ───────────────────────────────────────────────────
router.get("/stats", async (req, res, next) => {
  try {
    const { data: orders, error: oErr } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (oErr) throw oErr;

    const { data: websites, error: wErr } = await supabase
      .from("websites")
      .select("*");

    if (wErr) throw wErr;

    const totalOrders = orders.length;
    const liveWebsites = websites.length;

    // Calculate revenue
    const revenue = orders
      .filter(o => o.payment_status === "SUCCESS" || o.status === "live")
      .reduce((sum, o) => sum + (o.payment_amount || 999), 0);

    // Today's orders count
    const todayStr = new Date().toISOString().split("T")[0];
    const todayOrders = orders.filter(o => o.created_at.startsWith(todayStr)).length;

    const templates = await templateEngine.listTemplates();

    const pendingOrders = orders.filter(o => ["created", "pending", "generated"].includes(o.status)).length;
    const failedOrders = orders.filter(o => o.status === "failed").length;

    const recentActivity = orders.slice(0, 10).map(o => ({
      id: o.id,
      timestamp: o.created_at,
      description: `Order for ${o.to_name} (${o.product_type}) transitioned to status: ${o.status}`
    }));

    return res.status(200).json({
      totalOrders,
      todayOrders,
      revenue,
      websites: liveWebsites,
      templates: templates.length,
      pendingOrders,
      failedOrders,
      recentActivity
    });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/admin/orders ──────────────────────────────────────────────────
router.get("/orders", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/admin/websites ────────────────────────────────────────────────
router.get("/websites", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("websites")
      .select("*")
      .order("generated_at", { ascending: false });

    if (error) throw error;
    return res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/admin/templates ───────────────────────────────────────────────
router.get("/templates", async (req, res, next) => {
  try {
    const templates = await templateEngine.listTemplates();
    return res.status(200).json(templates);
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/admin/generate ───────────────────────────────────────────────
router.post("/generate", uploadFields, async (req, res, next) => {
  try {
    const {
      from_name,
      to_name,
      custom_message,
      event_date,
      product_type,
      template_id
    } = req.body;

    const orderId = crypto.randomUUID();
    const websiteId = crypto.randomBytes(4).toString("hex");

    // Insert order directly as "paid" to bypass gateway
    const orderData = {
      id: orderId,
      website_id: websiteId,
      from_name,
      to_name,
      custom_message,
      event_date,
      product_type: product_type || "sorry",
      template_id: template_id || "sorry",
      status: "paid",
      payment_status: "SUCCESS",
      payment_amount: 999,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    await createOrder(orderData);

    // Upload files
    const mediaFiles = [];
    const bucket = env.SUPABASE_UPLOADS_BUCKET;

    if (req.files?.photos) {
      for (let i = 0; i < req.files.photos.length; i++) {
        const photo = req.files.photos[i];
        const path = `orders/${orderId}/photo_${i + 1}.${photo.originalname.split(".").pop()}`;
        await uploadBinaryFile(bucket, path, photo.buffer, photo.mimetype);
        mediaFiles.push({
          order_id: orderId,
          file_type: "photo",
          storage_path: path,
          mime_type: photo.mimetype
        });
      }
    }

    if (req.files?.videos?.[0]) {
      const video = req.files.videos[0];
      const path = `orders/${orderId}/video_1.${video.originalname.split(".").pop()}`;
      await uploadBinaryFile(bucket, path, video.buffer, video.mimetype);
      mediaFiles.push({
        order_id: orderId,
        file_type: "video",
        storage_path: path,
        mime_type: video.mimetype
      });
    }

    if (mediaFiles.length > 0) {
      await createMediaFiles(mediaFiles);
    }

    // Trigger website compiler
    const buildResult = await generatorService.generate(orderId);

    return res.status(200).json({
      success: true,
      order_id: orderId,
      website_id: websiteId,
      publicUrl: buildResult.publicUrl
    });

  } catch (err) {
    next(err);
  }
});

// ─── POST /api/admin/regenerate/:orderId ────────────────────────────────────
router.post("/regenerate/:orderId", async (req, res, next) => {
  try {
    const { orderId } = req.params;

    // Reset status to paid to allow compile
    const { error: resetErr } = await supabase
      .from("orders")
      .update({ status: "paid" })
      .eq("id", orderId);

    if (resetErr) throw resetErr;

    const buildResult = await generatorService.generate(orderId);
    return res.status(200).json({
      success: true,
      publicUrl: buildResult.publicUrl
    });
  } catch (err) {
    next(err);
  }
});

// ─── DELETE /api/admin/orders/:orderId ──────────────────────────────────────
router.delete("/orders/:orderId", async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { error } = await supabase
      .from("orders")
      .delete()
      .eq("id", orderId);

    if (error) throw error;
    return res.status(200).json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ─── TEMPLATE MARKETPLACE ROUTES ─────────────────────────────────────────────

// GET /api/admin/marketplace — Get all marketplace templates
router.get("/marketplace", async (req, res, next) => {
  try {
    const templates = await marketplaceService.getMarketplaceTemplates();
    return res.status(200).json(templates);
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/marketplace/toggle/:templateId — Enable/Disable template
router.post("/marketplace/toggle/:templateId", async (req, res, next) => {
  try {
    const { templateId } = req.params;
    const { enabled } = req.body;
    const result = await marketplaceService.toggleTemplate(templateId, enabled);
    return res.status(200).json({ success: true, registry: result });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/marketplace/duplicate/:templateId — Duplicate template
router.post("/marketplace/duplicate/:templateId", async (req, res, next) => {
  try {
    const { templateId } = req.params;
    const { newId } = req.body;
    const result = await marketplaceService.duplicateTemplate(templateId, newId);
    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/marketplace/import — Import template ZIP archive
router.post("/marketplace/import", upload.single("template_zip"), async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, message: "ZIP file 'template_zip' is required." });
    }
    const result = await marketplaceService.importTemplateZip(req.file.buffer, req.file.originalname);
    return res.status(200).json(result);
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

// GET /api/admin/marketplace/export/:templateId — Export template to ZIP file
router.get("/marketplace/export/:templateId", async (req, res, next) => {
  try {
    const { templateId } = req.params;
    const buffer = await marketplaceService.exportTemplateZip(templateId);
    res.setHeader("Content-Disposition", `attachment; filename=${templateId}.zip`);
    res.setHeader("Content-Type", "application/zip");
    return res.send(buffer);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/marketplace/:templateId — Uninstall/Delete template
router.delete("/marketplace/:templateId", async (req, res, next) => {
  try {
    const { templateId } = req.params;
    const result = await marketplaceService.deleteTemplate(templateId);
    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
