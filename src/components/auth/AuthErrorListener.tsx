"use client";

import { useEffect } from "react";
import { toast } from "sonner";

/**
 * Reads `?auth_error=` messages that the OAuth callback redirects with and
 * surfaces them as a toast, then removes the parameter from the URL.
 */
export function AuthErrorListener() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const error = params.get("auth_error");
    if (!error) return;

    const message =
      error === "missing_code"
        ? "The sign-in link was incomplete. Please try again."
        : error;

    toast.error("Sign in failed", { description: message });

    params.delete("auth_error");
    const query = params.toString();
    window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  }, []);

  return null;
}
