"use client";

import { useEffect, useState } from "react";

let cached: boolean | null = null;
let inflight: Promise<boolean> | null = null;

async function loadJamendoStatus(): Promise<boolean> {
  if (cached !== null) return cached;
  if (!inflight) {
    inflight = fetch("/api/config", { headers: { Accept: "application/json" } })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: { jamendoConfigured?: boolean } | null) =>
        payload ? Boolean(payload.jamendoConfigured) : true,
      )
      // If the probe fails, assume configured and let the catalog surface its
      // own error rather than hiding the shelves.
      .catch(() => true);
  }
  const value = await inflight;
  cached = value;
  return value;
}

/**
 * `null` while unknown, then `true`/`false`. Result is cached for the session
 * because a Jamendo client id can only change with a server restart.
 */
export function useJamendoStatus(): boolean | null {
  const [status, setStatus] = useState<boolean | null>(cached);

  useEffect(() => {
    if (cached !== null) return;
    let active = true;
    void loadJamendoStatus().then((value) => {
      if (active) setStatus(value);
    });
    return () => {
      active = false;
    };
  }, []);

  return status;
}
