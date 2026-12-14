"use client";

import {
  useCallback,
  useEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { Bug, Check, Gamepad2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFun, type GameId } from "./fun-provider";
import { useLenis } from "./smooth-scroll-provider";

const PacketSnake = dynamic(
  () => import("./games/packet-snake").then((m) => m.PacketSnake),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[360px] items-center justify-center border border-border/70 bg-background/60 p-6 font-mono text-xs text-muted-foreground">
        Loading Packet Snake...
      </div>
    ),
  }
);

const BugSquash = dynamic(
  () => import("./games/bug-squash").then((m) => m.BugSquash),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[360px] items-center justify-center border border-border/70 bg-background/60 p-6 font-mono text-xs text-muted-foreground">
        Loading Bug Squash...
      </div>
    ),
  }
);

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

const GAME_TABS: ReadonlyArray<{
  id: GameId;
  label: string;
  icon: typeof Gamepad2;
}> = [
  { id: "snake", label: "Packet Snake", icon: Gamepad2 },
  { id: "bug-squash", label: "Bug Squash", icon: Bug },
];

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  ).filter(
    (el) =>
      !el.hasAttribute("disabled") &&
      el.getAttribute("aria-hidden") !== "true" &&
      el.offsetParent !== null
  );
}

export function GameModal() {
  const {
    activeGame,
    openGame,
    closeGame,
    reducedMotion,
    recordGameComplete,
    completedGames,
    pageVisible,
  } = useFun();

  const lenis = useLenis();

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const prevOverflowRef = useRef<string>("");
  const pageVisibleRef = useRef<boolean>(pageVisible);

  pageVisibleRef.current = pageVisible;

  const restoreScrollLock = useCallback(() => {
    if (typeof document !== "undefined") {
      document.body.style.overflow = prevOverflowRef.current;
    }
    if (pageVisibleRef.current) {
      lenis?.start();
    }
  }, [lenis]);

  const handleClose = useCallback(() => {
    restoreScrollLock();
    closeGame();
  }, [closeGame, restoreScrollLock]);

  // Capture focus on mount, focus close button, and restore focus on unmount.
  useEffect(() => {
    const active = document.activeElement;
    previousFocusRef.current =
      active instanceof HTMLElement ? active : null;

    const rafId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus({ preventScroll: true });
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      if (
        previousFocusRef.current &&
        previousFocusRef.current.isConnected
      ) {
        previousFocusRef.current.focus({ preventScroll: true });
      }
    };
  }, []);

  // Lock body scroll while open.
  useEffect(() => {
    prevOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflowRef.current;
    };
  }, []);

  // Pause Lenis smooth scroll while open, resuming only if page is visible.
  useEffect(() => {
    if (!lenis) {
      return;
    }
    lenis.stop();
    return () => {
      if (pageVisibleRef.current) {
        lenis.start();
      }
    };
  }, [lenis]);

  // Close on Escape.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [handleClose]);

  // Trap Tab / Shift+Tab within the dialog container.
  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab" || !dialogRef.current) {
      return;
    }

    const focusables = getFocusableElements(dialogRef.current);
    if (focusables.length === 0) {
      event.preventDefault();
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;

    if (!dialogRef.current.contains(active)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
      return;
    }

    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if (!activeGame) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reducedMotion ? 0.15 : 0.2 }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
    >
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="arcade-dialog-title"
        onKeyDown={handleDialogKeyDown}
        initial={
          reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.99 }
        }
        animate={
          reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
        }
        transition={
          reducedMotion
            ? { duration: 0.15 }
            : { duration: 0.22, ease: [0.23, 1, 0.32, 1] }
        }
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-none border border-primary/45 bg-card text-card-foreground shadow-2xl"
      >
        {/* Header Bar */}
        <header className="shrink-0 border-b border-border bg-background/90 px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center border border-primary/40 bg-primary/10 text-primary"
              >
                <Gamepad2 className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
                  Portfolio Mini-Games
                </span>
                <h2
                  id="arcade-dialog-title"
                  className="font-serif text-lg font-normal leading-tight tracking-wide text-foreground sm:text-xl"
                >
                  Arcade
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <nav
                aria-label="Arcade games"
                className="flex items-center gap-1.5"
              >
                {GAME_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeGame === tab.id;
                  const isCompleted = completedGames.includes(tab.id);

                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => openGame(tab.id)}
                      aria-pressed={isActive}
                      className={cn(
                        "inline-flex min-h-[34px] items-center gap-1.5 rounded-none border px-2.5 py-1.5 font-sans text-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                        isActive
                          ? "border-primary bg-primary/15 text-foreground"
                          : "border-border bg-card text-muted-foreground hover:border-primary/60 hover:text-foreground"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-3.5 w-3.5 shrink-0",
                          isActive ? "text-primary" : "text-muted-foreground"
                        )}
                        aria-hidden="true"
                      />
                      <span>{tab.label}</span>
                      {isCompleted && (
                        <Check
                          className="h-3 w-3 shrink-0 text-primary"
                          aria-label="Completed"
                        />
                      )}
                    </button>
                  );
                })}
              </nav>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={handleClose}
                aria-label="Close arcade"
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-none border border-border bg-card px-2.5 py-1.5 font-sans text-xs text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                <kbd className="hidden rounded-none border border-border px-1 py-0.5 font-mono text-[10px] leading-none sm:inline-block">
                  Esc
                </kbd>
              </button>
            </div>
          </div>
        </header>

        {/* Active Game Viewport */}
        <div
          data-lenis-prevent
          className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-4 sm:p-5"
        >
          {activeGame === "snake" ? (
            <PacketSnake
              key="snake"
              onComplete={() => recordGameComplete("snake")}
              onSwitchGame={openGame}
              onClose={handleClose}
            />
          ) : (
            <BugSquash
              key="bug-squash"
              onComplete={() => recordGameComplete("bug-squash")}
              onSwitchGame={openGame}
              onClose={handleClose}
            />
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
