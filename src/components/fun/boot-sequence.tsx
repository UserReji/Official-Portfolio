"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useFun } from "@/components/fun/fun-provider";
import { siteConfig } from "@/lib/site";
import { safeGetItem, safeSetItem } from "@/lib/storage";
import { cn } from "@/lib/utils";

const SESSION_KEY = "rj:boot-seen-session";
const LOCAL_KEY = "rj:boot-seen";
const AUTO_DISMISS_MS = 1350;

export function BootSequence() {
  const { hydrated, funMode, reducedMotion, pageVisible } = useFun();
  const pathname = usePathname();
  const [visible, setVisible] = useState<boolean>(false);
  const [progressStarted, setProgressStarted] = useState<boolean>(false);

  const dismiss = useCallback(() => {
    setVisible(false);
  }, []);

  useEffect(() => {
    if (
      !hydrated ||
      !funMode ||
      reducedMotion ||
      !pageVisible ||
      pathname !== "/"
    ) {
      return;
    }

    if (
      safeGetItem(SESSION_KEY, "session") !== null ||
      safeGetItem(LOCAL_KEY, "local") !== null
    ) {
      return;
    }

    safeSetItem(SESSION_KEY, "1", "session");
    safeSetItem(LOCAL_KEY, "1", "local");
    setVisible(true);
  }, [hydrated, funMode, pathname, pageVisible, reducedMotion]);

  useEffect(() => {
    if (visible && (!funMode || reducedMotion || pathname !== "/")) {
      setVisible(false);
    }
  }, [funMode, pathname, reducedMotion, visible]);

  useEffect(() => {
    if (!visible) {
      setProgressStarted(false);
      return;
    }

    const rafId = window.requestAnimationFrame(() => {
      setProgressStarted(true);
    });

    const timeoutId = window.setTimeout(() => {
      setVisible(false);
    }, AUTO_DISMISS_MS);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" ||
        event.key === " " ||
        event.key === "Enter"
      ) {
        event.preventDefault();
        setVisible(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [visible]);

  if (!visible) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Portfolio boot sequence"
      onClick={dismiss}
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 backdrop-blur-md pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="max-w-md w-full min-w-0 border border-primary/40 bg-[#1A1512] p-5 text-[#F0EDE8] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-primary/25 pb-3">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-[#D4B896]"
              aria-hidden="true"
            />
            <span className="truncate font-sans text-xs font-medium uppercase tracking-[0.14em] text-[#D4B896]">
              {siteConfig.name}
            </span>
          </div>
          <button
            type="button"
            aria-label="Skip intro sequence"
            onClick={dismiss}
            className="shrink-0 border border-primary/40 bg-[#231F1C] px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-[#F0EDE8] transition-colors hover:border-[#D4B896] hover:text-[#D4B896] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4B896]"
          >
            Skip
          </button>
        </div>

        <div className="mt-4 space-y-2 font-mono text-xs leading-relaxed text-[#F0EDE8]/90">
          <p className="min-w-0 break-words">
            <span className="text-[#D4B896]">&gt; </span>
            Initializing portfolio...
          </p>
          <p className="min-w-0 break-words text-[#F0EDE8]/80">
            <span className="text-[#D4B896]">&gt; </span>
            Stack: Laravel · Next.js · MySQL · ESP32
          </p>
          <p className="min-w-0 break-words">
            <span className="text-[#D4B896]">&gt; </span>
            Ready — press{" "}
            <kbd className="border border-primary/40 bg-[#231F1C] px-1 py-0.5 text-[10px] text-[#D4B896]">
              /
            </kbd>{" "}
            for terminal
          </p>
        </div>

        <div
          className="mt-4 h-0.5 w-full overflow-hidden bg-[#2E2924]"
          aria-hidden="true"
        >
          <div
            className={cn(
              "h-full w-full origin-left bg-gradient-to-r from-[#9E7E5A] to-[#D4B896] transition-transform duration-[1300ms] ease-linear",
              progressStarted ? "scale-x-100" : "scale-x-0"
            )}
          />
        </div>
      </div>
    </div>
  );
}
