"use client";

import { Play } from "lucide-react";
import Link from "next/link";

import type { GenreDefinition } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function GenreCard({ genre }: { genre: GenreDefinition }) {
  return (
    <Link
      href={`/genre/${genre.slug}`}
      className={cn(
        "group relative flex h-28 items-start overflow-hidden rounded-xl bg-gradient-to-br p-4 transition hover:scale-[1.015] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:h-32",
        genre.gradient,
      )}
    >
      <span className="relative z-10 text-lg font-bold tracking-tight text-white drop-shadow">
        {genre.label}
      </span>
      <span className="absolute -bottom-4 -right-4 flex h-20 w-20 rotate-[25deg] items-center justify-center rounded-lg bg-black/25 shadow-xl transition group-hover:rotate-[15deg]">
        <Play className="h-7 w-7 fill-white/80 text-white/80" aria-hidden="true" />
      </span>
    </Link>
  );
}
