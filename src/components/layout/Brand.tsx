import Link from "next/link";
import { AudioLines } from "lucide-react";

import { cn } from "@/lib/utils";

export function Brand({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href="/"
      aria-label="Soundify home"
      className={cn(
        "group inline-flex items-center gap-2.5 rounded-full px-1 py-1 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
        className,
      )}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-black shadow-[0_6px_20px_-8px_rgba(30,215,96,0.9)] transition group-hover:scale-105">
        <AudioLines className="h-5 w-5" aria-hidden="true" strokeWidth={2.5} />
      </span>
      {compact ? null : (
        <span className="text-[1.35rem] font-extrabold leading-none tracking-tight text-white">
          Soundify
        </span>
      )}
    </Link>
  );
}
