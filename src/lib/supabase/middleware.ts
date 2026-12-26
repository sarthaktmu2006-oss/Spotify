import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { readEnv } from "@/lib/env";

/**
 * Refreshes the Supabase session cookie on every navigation request and
 * returns the response that must be forwarded to the browser.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });
  const { supabase: env } = readEnv();

  if (!env) {
    // Not configured: let the app render its configuration error state.
    return response;
  }

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // Touching getUser() is what triggers the refresh; the result is unused here
  // because pages read the session client-side and RLS guards the data.
  await supabase.auth.getUser();

  return response;
}
