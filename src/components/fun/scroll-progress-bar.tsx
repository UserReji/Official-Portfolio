"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { useFun } from "@/components/fun/fun-provider";

function applyScrollProgress(bar: HTMLDivElement | null): void {
  if (!bar) {
    return;
  }

  const scrollableHeight =
    document.documentElement.scrollHeight - window.innerHeight;
  const progress =
    scrollableHeight > 0
      ? Math.min(1, Math.max(0, window.scrollY / scrollableHeight))
      : 0;

  bar.style.transform = `scaleX(${progress})`;
}

export function ScrollProgressBar() {
  const { funMode, pageVisible, hydrated } = useFun();
  const pathname = usePathname();
  const barRef = React.useRef<HTMLDivElement | null>(null);
  const pageVisibleRef = React.useRef<boolean>(pageVisible);

  const isActive = hydrated && funMode;

  React.useEffect(() => {
    if (!isActive) {
      return;
    }

    let rafId: number | null = null;

    const updateProgress = () => {
      rafId = null;

      if (!pageVisibleRef.current) {
        return;
      }

      applyScrollProgress(barRef.current);
    };

    const scheduleUpdate = () => {
      if (!pageVisibleRef.current || rafId !== null) {
        return;
      }
      rafId = window.requestAnimationFrame(updateProgress);
    };

    scheduleUpdate();

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [isActive]);

  React.useEffect(() => {
    pageVisibleRef.current = pageVisible;

    if (!isActive || !pageVisible) {
      return;
    }

    const rafId = window.requestAnimationFrame(() => {
      applyScrollProgress(barRef.current);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isActive, pageVisible, pathname]);

  if (!isActive) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-border/20 overflow-hidden"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-primary/60 via-primary to-[var(--gold-light)] will-change-transform"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}
