"use client";

import { Slider } from "@/components/ui/Slider";
import { usePlayer } from "@/store/usePlayer";
import { cn, formatTime } from "@/lib/utils";

interface SeekBarProps {
  className?: string;
  large?: boolean;
}

export function SeekBar({ className, large = false }: SeekBarProps) {
  const position = usePlayer((state) => state.position);
  const duration = usePlayer((state) => state.duration);
  const seek = usePlayer((state) => state.seek);
  const currentTrack = usePlayer((state) => state.currentTrack);

  return (
    <div className={cn("flex w-full items-center gap-2", className)}>
      <span
        className={cn(
          "w-10 flex-none text-right tabular-nums text-muted",
          large ? "text-xs" : "text-[11px]",
        )}
      >
        {formatTime(position)}
      </span>
      <Slider
        value={position}
        max={duration > 0 ? duration : currentTrack?.duration ?? 0}
        ariaLabel="Seek"
        onChange={seek}
        onCommit={seek}
        disabled={!currentTrack}
        variant="accent"
      />
      <span
        className={cn(
          "w-10 flex-none tabular-nums text-muted",
          large ? "text-xs" : "text-[11px]",
        )}
      >
        {formatTime(duration > 0 ? duration : currentTrack?.duration ?? 0)}
      </span>
    </div>
  );
}
