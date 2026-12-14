"use client";

import { useRef } from "react";
import { useOptionalFun } from "./fun-provider";

const TRIGGER_WINDOW_MS = 2500;
const TRIGGER_CLICKS = 3;

export function FooterArcadeTrigger() {
  const fun = useOptionalFun();
  const clickTimestampsRef = useRef<number[]>([]);

  if (!fun || !fun.hydrated || !fun.funMode) {
    return (
      <p className="font-serif italic text-muted-foreground/50 text-sm">
        crafted with intention
      </p>
    );
  }

  const handleClick = () => {
    const now = Date.now();
    const recent = clickTimestampsRef.current.filter(
      (timestamp) => now - timestamp <= TRIGGER_WINDOW_MS
    );
    recent.push(now);

    if (recent.length >= TRIGGER_CLICKS) {
      clickTimestampsRef.current = [];
      fun.openGame("snake");
      return;
    }

    clickTimestampsRef.current = recent;
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="crafted with intention"
      className="font-serif italic text-muted-foreground/50 hover:text-primary/70 transition-colors text-sm cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      crafted with intention
    </button>
  );
}
