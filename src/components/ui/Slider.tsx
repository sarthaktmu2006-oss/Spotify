"use client";

import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

interface SliderProps {
  value: number;
  max: number;
  step?: number;
  ariaLabel: string;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
  disabled?: boolean;
  className?: string;
  variant?: "accent" | "neutral";
}

export function Slider({
  value,
  max,
  step = 1,
  ariaLabel,
  onChange,
  onCommit,
  disabled = false,
  className,
  variant = "accent",
}: SliderProps) {
  const safeMax = max > 0 ? max : 1;
  const safeValue = Number.isFinite(value) ? Math.min(Math.max(value, 0), safeMax) : 0;
  const progress = Math.max(0, Math.min(100, (safeValue / safeMax) * 100));

  return (
    <input
      type="range"
      min={0}
      max={safeMax}
      step={step}
      value={safeValue}
      disabled={disabled}
      aria-label={ariaLabel}
      onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
      onPointerUp={(event) => onCommit?.(event.currentTarget.valueAsNumber)}
      onKeyUp={(event) => onCommit?.(event.currentTarget.valueAsNumber)}
      className={cn(
        "range-slider w-full cursor-pointer appearance-none bg-transparent",
        variant === "neutral" ? "range-slider-neutral" : "range-slider-accent",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
      style={{ "--range-progress": `${progress}%` } as CSSProperties}
    />
  );
}
