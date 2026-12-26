"use client";

import { Volume1, Volume2, VolumeX } from "lucide-react";

import { Slider } from "@/components/ui/Slider";
import { usePlayer } from "@/store/usePlayer";
import { cn } from "@/lib/utils";

export function VolumeControl({ className }: { className?: string }) {
  const volume = usePlayer((state) => state.volume);
  const muted = usePlayer((state) => state.muted);
  const setVolume = usePlayer((state) => state.setVolume);
  const toggleMute = usePlayer((state) => state.toggleMute);

  const effective = muted ? 0 : volume;
  const Icon = effective === 0 ? VolumeX : effective < 0.5 ? Volume1 : Volume2;

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? "Unmute" : "Mute"}
        aria-pressed={muted}
        title={muted ? "Unmute" : "Mute"}
        className="flex h-8 w-8 items-center justify-center rounded-full text-secondary transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </button>
      <Slider
        value={effective}
        max={1}
        step={0.01}
        ariaLabel="Volume"
        onChange={(value) => setVolume(value)}
        variant="accent"
        className="w-24"
      />
    </div>
  );
}
