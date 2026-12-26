import { cn } from "@/lib/utils";

/** Animated "now playing" equalizer. Paused tracks render static bars. */
export function EqualizerBars({
  playing = true,
  className,
}: {
  playing?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn("flex h-4 w-4 items-end justify-center gap-[2px]", className)}
      aria-hidden="true"
    >
      {[0, 1, 2].map((bar) => (
        <span
          key={bar}
          className={cn(
            "w-[3px] rounded-full bg-accent",
            playing ? "eq-bar" : "h-1.5 opacity-70",
          )}
          style={playing ? { animationDelay: `${bar * 0.18}s` } : undefined}
        />
      ))}
    </span>
  );
}
