"use client";

import type { ReactNode } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { AuthModal } from "@/components/auth/AuthModal";
import { ConfigNotice } from "@/components/layout/ConfigNotice";
import { Header } from "@/components/layout/Header";
import { MobileNavigation } from "@/components/layout/MobileNavigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { AddToPlaylistModal } from "@/components/music/AddToPlaylistModal";
import { CreatePlaylistModal } from "@/components/music/CreatePlaylistModal";
import { UploadModal } from "@/components/music/UploadModal";
import { NowPlayingSheet } from "@/components/player/NowPlayingSheet";
import { PlayerBar } from "@/components/player/PlayerBar";

export function AppShell({ children }: { children: ReactNode }) {
  const { configErrors } = useAuth();

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-black">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-black"
      >
        Skip to content
      </a>

      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col md:py-2 md:pr-2">
          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-panel md:rounded-xl">
            <Header />
            <main
              id="main-content"
              tabIndex={-1}
              className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overflow-x-hidden focus:outline-none"
            >
              <div className="mx-auto w-full max-w-[1600px] px-4 pb-10 pt-4 sm:px-6 md:px-8">
                <ConfigNotice errors={configErrors} />
                {children}
              </div>
            </main>
          </div>
        </div>
      </div>

      <PlayerBar />
      <MobileNavigation />

      <NowPlayingSheet />
      <AuthModal />
      <UploadModal />
      <CreatePlaylistModal />
      <AddToPlaylistModal />
    </div>
  );
}
