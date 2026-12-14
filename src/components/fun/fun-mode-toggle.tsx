"use client";

import * as React from "react";
import { Sparkles } from "lucide-react";
import { useFun } from "@/components/fun/fun-provider";
import { cn } from "@/lib/utils";

interface FunModeToggleProps {
  className?: string;
}

export function FunModeToggle({ className }: FunModeToggleProps) {
  const { funMode, toggleFunMode, hydrated } = useFun();
  const isOn = hydrated ? funMode : true;

  return (
    <button
      type="button"
      onClick={toggleFunMode}
      aria-pressed={isOn}
      aria-label="Fun mode"
      className={cn(
        "inline-flex items-center gap-2 min-h-[36px] px-3 py-1.5 rounded-none border font-sans text-[11px] tracking-[0.16em] uppercase transition-colors duration-300",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        isOn
          ? "border-primary/40 bg-background/60 text-foreground/80 hover:border-primary hover:text-primary"
          : "border-border/70 bg-transparent text-muted-foreground hover:border-primary/50 hover:text-foreground",
        className
      )}
    >
      <Sparkles
        aria-hidden="true"
        className={cn(
          "h-3.5 w-3.5 shrink-0 transition-colors duration-300",
          isOn ? "text-primary" : "text-muted-foreground/60"
        )}
      />
      <span>Fun mode: {isOn ? "On" : "Off"}</span>
    </button>
  );
}
