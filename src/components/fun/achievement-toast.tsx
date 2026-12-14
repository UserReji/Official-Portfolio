"use client";

import { useEffect, useRef, useState, type FocusEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Trophy, X } from "lucide-react";
import { useFun } from "./fun-provider";

const AUTO_DISMISS_MS = 5000;

export function AchievementToast() {
  const { activeToast, dismissToast, reducedMotion, funMode, pageVisible } =
    useFun();
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isFocusedWithin, setIsFocusedWithin] = useState<boolean>(false);
  const remainingMsRef = useRef<number>(AUTO_DISMISS_MS);

  const activeToastId = activeToast?.id ?? null;
  const isPaused = isHovered || isFocusedWithin || !pageVisible;

  useEffect(() => {
    remainingMsRef.current = AUTO_DISMISS_MS;
    setIsHovered(false);
    setIsFocusedWithin(false);
  }, [activeToastId]);

  useEffect(() => {
    if (!funMode || !activeToast || isPaused) {
      return;
    }

    const delay = Math.max(0, remainingMsRef.current);
    const startedAt = Date.now();

    const timeoutId = window.setTimeout(() => {
      dismissToast();
    }, delay);

    return () => {
      const elapsed = Date.now() - startedAt;
      remainingMsRef.current = Math.max(0, remainingMsRef.current - elapsed);
      window.clearTimeout(timeoutId);
    };
  }, [funMode, activeToast, isPaused, dismissToast]);

  useEffect(() => {
    if (!funMode || !activeToast) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        dismissToast();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [funMode, activeToast, dismissToast]);

  if (!funMode) {
    return null;
  }

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    const nextFocused = event.relatedTarget;
    if (
      nextFocused instanceof Node &&
      event.currentTarget.contains(nextFocused)
    ) {
      return;
    }
    setIsFocusedWithin(false);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] right-[max(1rem,env(safe-area-inset-right))] sm:left-auto sm:w-full sm:max-w-sm z-[60] pointer-events-none"
    >
      <AnimatePresence mode="wait">
        {activeToast && (
          <motion.div
            key={activeToast.id}
            initial={
              reducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }
            }
            animate={
              reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }
            }
            transition={
              reducedMotion
                ? { duration: 0.15 }
                : { duration: 0.28, ease: [0.23, 1, 0.32, 1] }
            }
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onFocus={() => setIsFocusedWithin(true)}
            onBlur={handleBlur}
            className="pointer-events-auto relative w-full overflow-hidden rounded-none border border-primary/40 bg-card/95 text-card-foreground shadow-xl backdrop-blur-xl"
          >
            <div
              aria-hidden="true"
              className="h-[2px] w-full bg-gradient-to-r from-primary/80 via-accent to-primary/35"
            />
            <div className="flex items-start gap-3.5 p-4">
              <div
                aria-hidden="true"
                className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-none border border-primary/35 bg-primary/10 text-primary"
              >
                <Trophy className="h-4 w-4" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-sans text-[10px] font-medium uppercase tracking-[0.2em] leading-tight text-primary">
                  Achievement Unlocked
                </p>
                <p className="mt-1 font-serif text-lg font-normal leading-snug text-foreground">
                  {activeToast.title}
                </p>
                {activeToast.description && (
                  <p className="mt-0.5 font-sans text-xs leading-relaxed text-muted-foreground">
                    {activeToast.description}
                  </p>
                )}
                {activeToast.reward && (
                  <p className="mt-1.5 font-sans text-[11px] font-medium tracking-wide text-primary">
                    {activeToast.reward}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={dismissToast}
                aria-label="Dismiss notification"
                className="shrink-0 rounded-none p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
