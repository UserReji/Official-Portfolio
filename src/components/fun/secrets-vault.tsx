"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Briefcase,
  Bug,
  Check,
  CheckCircle2,
  Gamepad2,
  Lock,
  Mail,
  Palette,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  Trophy,
} from "lucide-react";
import {
  useOptionalFun,
  type GameId,
} from "@/components/fun/fun-provider";
import {
  ACCENT_PALETTE_OPTIONS,
  REWARD_MILESTONES,
  SECRETS,
  TERMINAL_THEME_OPTIONS,
  TOTAL_SECRETS,
  type SecretCategory,
} from "@/data/secrets";
import { getGameHighScore } from "@/lib/game-facts";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<SecretCategory, string> = {
  exploration: "Exploration",
  terminal: "Terminal",
  interaction: "Interaction",
  arcade: "Arcade",
  timing: "Timing",
};

interface ArcadeGamePreview {
  id: GameId;
  title: string;
  tagline: string;
  description: string;
  icon: typeof Gamepad2;
}

const ARCADE_GAMES: readonly ArcadeGamePreview[] = [
  {
    id: "snake",
    title: "Packet Snake",
    tagline: "Network Grid Runner",
    description:
      "Route data packets across the grid, pick up payloads, and avoid colliding with your own trail.",
    icon: Gamepad2,
  },
  {
    id: "bug-squash",
    title: "Bug Squash",
    tagline: "QA Reflex Sprint",
    description:
      "Spot and squash rogue runtime bugs before they ship to production under a tightening clock.",
    icon: Bug,
  },
];

export function SecretsVault() {
  const fun = useOptionalFun();
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [highScores, setHighScores] = useState<Record<GameId, number>>({
    snake: 0,
    "bug-squash": 0,
  });

  const funHydrated = fun?.hydrated ?? false;
  const funActiveGame = fun?.activeGame ?? null;
  const funCompletedCount = fun?.completedGames.length ?? 0;

  useEffect(() => {
    if (!funHydrated) {
      return;
    }
    setHighScores({
      snake: getGameHighScore("snake"),
      "bug-squash": getGameHighScore("bug-squash"),
    });
  }, [funHydrated, funActiveGame, funCompletedCount]);

  if (!fun || !fun.hydrated) {
    return (
      <section
        aria-label="Loading Secrets Vault"
        className="pt-32 pb-24 px-6 sm:px-10 lg:px-16 relative overflow-hidden"
      >
        <div className="container mx-auto max-w-6xl space-y-10 animate-pulse">
          <div className="space-y-4 max-w-2xl">
            <div className="h-3 w-28 bg-muted/70" />
            <div className="h-11 w-3/4 bg-muted/70" />
            <div className="h-4 w-full max-w-lg bg-muted/60" />
          </div>
          <div className="h-32 w-full border border-border/60 bg-card/50" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-64 border border-border/60 bg-card/50" />
            <div className="h-64 border border-border/60 bg-card/50" />
          </div>
        </div>
      </section>
    );
  }

  const {
    funMode,
    setFunMode,
    unlockedIds,
    isUnlocked,
    accentPalette,
    setAccentPalette,
    terminalTheme,
    setTerminalTheme,
    openTerminal,
    openAchievements,
    openGame,
    completedGames,
    resetProgress,
  } = fun;

  if (!funMode) {
    return (
      <section className="pt-32 pb-24 px-6 sm:px-10 lg:px-16 relative overflow-hidden">
        <div className="container mx-auto max-w-2xl">
          <div className="border border-border/80 bg-card/90 p-8 sm:p-12 text-center shadow-sm space-y-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center border border-primary/30 bg-primary/5 text-primary">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-3">
              <p className="font-sans text-xs tracking-[0.22em] uppercase text-primary">
                Hidden Vault
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-normal text-foreground">
                Fun Mode is currently turned off
              </h1>
              <p className="font-sans text-sm leading-relaxed text-muted-foreground max-w-md mx-auto">
                The Secrets Vault, interactive terminal, cosmetic palettes, and
                arcade previews stay tucked away while Fun Mode is off. Turn it
                back on anytime to pick up right where you left off.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setFunMode(true)}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 border border-primary bg-primary px-5 py-2.5 font-sans text-xs font-medium tracking-[0.14em] uppercase text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Enable Fun Mode</span>
              </button>
              <Link
                href="/"
                className="inline-flex min-h-[42px] items-center justify-center gap-2 border border-border bg-background/70 px-5 py-2.5 font-sans text-xs tracking-[0.14em] uppercase text-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back home</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const unlockedCount = unlockedIds.length;
  const progressPct = Math.min(
    100,
    Math.round((unlockedCount / TOTAL_SECRETS) * 100)
  );
  const allSecretsUnlocked = unlockedCount >= TOTAL_SECRETS;
  const palettesUnlocked = unlockedCount >= REWARD_MILESTONES.accentPalettes;
  const terminalThemesUnlocked =
    unlockedCount >= REWARD_MILESTONES.terminalThemes;

  const githubLink = siteConfig.social.find(
    (item) => item.name.toLowerCase() === "github"
  );
  const linkedinLink = siteConfig.social.find(
    (item) => item.name.toLowerCase() === "linkedin"
  );

  const handleConfirmReset = () => {
    resetProgress();
    setConfirmingReset(false);
  };

  return (
    <section className="pt-32 pb-24 px-6 sm:px-10 lg:px-16 relative overflow-hidden">
      <div className="container mx-auto max-w-6xl space-y-12 min-w-0">
        {/* Hero Header */}
        <header className="space-y-6 border-b border-border/70 pb-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="font-sans text-xs tracking-[0.22em] uppercase text-primary label-line">
              Hidden Vault
            </p>
            <Link
              href="/"
              className="inline-flex min-h-[36px] items-center gap-1.5 border border-border/80 bg-card/70 px-3 py-1.5 font-sans text-xs tracking-[0.12em] uppercase text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Back home</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] gap-6 lg:items-end">
            <div className="space-y-3 min-w-0">
              <h1 className="font-serif text-4xl sm:text-5xl font-normal tracking-tight text-foreground">
                Secrets &amp; Cosmetic Studio
              </h1>
              <p className="font-sans text-sm sm:text-base leading-relaxed text-muted-foreground max-w-2xl">
                Every hidden interaction across the portfolio unlocks new
                collector milestones, site-wide accent palettes, and terminal
                skins stored locally in your browser.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => openTerminal()}
                className="inline-flex min-h-[40px] items-center gap-2 border border-primary/50 bg-primary/10 px-4 py-2 font-sans text-xs tracking-[0.14em] uppercase text-foreground transition-colors hover:border-primary hover:bg-primary/15 hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <Terminal className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Open Terminal</span>
              </button>
              <button
                type="button"
                onClick={openAchievements}
                className="inline-flex min-h-[40px] items-center gap-2 border border-border bg-card/80 px-4 py-2 font-sans text-xs tracking-[0.14em] uppercase text-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <Award className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Achievements</span>
              </button>
            </div>
          </div>

          {/* Live Progress Bar */}
          <div className="border border-border/80 bg-card/80 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-sans text-xs tracking-[0.16em] uppercase text-muted-foreground">
                Vault Completion
              </span>
              <span className="font-mono text-sm font-medium text-foreground">
                {unlockedCount} / {TOTAL_SECRETS}
                <span className="ml-2 text-xs text-muted-foreground">
                  ({progressPct}%)
                </span>
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Secrets unlocked progress"
              aria-valuemin={0}
              aria-valuemax={TOTAL_SECRETS}
              aria-valuenow={unlockedCount}
              className="h-2 w-full overflow-hidden bg-muted"
            >
              <div
                className="h-full bg-primary transition-all duration-500 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </header>

        {/* 100% Collector Card */}
        {allSecretsUnlocked ? (
          <section
            aria-label="100% Collector Reward"
            className="border border-primary/60 bg-card p-6 sm:p-8 shadow-sm space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-primary/40 bg-primary/10 text-primary">
                  <Trophy className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1 min-w-0">
                  <p className="font-sans text-[11px] tracking-[0.2em] uppercase text-primary">
                    12 / 12 Collector Milestone
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-normal text-foreground">
                    Thanks for exploring
                  </h2>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 border border-primary/40 bg-primary/10 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-primary">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>100% Complete</span>
              </span>
            </div>

            <p className="font-sans text-sm leading-relaxed text-muted-foreground max-w-3xl">
              You found every hidden detail across the portfolio. If you
              enjoyed exploring how this site was put together and want to talk
              about a role, project, or collaboration, here are the fastest ways
              to reach Robert John directly.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={`mailto:${siteConfig.email}`}
                className="inline-flex min-h-[40px] items-center gap-2 border border-primary bg-primary px-4 py-2 font-sans text-xs tracking-[0.12em] uppercase text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{siteConfig.email}</span>
              </a>

              {siteConfig.onlineJobsUrl && (
                <a
                  href={siteConfig.onlineJobsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 border border-border bg-background/70 px-4 py-2 font-sans text-xs tracking-[0.12em] uppercase text-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>OnlineJobs.ph</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              )}

              {githubLink && (
                <a
                  href={githubLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 border border-border bg-background/70 px-4 py-2 font-sans text-xs tracking-[0.12em] uppercase text-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              )}

              {linkedinLink && (
                <a
                  href={linkedinLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 border border-border bg-background/70 px-4 py-2 font-sans text-xs tracking-[0.12em] uppercase text-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              )}

              <Link
                href="/contact"
                className="inline-flex min-h-[40px] items-center gap-1.5 border border-border bg-background/70 px-4 py-2 font-sans text-xs tracking-[0.12em] uppercase text-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <span>Contact Page</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </section>
        ) : (
          <section
            aria-label="Collector Finale Preview"
            className="border border-dashed border-border/90 bg-card/50 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-border bg-muted/50 text-muted-foreground">
                <Lock className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="space-y-1 min-w-0">
                <p className="font-sans text-[11px] tracking-[0.2em] uppercase text-muted-foreground">
                  Locked until 12/12
                </p>
                <h2 className="font-serif text-xl sm:text-2xl font-normal text-foreground">
                  100% Collector Finale
                </h2>
                <p className="font-sans text-sm text-muted-foreground">
                  Unlock all {TOTAL_SECRETS} secrets to reveal the collector
                  note and direct contact shortcuts ({TOTAL_SECRETS - unlockedCount}{" "}
                  remaining).
                </p>
              </div>
            </div>
            <span className="self-start sm:self-center shrink-0 border border-border/80 bg-background/70 px-3 py-1 font-mono text-xs text-muted-foreground">
              {unlockedCount} / {TOTAL_SECRETS}
            </span>
          </section>
        )}

        {/* Cosmetic Studio */}
        <section aria-labelledby="cosmetic-studio-heading" className="space-y-6">
          <div className="space-y-1.5">
            <p className="font-sans text-xs tracking-[0.2em] uppercase text-primary">
              Cosmetic Studio
            </p>
            <h2
              id="cosmetic-studio-heading"
              className="font-serif text-3xl font-normal text-foreground"
            >
              Palettes &amp; Terminal Skins
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Accent Palettes */}
            <div className="border border-border/80 bg-card/85 p-6 space-y-5 min-w-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Palette
                      className="h-4 w-4 text-primary shrink-0"
                      aria-hidden="true"
                    />
                    <h3 className="font-serif text-2xl font-normal text-foreground">
                      Accent Palettes
                    </h3>
                  </div>
                  <p className="font-sans text-xs text-muted-foreground">
                    Applies a site-wide editorial accent while Fun Mode is on.
                  </p>
                </div>

                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider",
                    palettesUnlocked
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border bg-muted/40 text-muted-foreground"
                  )}
                >
                  {palettesUnlocked ? (
                    <>
                      <Check className="h-3 w-3" aria-hidden="true" />
                      <span>All unlocked</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      <span>
                        Unlocks at {REWARD_MILESTONES.accentPalettes} secrets
                      </span>
                    </>
                  )}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ACCENT_PALETTE_OPTIONS.map((option) => {
                  const isAlwaysAvailable = option.id === "default";
                  const isAvailable = isAlwaysAvailable || palettesUnlocked;
                  const isSelected = accentPalette === option.id;

                  return (
                    <button
                      key={option.id}
                      type="button"
                      disabled={!isAvailable}
                      aria-pressed={isSelected}
                      onClick={() => {
                        if (isAvailable) {
                          setAccentPalette(option.id);
                        }
                      }}
                      className={cn(
                        "flex items-start gap-3 border p-3.5 text-left transition-colors min-w-0",
                        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                        isSelected
                          ? "border-primary bg-primary/10"
                          : isAvailable
                          ? "border-border/80 bg-background/60 hover:border-primary/60"
                          : "cursor-not-allowed border-border/60 bg-muted/30 opacity-65"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="mt-0.5 h-6 w-6 shrink-0 border border-foreground/20"
                        style={{ backgroundColor: option.swatch }}
                      />
                      <span className="flex-1 min-w-0 space-y-0.5">
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-sans text-sm font-medium text-foreground truncate">
                            {option.label}
                          </span>
                          {isSelected ? (
                            <Check
                              className="h-3.5 w-3.5 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                          ) : !isAvailable ? (
                            <Lock
                              className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                          ) : null}
                        </span>
                        <span className="block font-sans text-xs text-muted-foreground">
                          {isAvailable
                            ? option.description
                            : `Requires ${REWARD_MILESTONES.accentPalettes} secrets`}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Terminal Themes */}
            <div className="border border-border/80 bg-card/85 p-6 space-y-5 min-w-0 flex flex-col justify-between">
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Terminal
                        className="h-4 w-4 text-primary shrink-0"
                        aria-hidden="true"
                      />
                      <h3 className="font-serif text-2xl font-normal text-foreground">
                        Terminal Themes
                      </h3>
                    </div>
                    <p className="font-sans text-xs text-muted-foreground">
                      Restyles the interactive terminal drawer.
                    </p>
                  </div>

                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider",
                      terminalThemesUnlocked
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : "border-border bg-muted/40 text-muted-foreground"
                    )}
                  >
                    {terminalThemesUnlocked ? (
                      <>
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>All unlocked</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        <span>
                          Unlocks at {REWARD_MILESTONES.terminalThemes} secrets
                        </span>
                      </>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {TERMINAL_THEME_OPTIONS.map((option) => {
                    const isAlwaysAvailable = option.id === "espresso";
                    const isAvailable =
                      isAlwaysAvailable || terminalThemesUnlocked;
                    const isSelected = terminalTheme === option.id;

                    return (
                      <button
                        key={option.id}
                        type="button"
                        disabled={!isAvailable}
                        aria-pressed={isSelected}
                        onClick={() => {
                          if (isAvailable) {
                            setTerminalTheme(option.id);
                          }
                        }}
                        className={cn(
                          "flex items-center gap-3.5 border p-3.5 text-left transition-colors min-w-0",
                          "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                          isSelected
                            ? "border-primary bg-primary/10"
                            : isAvailable
                            ? "border-border/80 bg-background/60 hover:border-primary/60"
                            : "cursor-not-allowed border-border/60 bg-muted/30 opacity-65"
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className="h-7 w-7 shrink-0 border border-foreground/20 flex items-center justify-center font-mono text-[10px] text-[#F0EDE8]"
                          style={{ backgroundColor: option.swatch }}
                        >
                          &gt;_
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="flex items-center justify-between gap-2">
                            <span className="font-sans text-sm font-medium text-foreground">
                              {option.label}
                            </span>
                            {isSelected ? (
                              <Check
                                className="h-3.5 w-3.5 shrink-0 text-primary"
                                aria-hidden="true"
                              />
                            ) : !isAvailable ? (
                              <Lock
                                className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                                aria-hidden="true"
                              />
                            ) : null}
                          </span>
                          <span className="block font-sans text-xs text-muted-foreground">
                            {isAvailable
                              ? option.description
                              : `Requires ${REWARD_MILESTONES.terminalThemes} secrets`}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-border/60 flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-xs text-muted-foreground">
                  Active: {terminalTheme}
                </span>
                <button
                  type="button"
                  onClick={() => openTerminal("help")}
                  className="inline-flex min-h-[36px] items-center gap-2 border border-primary/50 bg-background/70 px-3.5 py-1.5 font-sans text-xs tracking-[0.12em] uppercase text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <Terminal className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Test in Terminal</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Arcade Lounge */}
        <section
          aria-labelledby="arcade-lounge-heading"
          className="border border-border/80 bg-card/85 p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <p className="font-sans text-xs tracking-[0.2em] uppercase text-primary">
                Arcade Lounge
              </p>
              <h2
                id="arcade-lounge-heading"
                className="font-serif text-3xl font-normal text-foreground"
              >
                Mini-Games
              </h2>
              <p className="font-sans text-sm text-muted-foreground max-w-2xl">
                Finish a round in both mini-games to unlock the{" "}
                <span className="text-foreground font-medium">
                  Arcade Regular
                </span>{" "}
                secret.
              </p>
            </div>

            <span className="inline-flex items-center gap-2 border border-primary/40 bg-primary/10 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-primary">
              <Gamepad2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {completedGames.length} / {ARCADE_GAMES.length} Completed
              </span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ARCADE_GAMES.map((game) => {
              const Icon = game.icon;
              const isCompleted = completedGames.includes(game.id);
              const bestScore = highScores[game.id];

              return (
                <div
                  key={game.id}
                  className="border border-border/80 bg-background/60 p-5 flex flex-col justify-between gap-4 min-w-0"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-primary/30 bg-primary/10 text-primary">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-serif text-xl font-normal text-foreground">
                            {game.title}
                          </h3>
                          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                            {game.tagline}
                          </p>
                        </div>
                      </div>

                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 border px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider",
                          isCompleted
                            ? "border-primary/40 bg-primary/10 text-primary"
                            : "border-border bg-muted/40 text-muted-foreground"
                        )}
                      >
                        {isCompleted ? (
                          <>
                            <Check className="h-3 w-3" aria-hidden="true" />
                            <span>Completed</span>
                          </>
                        ) : (
                          <span>Not played</span>
                        )}
                      </span>
                    </div>

                    <p className="font-sans text-sm leading-relaxed text-muted-foreground">
                      {game.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/50">
                    <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      Best score:{" "}
                      <span className="text-foreground font-medium">
                        {bestScore > 0 ? bestScore : "—"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openGame(game.id)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 border border-primary/60 bg-primary/10 px-3.5 py-1.5 font-sans text-xs tracking-[0.12em] uppercase text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                      <Play className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Play {game.title}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Full 12-Secret Grid */}
        <section aria-labelledby="all-secrets-heading" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1.5">
              <p className="font-sans text-xs tracking-[0.2em] uppercase text-primary">
                Catalog
              </p>
              <h2
                id="all-secrets-heading"
                className="font-serif text-3xl font-normal text-foreground"
              >
                All {TOTAL_SECRETS} Secrets
              </h2>
            </div>
            <p className="font-mono text-xs text-muted-foreground">
              {unlockedCount} unlocked · {TOTAL_SECRETS - unlockedCount} locked
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {SECRETS.map((secret, index) => {
              const unlocked = isUnlocked(secret.id);

              return (
                <article
                  key={secret.id}
                  className={cn(
                    "border p-5 flex flex-col justify-between gap-4 transition-colors min-w-0",
                    unlocked
                      ? "border-primary/45 bg-card"
                      : "border-border/75 bg-card/55"
                  )}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                        #{String(index + 1).padStart(2, "0")} ·{" "}
                        {CATEGORY_LABELS[secret.category]}
                      </span>

                      {unlocked ? (
                        <span className="inline-flex items-center gap-1 border border-primary/40 bg-primary/10 px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider text-primary">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          <span>Unlocked</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 border border-border bg-muted/40 px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                          <Lock className="h-3 w-3" aria-hidden="true" />
                          <span>Locked</span>
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="font-serif text-xl font-normal text-foreground">
                        {secret.title}
                      </h3>
                      <p className="font-sans text-sm leading-relaxed text-muted-foreground break-words">
                        {unlocked ? secret.triggerDescription : secret.hint}
                      </p>
                    </div>
                  </div>

                  {unlocked && secret.reward && (
                    <p className="border-t border-border/60 pt-3 font-sans text-xs text-primary">
                      Reward: {secret.reward}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* Two-step Reset Local Progress */}
        <footer className="border-t border-border/70 pt-8">
          <div className="border border-border/70 bg-card/60 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <h2 className="font-sans text-sm font-medium text-foreground">
                Local Vault Storage
              </h2>
              <p className="font-sans text-xs text-muted-foreground">
                Unlocked secrets, terminal history, and cosmetic choices are
                saved only in your browser.
              </p>
            </div>

            {!confirmingReset ? (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-2 border border-border bg-background/70 px-4 py-2 font-sans text-xs tracking-[0.12em] uppercase text-muted-foreground transition-colors hover:border-destructive/60 hover:text-destructive focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset local progress</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-sans text-xs text-destructive font-medium">
                  Clear all {unlockedCount} unlocked secrets &amp; cosmetics?
                </span>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="inline-flex min-h-[36px] items-center justify-center border border-destructive bg-destructive px-3.5 py-1.5 font-sans text-xs font-medium tracking-[0.1em] uppercase text-destructive-foreground transition-colors hover:bg-destructive/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  Confirm reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="inline-flex min-h-[36px] items-center justify-center border border-border bg-background px-3.5 py-1.5 font-sans text-xs tracking-[0.1em] uppercase text-foreground transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </footer>
      </div>
    </section>
  );
}
