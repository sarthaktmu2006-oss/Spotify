import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { readEnv } from "@/lib/env";

export class SupabaseConfigError extends Error {
  constructor() {
    super(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.",
    );
    this.name = "SupabaseConfigError";
  }
}

/**
 * Cookie-aware Supabase client for Server Components, Route Handlers and
 * Server Actions. Never use the service-role key here.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  const { supabase } = readEnv();
  if (!supabase) throw new SupabaseConfigError();

  const cookieStore = await cookies();

  return createServerClient(supabase.url, supabase.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component render: the proxy refreshes the
          // session cookie instead, so this is safe to ignore.
        }
      },
    },
  });
}

/**
 * Server-verified identity. `getUser()` validates the JWT against Supabase Auth
 * instead of trusting a cookie payload, so the returned id can be used for
 * privileged writes.
 */
export async function getServerUser(): Promise<User | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error) return null;
    return data.user ?? null;
  } catch {
    return null;
  }
}
