"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Bug,
  Check,
  Gamepad2,
  Lock,
  Mail,
  RotateCcw,
  Terminal as TerminalIcon,
  Trophy,
  Unlock,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  ACCENT_PALETTE_OPTIONS,
  REWARD_MILESTONES,
  SECRETS,
  TERMINAL_THEME_OPTIONS,
  TOTAL_SECRETS,
  type SecretCategory,
} from "@/data/secrets";
import { usePageVisible } from "@/hooks/use-page-visible";
import { siteConfig } from "@/lib/site";
import { playBlip } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { useFun, type GameId } from "./fun-provider";
import { useLenis } from "./smooth-scroll-provider";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

const CATEGORY_LABELS: Record<SecretCategory, string> = {
  exploration: "Exploration",
  terminal: "Terminal",
  interaction: "Interaction",
  arcade: "Arcade",
  timing: "Timing",
};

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

export function AchievementsDrawer() {
  const {
    unlockedIds,
    isUnlocked,
    closeAchievements,
    reducedMotion,
    accentPalette,
    setAccentPalette,
    terminalTheme,
    setTerminalTheme,
    resetProgress,
    openTerminal,
    openGame,
    completedGames,
    soundEnabled,
    toggleSound,
  } = useFun();

  const lenis = useLenis();
  const pageVisible = usePageVisible();

  const [confirmingReset, setConfirmingReset] = useState<boolean>(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const skipRestoreFocusRef = useRef<boolean>(false);
  const prevOverflowRef = useRef<string>("");
  const pageVisibleRef = useRef<boolean>(pageVisible);

  pageVisibleRef.current = pageVisible;

  const unlockedCount = unlockedIds.length;
  const progressPercent = (unlockedCount / TOTAL_SECRETS) * 100;
  const isComplete = unlockedCount >= TOTAL_SECRETS;
  const terminalThemesUnlocked =
    unlockedCount >= REWARD_MILESTONES.terminalThemes;
  const accentPalettesUnlocked =
    unlockedCount >= REWARD_MILESTONES.accentPalettes;
  const vaultUnlocked = unlockedCount >= REWARD_MILESTONES.secretsVault;

  const collectorSocialLinks = siteConfig.social.filter(
    (item) => item.icon === "github" || item.icon === "linkedin"
  );

  const restoreScrollLock = useCallback(() => {
    if (typeof document !== "undefined") {
      document.body.style.overflow = prevOverflowRef.current;
    }
    if (pageVisibleRef.current) {
      lenis?.start();
    }
  }, [lenis]);

  const handleClose = useCallback(
    (skipRestoreFocus = false) => {
      if (skipRestoreFocus) {
        skipRestoreFocusRef.current = true;
      }
      restoreScrollLock();
      closeAchievements();
    },
    [closeAchievements, restoreScrollLock]
  );

  const handleOpenTerminal = useCallback(() => {
    skipRestoreFocusRef.current = true;
    restoreScrollLock();
    openTerminal();
  }, [openTerminal, restoreScrollLock]);

  const handleOpenGame = useCallback(
    (game: GameId) => {
      skipRestoreFocusRef.current = true;
      restoreScrollLock();
      openGame(game);
    },
    [openGame, restoreScrollLock]
  );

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
        !skipRestoreFocusRef.current &&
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

  // Close immediately on Escape.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose(false);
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

  const handleConfirmReset = () => {
    resetProgress();
    setConfirmingReset(false);
  };

  const handleToggleSound = () => {
    const turningOn = !soundEnabled;
    toggleSound();
    if (turningOn) {
      playBlip("click");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reducedMotion ? 0.15 : 0.2 }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose(false);
        }
      }}
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
    >
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="achievements-dialog-title"
        onKeyDown={handleDialogKeyDown}
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 32 }}
        animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
        transition={
          reducedMotion
            ? { duration: 0.15 }
            : { duration: 0.26, ease: [0.23, 1, 0.32, 1] }
        }
        className="flex h-full w-full flex-col overflow-hidden rounded-none border-l border-primary/40 bg-card text-card-foreground shadow-2xl sm:max-w-lg"
      >
        {/* Header */}
        <header className="shrink-0 border-b border-border bg-background/85 px-5 pt-[max(1.15rem,env(safe-area-inset-top))] pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none border border-primary/40 bg-primary/10 text-primary"
              >
                <Trophy className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className="font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-primary">
                    Field Notes
                  </span>
                  <span className="border border-primary/35 bg-primary/10 px-2 py-0.5 font-mono text-[11px] tabular-nums text-primary">
                    {unlockedCount} / {TOTAL_SECRETS}
                  </span>
                </div>
                <h2
                  id="achievements-dialog-title"
                  className="mt-1 truncate font-serif text-xl font-normal tracking-wide text-foreground sm:text-2xl"
                >
                  Secrets &amp; Achievements
                </h2>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleToggleSound}
                aria-pressed={soundEnabled}
                aria-label="Sound effects"
                className={cn(
                  "inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-none border px-2.5 py-1.5 font-sans text-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                  soundEnabled
                    ? "border-primary/40 bg-primary/10 text-foreground hover:border-primary hover:text-primary"
                    : "border-border bg-card text-muted-foreground hover:border-primary/60 hover:text-foreground"
                )}
              >
                {soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {soundEnabled ? "Sound: On" : "Sound: Off"}
                </span>
              </button>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => handleClose(false)}
                aria-label="Close achievements"
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-none border border-border bg-card px-2.5 py-1.5 font-sans text-xs text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                <kbd className="hidden rounded-none border border-border px-1 py-0.5 font-mono text-[10px] leading-none sm:inline-block">
                  Esc
                </kbd>
              </button>
            </div>
          </div>

          {/* Crisp gold progress bar */}
          <div className="mt-3.5">
            <div
              role="progressbar"
              aria-label="Secrets unlocked progress"
              aria-valuenow={unlockedCount}
              aria-valuemin={0}
              aria-valuemax={TOTAL_SECRETS}
              className="h-1.5 w-full overflow-hidden rounded-none bg-border/70"
            >
              <div
                className={cn(
                  "h-full bg-primary",
                  reducedMotion
                    ? "transition-none"
                    : "transition-[width] duration-300 ease-out"
                )}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </header>

        {/* Scrollable Body */}
        <div
          data-lenis-prevent
          className="custom-scrollbar min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5"
        >
          {/* 100% Collector Card */}
          {isComplete && (
            <section
              aria-label="Collector completion card"
              className="rounded-none border border-primary/50 bg-primary/10 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
                    12 / 12 Complete
                  </p>
                  <h3 className="mt-1 font-serif text-xl font-normal text-foreground">
                    Thanks for exploring
                  </h3>
                </div>
                <Trophy
                  className="h-5 w-5 shrink-0 text-primary"
                  aria-hidden="true"
                />
              </div>

              <p className="mt-2 font-sans text-xs leading-relaxed text-muted-foreground">
                You uncovered every hidden detail across the site. If you&apos;d
                like to collaborate or talk about a role, reach out directly
                below.
              </p>

              <div className="mt-3.5 flex flex-wrap gap-2">
                <a
                  href={`mailto:${siteConfig.email}`}
                  className="inline-flex items-center gap-1.5 rounded-none border border-primary/50 bg-card px-2.5 py-1.5 font-mono text-[11px] text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <Mail className="h-3 w-3 text-primary" aria-hidden="true" />
                  <span>{siteConfig.email}</span>
                </a>

                <a
                  href={siteConfig.onlineJobsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-none border border-border bg-card px-2.5 py-1.5 font-mono text-[11px] text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <span>OnlineJobs.ph</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>

                {collectorSocialLinks.map((social) => (
                  <a
                    key={social.name}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-none border border-border bg-card px-2.5 py-1.5 font-mono text-[11px] text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <span>{social.name}</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                ))}

                <Link
                  href="/contact"
                  onClick={() => handleClose(true)}
                  className="inline-flex items-center gap-1 rounded-none border border-primary bg-primary px-2.5 py-1.5 font-mono text-[11px] text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <span>Contact page</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            </section>
          )}

          {/* Rewards Section */}
          <section aria-labelledby="achievements-rewards-heading" className="space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
              <h3
                id="achievements-rewards-heading"
                className="font-sans text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground"
              >
                Cosmetic &amp; Vault Rewards
              </h3>
              <button
                type="button"
                onClick={handleOpenTerminal}
                className="inline-flex items-center gap-1.5 rounded-none border border-border bg-background px-2 py-1 font-mono text-[11px] text-muted-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <TerminalIcon className="h-3 w-3" aria-hidden="true" />
                <span>Open terminal</span>
              </button>
            </div>

            {/* Terminal Themes */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="font-sans text-xs font-medium text-foreground">
                  Terminal Themes
                </p>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {terminalThemesUnlocked
                    ? "All unlocked"
                    : `Unlocks at ${REWARD_MILESTONES.terminalThemes} secrets`}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {TERMINAL_THEME_OPTIONS.map((option) => {
                  const unlocked =
                    option.id === "espresso" || terminalThemesUnlocked;
                  const selected = terminalTheme === option.id;

                  if (!unlocked) {
                    return (
                      <button
                        key={option.id}
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="flex flex-col items-start gap-1 rounded-none border border-border/70 bg-muted/40 p-2.5 text-left opacity-70"
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="font-sans text-xs font-medium text-muted-foreground">
                            {option.label}
                          </span>
                          <Lock
                            className="h-3 w-3 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </div>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          Unlock {REWARD_MILESTONES.terminalThemes} secrets
                        </span>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setTerminalTheme(option.id)}
                      aria-pressed={selected}
                      className={cn(
                        "flex flex-col items-start gap-1 rounded-none border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                        selected
                          ? "border-primary bg-primary/10 text-foreground"
                          : "border-border bg-background hover:border-primary/60"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 font-sans text-xs font-medium">
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 shrink-0 border border-border"
                            style={{ backgroundColor: option.swatch }}
                          />
                          <span>{option.label}</span>
                        </span>
                        {selected && (
                          <Check
                            className="h-3.5 w-3.5 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <span className="font-sans text-[11px] leading-snug text-muted-foreground">
                        {option.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accent Palettes */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="font-sans text-xs font-medium text-foreground">
                  Accent Palettes
                </p>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {accentPalettesUnlocked
                    ? "All unlocked"
                    : `Unlocks at ${REWARD_MILESTONES.accentPalettes} secrets`}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ACCENT_PALETTE_OPTIONS.map((option) => {
                  const unlocked =
                    option.id === "default" || accentPalettesUnlocked;
                  const selected = accentPalette === option.id;

                  if (!unlocked) {
                    return (
                      <button
                        key={option.id}
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="flex items-center justify-between gap-2 rounded-none border border-border/70 bg-muted/40 p-2.5 text-left opacity-70"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-sans text-xs font-medium text-muted-foreground">
                            {option.label}
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                            Unlock {REWARD_MILESTONES.accentPalettes} secrets
                          </p>
                        </div>
                        <Lock
                          className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </button>
                    );
                  }

                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setAccentPalette(option.id)}
                      aria-pressed={selected}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-none border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                        selected
                          ? "border-primary bg-primary/10 text-foreground"
                          : "border-border bg-background hover:border-primary/60"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 border border-border"
                          style={{ backgroundColor: option.swatch }}
                        />
                        <div className="min-w-0">
                          <p className="truncate font-sans text-xs font-medium text-foreground">
                            {option.label}
                          </p>
                          <p className="truncate font-sans text-[11px] text-muted-foreground">
                            {option.description}
                          </p>
                        </div>
                      </div>
                      {selected && (
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hidden /secrets Vault Link & Arcade Launch */}
            <div className="space-y-2.5 pt-1">
              {vaultUnlocked ? (
                <Link
                  href="/secrets"
                  onClick={() => handleClose(true)}
                  className="flex w-full items-center justify-between gap-3 rounded-none border border-primary bg-primary/10 px-3.5 py-2.5 font-sans text-xs font-medium text-foreground transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <span className="flex items-center gap-2">
                    <Unlock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Open Secrets Vault &amp; Arcade</span>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </Link>
              ) : (
                <div className="flex items-center justify-between gap-3 rounded-none border border-border/80 bg-muted/40 px-3.5 py-2.5 text-muted-foreground">
                  <span className="flex items-center gap-2 font-sans text-xs">
                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Hidden Secrets Vault</span>
                  </span>
                  <span className="font-mono text-[11px]">
                    Unlocks at {REWARD_MILESTONES.secretsVault} secrets
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenGame("snake")}
                  className="flex items-center justify-between gap-2 rounded-none border border-border bg-background px-3 py-2 font-sans text-xs text-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <span className="flex items-center gap-1.5">
                    <Gamepad2
                      className="h-3.5 w-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>Play Snake</span>
                  </span>
                  {completedGames.includes("snake") && (
                    <Check
                      className="h-3 w-3 shrink-0 text-primary"
                      aria-label="Completed"
                    />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenGame("bug-squash")}
                  className="flex items-center justify-between gap-2 rounded-none border border-border bg-background px-3 py-2 font-sans text-xs text-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <span className="flex items-center gap-1.5">
                    <Bug
                      className="h-3.5 w-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>Play Bug Squash</span>
                  </span>
                  {completedGames.includes("bug-squash") && (
                    <Check
                      className="h-3 w-3 shrink-0 text-primary"
                      aria-label="Completed"
                    />
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* 12 Secrets List */}
          <section aria-labelledby="achievements-list-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
              <h3
                id="achievements-list-heading"
                className="font-sans text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground"
              >
                All Secrets ({SECRETS.length})
              </h3>
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                {unlockedCount} unlocked
              </span>
            </div>

            <ul className="space-y-2">
              {SECRETS.map((secret) => {
                const unlocked = isUnlocked(secret.id);

                return (
                  <li
                    key={secret.id}
                    className={cn(
                      "rounded-none border p-3 transition-colors",
                      unlocked
                        ? "border-primary/40 bg-primary/5"
                        : "border-border bg-background/70"
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              "font-serif text-base font-normal leading-snug",
                              unlocked
                                ? "text-foreground"
                                : "text-muted-foreground"
                            )}
                          >
                            {unlocked ? secret.title : "Locked Secret"}
                          </span>
                          <span className="border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                            {CATEGORY_LABELS[secret.category]}
                          </span>
                        </div>
                        <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">
                          {unlocked ? secret.triggerDescription : secret.hint}
                        </p>
                      </div>

                      <div
                        aria-hidden="true"
                        className={cn(
                          "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-none border",
                          unlocked
                            ? "border-primary/40 bg-primary/15 text-primary"
                            : "border-border bg-muted/40 text-muted-foreground"
                        )}
                      >
                        {unlocked ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Lock className="h-3 w-3" />
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {/* Footer Bar */}
        <footer className="shrink-0 border-t border-border bg-background/90 px-5 pt-3 pb-[max(0.9rem,env(safe-area-inset-bottom))]">
          {confirmingReset ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-sans text-xs text-muted-foreground">
                Clear unlocked secrets and rewards?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="rounded-none border border-destructive/60 bg-destructive/15 px-3 py-1.5 font-sans text-xs font-medium text-destructive transition-colors hover:bg-destructive hover:text-destructive-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  Confirm reset?
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="rounded-none border border-border bg-card px-3 py-1.5 font-sans text-xs text-foreground transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] text-muted-foreground">
                Saved locally in browser
              </span>
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="inline-flex items-center gap-1.5 rounded-none border border-border bg-card px-3 py-1.5 font-sans text-xs text-muted-foreground transition-colors hover:border-destructive/60 hover:text-destructive focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Reset local progress</span>
              </button>
            </div>
          )}
        </footer>
      </motion.div>
    </motion.div>
  );
}
