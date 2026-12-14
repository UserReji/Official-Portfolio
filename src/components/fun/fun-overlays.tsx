"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Terminal, Trophy } from "lucide-react";
import { TOTAL_SECRETS } from "@/data/secrets";
import { cn } from "@/lib/utils";
import { useFun } from "./fun-provider";
import { SecretListeners } from "./secret-listeners";

const TerminalOverlay = dynamic(
  () => import("./terminal-overlay").then((m) => m.TerminalOverlay),
  { ssr: false }
);

const AchievementsDrawer = dynamic(
  () => import("./achievements-drawer").then((m) => m.AchievementsDrawer),
  { ssr: false }
);

const GameModal = dynamic(
  () => import("./game-modal").then((m) => m.GameModal),
  { ssr: false }
);

const BootSequence = dynamic(
  () => import("./boot-sequence").then((m) => m.BootSequence),
  { ssr: false }
);

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tagName = target.tagName.toLowerCase();
  return (
    tagName === "input" ||
    tagName === "textarea" ||
    tagName === "select" ||
    target.isContentEditable
  );
}

export function FunOverlays() {
  const {
    hydrated,
    funMode,
    terminalOpen,
    openTerminal,
    achievementsOpen,
    openAchievements,
    unlockedIds,
    activeGame,
  } = useFun();
  const pathname = usePathname();

  const isEnabled = hydrated && funMode;
  const isAdmin = pathname.startsWith("/admin");
  const overlayActive = terminalOpen || achievementsOpen || activeGame !== null;

  const terminalBtnRef = useRef<HTMLButtonElement | null>(null);
  const trophyBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastFloatingTriggerRef = useRef<"terminal" | "achievements" | null>(null);
  const wasOverlayActiveRef = useRef<boolean>(false);

  useEffect(() => {
    const wasActive = wasOverlayActiveRef.current;
    wasOverlayActiveRef.current = overlayActive;

    if (!wasActive || overlayActive || !isEnabled || isAdmin) {
      return;
    }

    const trigger = lastFloatingTriggerRef.current;
    lastFloatingTriggerRef.current = null;
    if (!trigger) {
      return;
    }

    const rafId = window.requestAnimationFrame(() => {
      const active = document.activeElement;
      if (active && active !== document.body && active !== document.documentElement) {
        return;
      }
      const target =
        trigger === "achievements"
          ? trophyBtnRef.current
          : terminalBtnRef.current;
      target?.focus({ preventScroll: true });
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isAdmin, isEnabled, overlayActive]);

  useEffect(() => {
    if (!isEnabled || isAdmin || terminalOpen || achievementsOpen || activeGame) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.isComposing
      ) {
        return;
      }

      if (event.key !== "/" && event.key !== "`") {
        return;
      }

      if (isEditableTarget(event.target)) {
        return;
      }

      event.preventDefault();
      openTerminal();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    achievementsOpen,
    activeGame,
    isAdmin,
    isEnabled,
    openTerminal,
    terminalOpen,
  ]);

  if (!isEnabled) {
    return null;
  }

  return (
    <>
      <SecretListeners />

      {!isAdmin && (
        <div
          aria-hidden={overlayActive || undefined}
          className={cn(
            "fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-40 flex items-center gap-2 transition-opacity duration-150",
            overlayActive ? "pointer-events-none opacity-0" : "opacity-100"
          )}
        >
          <button
            ref={terminalBtnRef}
            type="button"
            tabIndex={overlayActive ? -1 : undefined}
            onClick={() => {
              lastFloatingTriggerRef.current = "terminal";
              openTerminal();
            }}
            aria-label="Open interactive terminal"
            aria-keyshortcuts="/ `"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-none border border-primary/40 bg-card/90 px-3.5 py-2 font-sans text-xs tracking-wide text-foreground shadow-lg backdrop-blur-md transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Terminal
              className="h-3.5 w-3.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>Terminal</span>
            <kbd className="hidden rounded-none border border-border/80 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-foreground sm:inline-block">
              /
            </kbd>
          </button>

          <button
            ref={trophyBtnRef}
            type="button"
            tabIndex={overlayActive ? -1 : undefined}
            onClick={() => {
              lastFloatingTriggerRef.current = "achievements";
              openAchievements();
            }}
            aria-label={`Open achievements (${unlockedIds.length} of ${TOTAL_SECRETS} unlocked)`}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-none border border-primary/40 bg-card/90 px-3 py-2 font-sans text-xs tracking-wide text-foreground shadow-lg backdrop-blur-md transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Trophy
              className="h-3.5 w-3.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] leading-none tabular-nums">
              {unlockedIds.length}/{TOTAL_SECRETS}
            </span>
          </button>
        </div>
      )}

      {isEnabled && pathname === "/" && <BootSequence />}
      {terminalOpen && <TerminalOverlay />}
      {achievementsOpen && <AchievementsDrawer />}
      {activeGame !== null && <GameModal />}
    </>
  );
}
