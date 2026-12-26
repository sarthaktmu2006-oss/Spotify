"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { useAuth, type OAuthProvider } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import { useUi } from "@/store/useUi";
import { cn } from "@/lib/utils";

const credentialsSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.4-1.7 4.2-5.5 4.2-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.5 14.7 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.4 0-.6-.06-1.1-.15-1.6H12z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
      <path d="M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55v-2.1c-3.2.7-3.88-1.4-3.88-1.4-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.68 1.25 3.33.95.1-.74.4-1.25.72-1.53-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.84 1.18 3.1 0 4.43-2.69 5.4-5.25 5.69.41.35.78 1.05.78 2.12v3.14c0 .3.2.67.8.55A11.5 11.5 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5z" />
    </svg>
  );
}

export function AuthModal() {
  const open = useUi((state) => state.authModalOpen);
  const mode = useUi((state) => state.authMode);
  const setMode = useUi((state) => state.setAuthMode);
  const close = useUi((state) => state.closeAuthModal);
  const { signIn, signUp, signInWithOAuth } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, setPending] = useState<"credentials" | OAuthProvider | null>(null);

  function resetFeedback() {
    setError(null);
    setInfo(null);
  }

  function handleClose() {
    setError(null);
    setInfo(null);
    setPending(null);
    setPassword("");
    close();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setInfo(null);

    const parsed = credentialsSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your details.");
      return;
    }

    setPending("credentials");
    try {
      if (mode === "login") {
        await signIn(parsed.data.email, parsed.data.password);
        toast.success("Welcome back");
        close();
      } else {
        const result = await signUp(parsed.data.email, parsed.data.password);
        if (result.needsEmailConfirmation) {
          setInfo("Account created. Check your inbox to confirm your email, then log in.");
          setMode("login");
        } else {
          toast.success("Account created", { description: "You are now signed in." });
          close();
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed. Please try again.");
    } finally {
      setPending(null);
    }
  }

  async function handleOAuth(provider: OAuthProvider) {
    setError(null);
    setInfo(null);
    setPending(provider);
    try {
      await signInWithOAuth(provider);
      // Redirects to the provider; keep the spinner running.
    } catch (err) {
      setError(
        err instanceof Error ? err.message : `${provider} sign in could not be started.`,
      );
      setPending(null);
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={mode === "login" ? "Log in to Soundify" : "Create your account"}
      description={
        mode === "login"
          ? "Keep your liked songs, playlists and uploads in one place."
          : "Free forever. Save songs, build playlists and upload your own music."
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            onClick={() => {
              setMode("login");
              resetFeedback();
            }}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
              mode === "login" ? "bg-white text-black" : "bg-white/10 text-secondary hover:text-white",
            )}
          >
            Log in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signup"}
            onClick={() => {
              setMode("signup");
              resetFeedback();
            }}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
              mode === "signup" ? "bg-white text-black" : "bg-white/10 text-secondary hover:text-white",
            )}
          >
            Sign up
          </button>
        </div>

        <div className="space-y-2">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => handleOAuth("google")}
            disabled={pending !== null}
          >
            {pending === "google" ? <LoadingSpinner size="sm" /> : <GoogleIcon />}
            Continue with Google
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => handleOAuth("github")}
            disabled={pending !== null}
          >
            {pending === "github" ? <LoadingSpinner size="sm" /> : <GitHubIcon />}
            Continue with GitHub
          </Button>
        </div>

        <div className="flex items-center gap-3 text-xs uppercase tracking-widest text-muted">
          <span className="h-px flex-1 bg-white/10" />
          or use email
          <span className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="text-sm font-medium text-white">
              Email
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              aria-invalid={Boolean(error) || undefined}
              className="h-11 w-full rounded-lg border border-white/15 bg-black/40 px-3 text-sm text-white transition placeholder:text-muted focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="text-sm font-medium text-white">
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 6 characters"
                className="h-11 w-full rounded-lg border border-white/15 bg-black/40 px-3 pr-11 text-sm text-white transition placeholder:text-muted focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-accent/60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-md text-secondary transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error ? (
            <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {error}
            </p>
          ) : null}
          {info ? (
            <p role="status" className="rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-sm text-accent">
              {info}
            </p>
          ) : null}

          <Button type="submit" className="w-full" disabled={pending !== null}>
            {pending === "credentials" ? (
              <LoadingSpinner size="sm" className="text-black" />
            ) : mode === "login" ? (
              "Log in"
            ) : (
              "Create account"
            )}
          </Button>
        </form>

        <p className="text-center text-xs leading-relaxed text-muted">
          By continuing you agree that Soundify is an unofficial demo app and is not affiliated
          with Spotify. OAuth providers must be enabled in your Supabase project before they work.
        </p>
      </div>
    </Modal>
  );
}
