/**
 * generator.service.js
 * HeartNote Website Generation — thin facade over studio/GeneratorService.js
 *
 * All generation logic lives in studio/GeneratorService.js.
 * This file exists solely so payment.service.js has a stable import path.
 */

import { GeneratorService } from "./studio/GeneratorService.js";

const service = new GeneratorService();

/**
 * Generates and publishes a customer website for a paid order.
 *
 * Idempotent: if the order is already "live", returns the existing URL.
 *
 * @param {string} orderId
 * @returns {Promise<{ websiteId: string, publicUrl: string }>}
 */
export async function generateWebsite(orderId) {
  return service.generate(orderId);
}
