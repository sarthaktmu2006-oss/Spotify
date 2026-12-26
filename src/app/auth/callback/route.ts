import { NextResponse } from "next/server";

import { createSupabaseServerClient, SupabaseConfigError } from "@/lib/supabase/server";

/**
 * OAuth / email-confirmation callback. Exchanges the PKCE authorisation code
 * for a cookie-backed session, then redirects back into the app.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const rawNext = searchParams.get("next") ?? "/";
  // Only allow same-origin relative redirects.
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

  if (!code) {
    return NextResponse.redirect(new URL("/?auth_error=missing_code", origin));
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      return NextResponse.redirect(
        new URL(`/?auth_error=${encodeURIComponent(error.message)}`, origin),
      );
    }

    return NextResponse.redirect(new URL(next, origin));
  } catch (error) {
    const message =
      error instanceof SupabaseConfigError
        ? "Supabase is not configured on the server."
        : "Sign in could not be completed. Please try again.";
    return NextResponse.redirect(new URL(`/?auth_error=${encodeURIComponent(message)}`, origin));
  }
}
