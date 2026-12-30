"use client";

import { Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useUi } from "@/store/useUi";

export default function AdminPage() {
  const { configured, configErrors } = useAuth();
  const { status, error, refresh } = useIsAdmin();
  const openAuthModal = useUi((state) => state.openAuthModal);

  if (!configured) {
    return (
      <div className="py-10">
        <ErrorState
          title="Supabase is not configured"
          message={
            configErrors[0] ??
            "Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local, then restart the dev server."
          }
        />
      </div>
    );
  }

  if (status === "checking") {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner label="Checking your permissions" />
      </div>
    );
  }

  if (status === "signed-out") {
    return (
      <div className="py-10">
        <EmptyState
          icon={Lock}
          title="Administrator sign-in required"
          description="Log in with an account that has been added to the Soundify administrators table to manage the catalogue."
          action={<Button onClick={() => openAuthModal("login")}>Log in</Button>}
        />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="py-10">
        <ErrorState
          title="Your permissions could not be checked"
          message={error ?? "Please try again."}
          onRetry={refresh}
        />
      </div>
    );
  }

  if (status === "not-admin") {
    return (
      <div className="py-10">
        <EmptyState
          icon={ShieldAlert}
          title="You do not have administrator access"
          description="Music management is limited to accounts listed in the app_admins table. You can still listen, like songs, build playlists and upload your own tracks from the library."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/">
                <Button variant="secondary">Back to home</Button>
              </Link>
              <Link href="/catalogue">
                <Button>Browse the catalogue</Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center gap-2 rounded-lg border border-accent/25 bg-accent/[0.07] px-3 py-2 text-xs text-accent">
        <ShieldCheck className="h-4 w-4 flex-none" aria-hidden="true" />
        <p>Signed in as an administrator. Every write is re-checked by Supabase RLS on the server.</p>
      </div>
      <AdminDashboard />
    </div>
  );
}
