"use client";

import { Disc3, Home, Library, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const items = [
  { href: "/", label: "Home", icon: Home },
  { href: "/search", label: "Search", icon: Search },
  { href: "/catalogue", label: "Catalogue", icon: Disc3 },
  { href: "/library", label: "Library", icon: Library },
];

export function MobileNavigation() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="flex shrink-0 items-stretch border-t border-white/10 bg-black pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition",
              active ? "text-white" : "text-secondary hover:text-white",
            )}
          >
            <Icon
              className={cn("h-5 w-5", active && "text-accent")}
              aria-hidden="true"
              strokeWidth={active ? 2.4 : 2}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
