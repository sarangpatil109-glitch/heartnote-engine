/**
 * middleware/adminAuth.js
 * Simple API-key authentication for admin routes.
 *
 * Usage in admin.route.js:
 *   import { requireAdminKey } from "./middleware/adminAuth.js";
 *   router.use(requireAdminKey);
 *
 * Set in .env:
 *   ADMIN_API_KEY=<strong-random-secret>
 *
 * Clients send the key via header:
 *   x-admin-key: <your-key>
 *
 * The studio.html UI sends this header automatically (see studio.js).
 */

import { createError } from "./errorHandler.js";

export function requireAdminKey(req, res, next) {
  const adminKey = process.env.ADMIN_API_KEY;

  // If no key is configured, block all access in production; warn in dev
  if (!adminKey) {
    if (process.env.NODE_ENV === "production") {
      return next(createError("Admin access is not configured.", 503, "ADMIN_NOT_CONFIGURED"));
    }
    // In development, allow access with a warning if key is not set
    console.warn("[AdminAuth] ⚠ ADMIN_API_KEY is not set — admin routes are unprotected in dev mode.");
    return next();
  }

  const providedKey = req.headers["x-admin-key"] || req.query.admin_key;

  if (!providedKey || providedKey !== adminKey) {
    return next(createError("Unauthorized. Valid x-admin-key header required.", 401, "UNAUTHORIZED"));
  }

  next();
}
