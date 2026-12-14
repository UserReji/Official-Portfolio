"use client";

import * as React from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useOptionalFun } from "@/components/fun/fun-provider";
import { playBlip } from "@/lib/sound";
import { cn } from "@/lib/utils";

interface SoundToggleProps {
  className?: string;
}

export function SoundToggle({ className }: SoundToggleProps) {
  const fun = useOptionalFun();

  if (!fun || !fun.hydrated || !fun.funMode) {
    return null;
  }

  const { soundEnabled, toggleSound } = fun;

  const handleClick = () => {
    const turningOn = !soundEnabled;
    toggleSound();
    if (turningOn) {
      playBlip("click");
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={soundEnabled}
      aria-label="Sound effects"
      className={cn(
        "inline-flex items-center gap-2 min-h-[36px] px-3 py-1.5 rounded-none border font-sans text-[11px] tracking-[0.16em] uppercase transition-colors duration-300",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        soundEnabled
          ? "border-primary/40 bg-background/60 text-foreground/80 hover:border-primary hover:text-primary"
          : "border-border/70 bg-transparent text-muted-foreground hover:border-primary/50 hover:text-foreground",
        className
      )}
    >
      {soundEnabled ? (
        <Volume2
          aria-hidden="true"
          className="h-3.5 w-3.5 shrink-0 text-primary transition-colors duration-300"
        />
      ) : (
        <VolumeX
          aria-hidden="true"
          className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60 transition-colors duration-300"
        />
      )}
      <span>Sound: {soundEnabled ? "On" : "Off"}</span>
    </button>
  );
}
