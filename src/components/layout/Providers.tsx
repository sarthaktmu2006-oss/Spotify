"use client";

import type { ReactNode } from "react";
import { Toaster } from "sonner";

import { AuthProvider } from "@/components/auth/AuthProvider";
import { AuthErrorListener } from "@/components/auth/AuthErrorListener";
import { PlayerEngine } from "@/components/player/PlayerEngine";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <AuthErrorListener />
      <PlayerEngine />
      {children}
      <Toaster
        position="top-right"
        closeButton
        toastOptions={{
          style: {
            background: "#181818",
            border: "1px solid rgba(255,255,255,0.12)",
            color: "#ffffff",
          },
          className: "text-sm",
        }}
      />
    </AuthProvider>
  );
}
