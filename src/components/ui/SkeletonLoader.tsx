import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("skeleton-bg rounded-lg", className)}
    />
  );
}

export function SongCardSkeleton() {
  return (
    <div className="w-[168px] flex-none rounded-xl bg-elevated/60 p-3 sm:w-[184px]">
      <Skeleton className="mb-3 aspect-square w-full rounded-lg" />
      <Skeleton className="mb-2 h-3.5 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}

export function ShelfSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="flex gap-4 overflow-hidden" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <SongCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function TrackRowSkeleton() {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5">
      <Skeleton className="h-4 w-5" />
      <Skeleton className="h-10 w-10 rounded-md" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-1/3" />
        <Skeleton className="h-3 w-1/5" />
      </div>
      <Skeleton className="h-3 w-8" />
    </div>
  );
}

export function TrackListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="divide-y divide-white/5" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading tracks</span>
      {Array.from({ length: rows }).map((_, index) => (
        <TrackRowSkeleton key={index} />
      ))}
    </div>
  );
}
