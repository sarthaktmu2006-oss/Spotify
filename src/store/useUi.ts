"use client";

import { create } from "zustand";

import type { Track } from "@/types/music";

export type AuthMode = "login" | "signup";

export interface UiState {
  authModalOpen: boolean;
  authMode: AuthMode;
  uploadModalOpen: boolean;
  createPlaylistOpen: boolean;
  nowPlayingOpen: boolean;
  addToPlaylistTrack: Track | null;
  openAuthModal: (mode?: AuthMode) => void;
  closeAuthModal: () => void;
  setAuthMode: (mode: AuthMode) => void;
  openUploadModal: () => void;
  closeUploadModal: () => void;
  openCreatePlaylist: () => void;
  closeCreatePlaylist: () => void;
  openNowPlaying: () => void;
  closeNowPlaying: () => void;
  openAddToPlaylist: (track: Track) => void;
  closeAddToPlaylist: () => void;
}

export const useUi = create<UiState>()((set) => ({
  authModalOpen: false,
  authMode: "login",
  uploadModalOpen: false,
  createPlaylistOpen: false,
  nowPlayingOpen: false,
  addToPlaylistTrack: null,
  openAuthModal: (mode = "login") => set({ authModalOpen: true, authMode: mode }),
  closeAuthModal: () => set({ authModalOpen: false }),
  setAuthMode: (mode) => set({ authMode: mode }),
  openUploadModal: () => set({ uploadModalOpen: true }),
  closeUploadModal: () => set({ uploadModalOpen: false }),
  openCreatePlaylist: () => set({ createPlaylistOpen: true }),
  closeCreatePlaylist: () => set({ createPlaylistOpen: false }),
  openNowPlaying: () => set({ nowPlayingOpen: true }),
  closeNowPlaying: () => set({ nowPlayingOpen: false }),
  openAddToPlaylist: (track) => set({ addToPlaylistTrack: track }),
  closeAddToPlaylist: () => set({ addToPlaylistTrack: null }),
}));
