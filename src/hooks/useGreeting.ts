"use client";

import { useEffect, useState } from "react";

import { getGreeting } from "@/lib/utils";

/**
 * Greeting is resolved after mount so that server-prerendered HTML never
 * disagrees with the visitor's local clock.
 */
export function useGreeting(): string | null {
  const [greeting, setGreeting] = useState<string | null>(null);

  useEffect(() => {
    // Deferred to a callback so the prerendered HTML is not hydrated with a
    // different greeting than the one the server produced.
    const initial = window.setTimeout(() => setGreeting(getGreeting()), 0);
    const timer = window.setInterval(() => setGreeting(getGreeting()), 60_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, []);

  return greeting;
}
