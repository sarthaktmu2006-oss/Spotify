"use client";

import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { checkIsAdmin } from "@/lib/data";

export type AdminStatus = "signed-out" | "checking" | "admin" | "not-admin" | "error";

interface AdminResult {
  key: string;
  isAdmin: boolean | null;
  error: string | null;
}

/**
 * Per-session cache of admin lookups, so the sidebar badge, the catalogue page
 * and the dashboard share one query instead of three.
 */
const adminCache = new Map<string, boolean>();

export interface AdminState {
  status: AdminStatus;
  isAdmin: boolean;
  error: string | null;
  refresh: () => void;
}

/**
 * Reads the signed-in user's membership of `app_admins`. This drives *what the
 * UI shows only* — insert/update/delete are enforced by RLS policies on
 * `custom_songs`, so a tampered client cannot gain write access.
 */
export function useIsAdmin(): AdminState {
  const { user, loading } = useAuth();
  const [nonce, setNonce] = useState(0);
  const [result, setResult] = useState<AdminResult | null>(null);

  const userId = user?.id ?? null;
  const key = userId ? `${userId}:${nonce}` : null;
  const cached = userId && nonce === 0 ? adminCache.get(userId) : undefined;
  const isFresh = Boolean(result && result.key === key);
  const isAdmin = isFresh ? result!.isAdmin : cached;

  useEffect(() => {
    if (!userId || !key || loading) return;
    if (nonce === 0 && adminCache.has(userId)) return;

    let active = true;
    checkIsAdmin(userId)
      .then((value) => {
        adminCache.set(userId, value);
        if (active) setResult({ key, isAdmin: value, error: null });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setResult({
          key,
          isAdmin: null,
          error: error instanceof Error ? error.message : "Your permissions could not be checked.",
        });
      });

    return () => {
      active = false;
    };
  }, [userId, key, loading, nonce]);

  const refresh = useCallback(() => {
    setNonce((value) => value + 1);
  }, []);

  let status: AdminStatus;
  if (loading) status = "checking";
  else if (!userId) status = "signed-out";
  else if (isAdmin === true) status = "admin";
  else if (isAdmin === false) status = "not-admin";
  else if (isFresh && result?.error) status = "error";
  else status = "checking";

  return {
    status,
    isAdmin: isAdmin === true,
    error: isFresh ? (result?.error ?? null) : null,
    refresh,
  };
}
