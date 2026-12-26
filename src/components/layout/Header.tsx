"use client";

import { ChevronLeft, ChevronRight, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { Brand } from "@/components/layout/Brand";
import { UserMenu } from "@/components/layout/UserMenu";
import { Button } from "@/components/ui/Button";
import { useGreeting } from "@/hooks/useGreeting";
import { useUi } from "@/store/useUi";

export function Header() {
  const router = useRouter();
  const greeting = useGreeting();
  const { user, loading } = useAuth();
  const openAuthModal = useUi((state) => state.openAuthModal);
  const openUploadModal = useUi((state) => state.openUploadModal);
  // Back/forward simply delegate to the history API; no state to keep in sync.
  return (
    <header className="relative z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-white/[0.04] bg-panel/95 px-3 backdrop-blur-xl sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <div className="hidden items-center gap-2 md:flex">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-secondary transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => router.forward()}
            aria-label="Go forward"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-secondary transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <Brand className="md:hidden" />

        <p className="hidden truncate text-sm font-medium text-secondary lg:block">
          {greeting ?? "Welcome back"}
        </p>
      </div>

      <div className="flex items-center gap-2">
        {user ? (
          <button
            type="button"
            onClick={openUploadModal}
            aria-label="Upload music"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 text-secondary transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:hidden"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}

        {loading ? (
          <div className="h-9 w-24 animate-pulse rounded-full bg-white/10" aria-hidden="true" />
        ) : user ? (
          <UserMenu />
        ) : (
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => openAuthModal("signup")}
              className="hidden sm:inline-flex"
            >
              Sign up
            </Button>
            <Button size="sm" onClick={() => openAuthModal("login")}>
              Log in
            </Button>
          </>
        )}
      </div>
    </header>
  );
}
