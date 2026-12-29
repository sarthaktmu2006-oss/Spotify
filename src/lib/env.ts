/**
 * Client-safe environment validation.
 *
 * Next.js inlines NEXT_PUBLIC_* variables at build time, so reading them here
 * is safe in both server and client components. Instead of throwing during
 * import (which would break the build) the result is returned so the UI can
 * render an understandable configuration error.
 */

export interface SupabaseEnv {
  url: string;
  anonKey: string;
}

export interface EnvResult {
  supabase: SupabaseEnv | null;
  jamendoClientId: string | null;
  errors: string[];
}

function read(name: string): string {
  const raw = process.env[name];
  return typeof raw === "string" ? raw.trim() : "";
}

function looksLikeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function readEnv(): EnvResult {
  const errors: string[] = [];

  const url = read("NEXT_PUBLIC_SUPABASE_URL");
  // Supabase now issues "publishable" keys (sb_publishable_…) alongside the
  // legacy anon JWT; either works with supabase-js, so accept both.
  const anonKey =
    read("NEXT_PUBLIC_SUPABASE_ANON_KEY") || read("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");

  if (!url) {
    errors.push("NEXT_PUBLIC_SUPABASE_URL is missing.");
  } else if (!looksLikeHttpUrl(url)) {
    errors.push(
      "NEXT_PUBLIC_SUPABASE_URL must be a full URL, e.g. https://your-project.supabase.co.",
    );
  }

  if (!anonKey) {
    errors.push(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) is missing.",
    );
  } else if (anonKey.length < 30) {
    errors.push("The Supabase key does not look valid.");
  }

  const jamendo = read("NEXT_PUBLIC_JAMENDO_CLIENT_ID");

  const supabase =
    url && anonKey && looksLikeHttpUrl(url) && anonKey.length >= 30
      ? { url, anonKey }
      : null;

  return {
    supabase,
    jamendoClientId: jamendo || null,
    errors,
  };
}
