"use client";

import type { Session, User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { readEnv } from "@/lib/env";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useLibrary } from "@/store/useLibrary";

export type OAuthProvider = "google" | "github";

export interface SignUpResult {
  needsEmailConfirmation: boolean;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  configErrors: string[];
  configured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<SignUpResult>;
  signInWithOAuth: (provider: OAuthProvider) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const env = useMemo(() => readEnv(), []);
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const hydrate = useLibrary((state) => state.hydrate);
  const resetLibrary = useLibrary((state) => state.reset);

  useEffect(() => {
    if (!supabase) return;

    let active = true;

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session ?? null);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  const userId = session?.user?.id ?? null;

  useEffect(() => {
    if (loading) return;
    hydrate(userId);
  }, [userId, loading, hydrate]);

  const requireClient = useCallback(() => {
    if (!supabase) {
      throw new Error(
        "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local and restart the dev server.",
      );
    }
    return supabase;
  }, [supabase]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const client = requireClient();
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
    },
    [requireClient],
  );

  const signUp = useCallback(
    async (email: string, password: string): Promise<SignUpResult> => {
      const client = requireClient();
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo:
            typeof window === "undefined" ? undefined : `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw new Error(error.message);
      return { needsEmailConfirmation: !data.session };
    },
    [requireClient],
  );

  const signInWithOAuth = useCallback(
    async (provider: OAuthProvider) => {
      const client = requireClient();
      const { error } = await client.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo:
            typeof window === "undefined" ? undefined : `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw new Error(error.message);
    },
    [requireClient],
  );

  const signOut = useCallback(async () => {
    const client = requireClient();
    const { error } = await client.auth.signOut();
    if (error) throw new Error(error.message);
    resetLibrary();
  }, [requireClient, resetLibrary]);

  const refresh = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    setSession(data.session ?? null);
  }, [supabase]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      loading,
      configErrors: env.errors,
      configured: Boolean(supabase),
      signIn,
      signUp,
      signInWithOAuth,
      signOut,
      refresh,
    }),
    [session, loading, env.errors, supabase, signIn, signUp, signInWithOAuth, signOut, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }
  return context;
}
