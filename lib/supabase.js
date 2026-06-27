/**
 * lib/supabase.js
 * Shared Supabase client singleton.
 *
 * Previously, every route and service file called createClient() independently,
 * resulting in 5 separate connection pools. This module exports a single instance
 * used across the application.
 *
 * Usage:
 *   import { supabase } from "./lib/supabase.js";
 */

import { createClient } from "@supabase/supabase-js";
import env from "../config/env.js";

if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY) {
  throw new Error(
    "[Supabase] SUPABASE_URL and SUPABASE_SERVICE_KEY must be set in environment."
  );
}

export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY, {
  auth: { persistSession: false },
});
