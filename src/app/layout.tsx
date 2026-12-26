import type { Metadata, Viewport } from "next";

import { AppShell } from "@/components/layout/AppShell";
import { Providers } from "@/components/layout/Providers";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Soundify — Music for everyone",
    template: "%s · Soundify",
  },
  description:
    "Soundify is a Spotify-inspired music streaming app built with Next.js, Supabase and the Jamendo catalog. Stream Creative Commons music and upload your own tracks.",
  applicationName: "Soundify",
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full bg-black text-white antialiased">
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
