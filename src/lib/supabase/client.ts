import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { readEnv } from "@/lib/env";

let cachedClient: SupabaseClient | null = null;

/**
 * Browser Supabase client (singleton so that a single GoTrue instance handles
 * auth state across the whole app). Returns `null` when the environment is not
 * configured yet; callers surface a configuration error instead of crashing.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  const { supabase } = readEnv();
  if (!supabase) return null;

  if (!cachedClient) {
    cachedClient = createBrowserClient(supabase.url, supabase.anonKey);
  }
  return cachedClient;
}
