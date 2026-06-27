/**
 * middleware/errorHandler.js
 * Express error handling middleware + createError factory.
 *
 * Usage:
 *   import { createError } from "./middleware/errorHandler.js";
 *   throw createError("Not found", 404, "NOT_FOUND");
 *
 *   // In app.js, mount after all routes:
 *   app.use(errorHandler);
 */

/**
 * Creates a structured error object that the errorHandler middleware understands.
 *
 * @param {string} message   — Human-readable error message
 * @param {number} [status]  — HTTP status code (default 500)
 * @param {string} [code]    — Machine-readable error code (e.g. "ORDER_NOT_FOUND")
 * @returns {Error}
 */
export function createError(message, status = 500, code = "INTERNAL_ERROR") {
  const err = new Error(message);
  err.status = status;
  err.code   = code;
  return err;
}

/**
 * Express error-handling middleware.
 * Must be mounted with 4 parameters (err, req, res, next) after all routes.
 *
 * Returns a consistent JSON error envelope:
 *   { error: true, code: "...", message: "..." }
 */
export function errorHandler(err, req, res, _next) {
  const status  = err.status  || 500;
  const code    = err.code    || "INTERNAL_ERROR";
  const message = err.message || "An unexpected error occurred.";

  // Log 5xx errors server-side; skip logging 4xx noise in production
  if (status >= 500) {
    console.error(`[Error] ${status} ${code}: ${message}`, err.stack);
  } else {
    console.warn(`[Error] ${status} ${code}: ${message}`);
  }

  // Never expose internal stack traces to the client
  res.status(status).json({
    error:   true,
    code,
    message: status >= 500 && process.env.NODE_ENV === "production"
      ? "An unexpected error occurred. Please try again."
      : message,
  });
}
