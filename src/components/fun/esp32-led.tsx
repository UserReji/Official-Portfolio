"use client";

import { useEffect, useRef, useState } from "react";
import { useOptionalFun } from "@/components/fun/fun-provider";
import { playBlip } from "@/lib/sound";
import { cn } from "@/lib/utils";

interface MorseStep {
  lit: boolean;
  durationMs: number;
}

const UNIT_MS = 160;

// Morse code for "RJ": R (.-.) + letter gap + J (.---) + word gap
const MORSE_RJ_STEPS: readonly MorseStep[] = [
  // R: . - .
  { lit: true, durationMs: UNIT_MS },
  { lit: false, durationMs: UNIT_MS },
  { lit: true, durationMs: UNIT_MS * 3 },
  { lit: false, durationMs: UNIT_MS },
  { lit: true, durationMs: UNIT_MS },
  // Letter gap (3 units)
  { lit: false, durationMs: UNIT_MS * 3 },
  // J: . - - -
  { lit: true, durationMs: UNIT_MS },
  { lit: false, durationMs: UNIT_MS },
  { lit: true, durationMs: UNIT_MS * 3 },
  { lit: false, durationMs: UNIT_MS },
  { lit: true, durationMs: UNIT_MS * 3 },
  { lit: false, durationMs: UNIT_MS },
  { lit: true, durationMs: UNIT_MS * 3 },
  // Word gap (7 units)
  { lit: false, durationMs: UNIT_MS * 7 },
];

export function Esp32Led() {
  const fun = useOptionalFun();
  const hydrated = fun?.hydrated ?? false;
  const funMode = fun?.funMode ?? false;
  const reducedMotion = fun?.reducedMotion ?? false;
  const pageVisible = fun?.pageVisible ?? true;
  const unlock = fun?.unlock;
  const unlocked = fun?.isUnlocked("esp32-morse") ?? false;

  const [lit, setLit] = useState(false);
  const [confirmFlash, setConfirmFlash] = useState(false);
  const flashTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimeoutRef.current !== null) {
        window.clearTimeout(flashTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!hydrated || !funMode || reducedMotion || !pageVisible) {
      setLit(false);
      return;
    }

    let cancelled = false;
    let timeoutId: number | null = null;
    let stepIndex = 0;

    const runStep = () => {
      if (cancelled) {
        return;
      }
      const step = MORSE_RJ_STEPS[stepIndex];
      setLit(step.lit);
      stepIndex = (stepIndex + 1) % MORSE_RJ_STEPS.length;
      timeoutId = window.setTimeout(runStep, step.durationMs);
    };

    runStep();

    return () => {
      cancelled = true;
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      setLit(false);
    };
  }, [hydrated, funMode, reducedMotion, pageVisible]);

  if (!hydrated || !funMode) {
    return null;
  }

  const isLit = reducedMotion ? true : lit;

  const handleClick = () => {
    if (fun?.soundEnabled) {
      playBlip("click");
    }
    unlock?.("esp32-morse");
    if (!reducedMotion) {
      if (flashTimeoutRef.current !== null) {
        window.clearTimeout(flashTimeoutRef.current);
      }
      setConfirmFlash(true);
      flashTimeoutRef.current = window.setTimeout(() => {
        setConfirmFlash(false);
        flashTimeoutRef.current = null;
      }, 650);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="ESP32 GPIO2 Morse status LED"
      title={
        unlocked
          ? "GPIO2 · Morse 'RJ' decoded"
          : "GPIO2 · Blinking status LED"
      }
      className={cn(
        "inline-flex items-center gap-1.5 min-h-[36px] px-2 py-1 font-mono text-[10px] tracking-[0.12em] uppercase text-muted-foreground/75 hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
        confirmFlash && "ring-1 ring-primary/60 text-primary"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "h-[7px] w-[7px] rounded-full transition-opacity duration-75 bg-primary",
          isLit
            ? "opacity-100 shadow-[0_0_8px_hsl(var(--primary)/0.85)]"
            : "opacity-25",
          confirmFlash && "ring-2 ring-primary/60 ring-offset-1 ring-offset-background"
        )}
      />
      <span>GPIO2</span>
    </button>
  );
}
