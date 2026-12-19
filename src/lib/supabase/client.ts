"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseEnv } from "./env";

let cached: SupabaseClient | null = null;

/** Brauzer tərəfi Supabase klienti (tək nüsxə — singleton). */
export function supabaseBrowser(): SupabaseClient {
  if (cached) return cached;
  const { url, anonKey } = requireSupabaseEnv();
  cached = createBrowserClient(url, anonKey);
  return cached;
}
