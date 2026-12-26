import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-white/10 bg-elevated/40 px-6 py-14 text-center",
        className,
      )}
    >
      {Icon ? (
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/5 text-secondary">
          <Icon className="h-7 w-7" aria-hidden="true" />
        </span>
      ) : null}
      <div className="space-y-1.5">
        <h3 className="text-lg font-bold text-white">{title}</h3>
        {description ? (
          <p className="mx-auto max-w-md text-sm leading-relaxed text-secondary">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
