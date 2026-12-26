import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  retryLabel = "Try again",
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start gap-3 rounded-2xl border border-red-500/25 bg-red-500/[0.06] px-5 py-5 sm:items-center sm:text-center",
        className,
      )}
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500/15 text-red-300">
        <TriangleAlert className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="space-y-1">
        <h3 className="text-sm font-bold text-white">{title}</h3>
        <p className="max-w-xl text-sm leading-relaxed text-secondary">{message}</p>
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
