"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useIsCoarsePointer } from "@/hooks/use-is-coarse-pointer";
import { usePageVisible } from "@/hooks/use-page-visible";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import {
  safeGetItem,
  safeGetJSON,
  safeRemoveItem,
  safeSetItem,
  safeSetJSON,
} from "@/lib/storage";
import { getSecretById } from "@/data/secrets";
import { projects } from "@/data/projects";
import { playBlip } from "@/lib/sound";
import { AchievementToast } from "./achievement-toast";

export type AccentPalette = "default" | "copper" | "sage" | "midnight";

export type TerminalTheme = "espresso" | "amber" | "slate";

export type GameId = "snake" | "bug-squash";

export interface AchievementToastItem {
  id: string;
  title: string;
  description?: string;
  reward?: string;
}

export interface FunContextValue {
  funMode: boolean;
  setFunMode: (v: boolean) => void;
  toggleFunMode: () => void;
  reducedMotion: boolean;
  motionAllowed: boolean;
  isCoarsePointer: boolean;
  pageVisible: boolean;
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;
  toggleSound: () => void;
  accentPalette: AccentPalette;
  setAccentPalette: (p: AccentPalette) => void;
  unlockedIds: string[];
  isUnlocked: (id: string) => boolean;
  unlock: (id: string, toast?: Omit<AchievementToastItem, "id">) => boolean;
  activeToast: AchievementToastItem | null;
  dismissToast: () => void;
  pushToast: (item: AchievementToastItem) => void;
  hydrated: boolean;
  terminalOpen: boolean;
  openTerminal: (initialCommand?: string) => void;
  closeTerminal: () => void;
  terminalInitialCommand: string | null;
  clearTerminalInitialCommand: () => void;
  terminalTheme: TerminalTheme;
  setTerminalTheme: (theme: TerminalTheme) => void;
  terminalCommandsRun: string[];
  recordTerminalCommand: (commandName: string) => void;
  achievementsOpen: boolean;
  openAchievements: () => void;
  closeAchievements: () => void;
  visitedProjects: string[];
  recordProjectVisit: (slug: string) => void;
  completedGames: GameId[];
  recordGameComplete: (game: GameId) => void;
  resetProgress: () => void;
  activeGame: GameId | null;
  openGame: (game: GameId) => void;
  closeGame: () => void;
}

const STORAGE_KEYS = {
  funMode: "rj:fun-mode",
  sound: "rj:sound",
  achievements: "rj:achievements",
  palette: "rj:palette",
  terminalTheme: "rj:terminal-theme",
  terminalCmds: "rj:terminal-cmds",
  visitedProjects: "rj:visited-projects",
  completedGames: "rj:completed-games",
} as const;

const ALL_PROJECT_SLUGS = projects.map((project) => project.slug);
const ALL_GAME_IDS: readonly GameId[] = ["snake", "bug-squash"];

function isGameId(value: unknown): value is GameId {
  return value === "snake" || value === "bug-squash";
}

const VALID_TERMINAL_THEMES: readonly TerminalTheme[] = [
  "espresso",
  "amber",
  "slate",
];

function isTerminalTheme(value: unknown): value is TerminalTheme {
  return (
    typeof value === "string" &&
    (VALID_TERMINAL_THEMES as readonly string[]).includes(value)
  );
}

const VALID_PALETTES: readonly AccentPalette[] = [
  "default",
  "copper",
  "sage",
  "midnight",
];

function isAccentPalette(value: unknown): value is AccentPalette {
  return (
    typeof value === "string" &&
    (VALID_PALETTES as readonly string[]).includes(value)
  );
}

function readPersistedBoolean(key: string, fallback: boolean): boolean {
  const raw = safeGetItem(key);
  if (raw === null) {
    return fallback;
  }

  const normalized = raw.trim().toLowerCase();
  if (normalized === "true" || normalized === "on" || normalized === "1") {
    return true;
  }
  if (normalized === "false" || normalized === "off" || normalized === "0") {
    return false;
  }

  return fallback;
}

function readPersistedPalette(): AccentPalette {
  const raw = safeGetItem(STORAGE_KEYS.palette);
  if (raw === null) {
    return "default";
  }

  const trimmed = raw.trim();
  if (isAccentPalette(trimmed)) {
    return trimmed;
  }

  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (isAccentPalette(parsed)) {
      return parsed;
    }
  } catch {
    // Ignore malformed palette string and fall back to default.
  }

  return "default";
}

function readPersistedTerminalTheme(): TerminalTheme {
  const raw = safeGetItem(STORAGE_KEYS.terminalTheme);
  if (raw === null) {
    return "espresso";
  }
  const trimmed = raw.trim();
  return isTerminalTheme(trimmed) ? trimmed : "espresso";
}

function readPersistedStringList(key: string): string[] {
  const raw = safeGetJSON<unknown>(key, []);
  if (!Array.isArray(raw)) {
    return [];
  }

  const unique = new Set<string>();
  for (const entry of raw) {
    if (typeof entry === "string" && entry.trim().length > 0) {
      unique.add(entry.trim());
    }
  }
  return Array.from(unique);
}

function readPersistedAchievements(): string[] {
  return readPersistedStringList(STORAGE_KEYS.achievements).filter(
    (id) => Boolean(getSecretById(id))
  );
}

function readPersistedCompletedGames(): GameId[] {
  return readPersistedStringList(STORAGE_KEYS.completedGames).filter(isGameId);
}

const FunContext = createContext<FunContextValue | null>(null);

interface FunProviderProps {
  children: ReactNode;
}

export function FunProvider({ children }: FunProviderProps) {
  const reducedMotion = useReducedMotion();
  const isCoarsePointer = useIsCoarsePointer();
  const pageVisible = usePageVisible();

  const [funMode, setFunModeState] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(false);
  const [accentPalette, setAccentPaletteState] =
    useState<AccentPalette>("default");
  const [unlockedIds, setUnlockedIds] = useState<string[]>([]);
  const [activeToast, setActiveToast] = useState<AchievementToastItem | null>(
    null
  );
  const [hydrated, setHydrated] = useState<boolean>(false);
  const [terminalOpen, setTerminalOpen] = useState<boolean>(false);
  const [terminalInitialCommand, setTerminalInitialCommand] = useState<
    string | null
  >(null);
  const [terminalTheme, setTerminalThemeState] =
    useState<TerminalTheme>("espresso");
  const [terminalCommandsRun, setTerminalCommandsRun] = useState<string[]>([]);
  const [achievementsOpen, setAchievementsOpen] = useState<boolean>(false);
  const [visitedProjects, setVisitedProjects] = useState<string[]>([]);
  const [completedGames, setCompletedGames] = useState<GameId[]>([]);
  const [activeGame, setActiveGame] = useState<GameId | null>(null);

  const hydratedRef = useRef<boolean>(false);
  const funModeRef = useRef<boolean>(funMode);
  const soundEnabledRef = useRef<boolean>(false);
  const unlockedSetRef = useRef<Set<string>>(new Set());
  const terminalCmdsSetRef = useRef<Set<string>>(new Set());
  const visitedProjectsSetRef = useRef<Set<string>>(new Set());
  const completedGamesSetRef = useRef<Set<GameId>>(new Set());
  const activeToastRef = useRef<AchievementToastItem | null>(null);
  const toastQueueRef = useRef<AchievementToastItem[]>([]);

  useEffect(() => {
    const storedFunMode = readPersistedBoolean(STORAGE_KEYS.funMode, true);
    const storedSound = readPersistedBoolean(STORAGE_KEYS.sound, false);
    const storedPalette = readPersistedPalette();
    const storedAchievements = readPersistedAchievements();
    const storedTerminalTheme = readPersistedTerminalTheme();
    const storedTerminalCmds = readPersistedStringList(
      STORAGE_KEYS.terminalCmds
    );
    const storedVisitedProjects = readPersistedStringList(
      STORAGE_KEYS.visitedProjects
    ).filter((slug) => ALL_PROJECT_SLUGS.includes(slug));
    const storedCompletedGames = readPersistedCompletedGames();

    const mergedAchievements = Array.from(
      new Set([...storedAchievements, ...Array.from(unlockedSetRef.current)])
    );
    const mergedTerminalCmds = Array.from(
      new Set([
        ...storedTerminalCmds,
        ...Array.from(terminalCmdsSetRef.current),
      ])
    ).slice(0, 64);
    const mergedVisitedProjects = Array.from(
      new Set([
        ...storedVisitedProjects,
        ...Array.from(visitedProjectsSetRef.current),
      ])
    );
    const mergedCompletedGames = Array.from(
      new Set([
        ...storedCompletedGames,
        ...Array.from(completedGamesSetRef.current),
      ])
    );

    hydratedRef.current = true;
    funModeRef.current = storedFunMode;
    soundEnabledRef.current = storedSound;
    unlockedSetRef.current = new Set(mergedAchievements);
    terminalCmdsSetRef.current = new Set(mergedTerminalCmds);
    visitedProjectsSetRef.current = new Set(mergedVisitedProjects);
    completedGamesSetRef.current = new Set(mergedCompletedGames);

    setFunModeState(storedFunMode);
    setSoundEnabledState(storedSound);
    setAccentPaletteState(storedPalette);
    setUnlockedIds(mergedAchievements);
    setTerminalThemeState(storedTerminalTheme);
    setTerminalCommandsRun(mergedTerminalCmds);
    setVisitedProjects(mergedVisitedProjects);
    setCompletedGames(mergedCompletedGames);

    if (!storedFunMode) {
      toastQueueRef.current = [];
      activeToastRef.current = null;
      setActiveToast(null);
      setTerminalOpen(false);
      setTerminalInitialCommand(null);
      setAchievementsOpen(false);
      setActiveGame(null);
    }

    setHydrated(true);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }

    const root = document.documentElement;
    root.dataset.funMode = funMode ? "on" : "off";
    root.dataset.palette = funMode ? accentPalette : "default";
  }, [funMode, accentPalette]);

  const setFunMode = useCallback((value: boolean) => {
    funModeRef.current = value;
    setFunModeState(value);
    safeSetJSON(STORAGE_KEYS.funMode, value);

    if (!value) {
      toastQueueRef.current = [];
      activeToastRef.current = null;
      setActiveToast(null);
      setTerminalOpen(false);
      setTerminalInitialCommand(null);
      setAchievementsOpen(false);
      setActiveGame(null);
    }
  }, []);

  const toggleFunMode = useCallback(() => {
    setFunMode(!funModeRef.current);
  }, [setFunMode]);

  const setSoundEnabled = useCallback((value: boolean) => {
    soundEnabledRef.current = value;
    setSoundEnabledState(value);
    safeSetJSON(STORAGE_KEYS.sound, value);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled(!soundEnabledRef.current);
  }, [setSoundEnabled]);

  const setAccentPalette = useCallback((palette: AccentPalette) => {
    if (!isAccentPalette(palette)) {
      return;
    }
    setAccentPaletteState(palette);
    safeSetItem(STORAGE_KEYS.palette, palette);
  }, []);

  const pushToast = useCallback((item: AchievementToastItem) => {
    if (!hydratedRef.current || !funModeRef.current) {
      return;
    }

    if (!activeToastRef.current) {
      activeToastRef.current = item;
      setActiveToast(item);
      return;
    }

    const alreadyActive = activeToastRef.current.id === item.id;
    const alreadyQueued = toastQueueRef.current.some(
      (queued) => queued.id === item.id
    );
    if (!alreadyActive && !alreadyQueued) {
      toastQueueRef.current.push(item);
    }
  }, []);

  const dismissToast = useCallback(() => {
    const next = toastQueueRef.current.shift() ?? null;
    activeToastRef.current = next;
    setActiveToast(next);
  }, []);

  const isUnlocked = useCallback(
    (id: string) => unlockedIds.includes(id),
    [unlockedIds]
  );

  const unlock = useCallback(
    (id: string, toast?: Omit<AchievementToastItem, "id">): boolean => {
      const trimmedId = id.trim();
      if (!hydratedRef.current || !funModeRef.current || trimmedId.length === 0) {
        return false;
      }

      if (unlockedSetRef.current.has(trimmedId)) {
        return false;
      }

      unlockedSetRef.current.add(trimmedId);
      const nextIds = Array.from(unlockedSetRef.current);
      setUnlockedIds(nextIds);
      safeSetJSON(STORAGE_KEYS.achievements, nextIds);

      if (toast) {
        pushToast({ id: trimmedId, ...toast });
      } else {
        const secret = getSecretById(trimmedId);
        if (secret) {
          pushToast({
            id: trimmedId,
            title: secret.title,
            description: secret.triggerDescription,
            reward: secret.reward,
          });
        }
      }

      if (soundEnabledRef.current === true) {
        playBlip("unlock");
      }

      return true;
    },
    [pushToast]
  );

  const openTerminal = useCallback((initialCommand?: string) => {
    if (!hydratedRef.current || !funModeRef.current) {
      return;
    }
    if (typeof initialCommand === "string" && initialCommand.trim().length > 0) {
      setTerminalInitialCommand(initialCommand.trim());
    }
    setAchievementsOpen(false);
    setTerminalOpen(true);
  }, []);

  const closeTerminal = useCallback(() => {
    setTerminalOpen(false);
    setTerminalInitialCommand(null);
  }, []);

  const clearTerminalInitialCommand = useCallback(() => {
    setTerminalInitialCommand(null);
  }, []);

  const openAchievements = useCallback(() => {
    if (!hydratedRef.current || !funModeRef.current) {
      return;
    }
    setTerminalOpen(false);
    setAchievementsOpen(true);
  }, []);

  const closeAchievements = useCallback(() => {
    setAchievementsOpen(false);
  }, []);

  const setTerminalTheme = useCallback((theme: TerminalTheme) => {
    if (!isTerminalTheme(theme)) {
      return;
    }
    setTerminalThemeState(theme);
    safeSetItem(STORAGE_KEYS.terminalTheme, theme);
  }, []);

  const recordTerminalCommand = useCallback(
    (commandName: string) => {
      const normalized = commandName.trim().toLowerCase();
      if (
        !hydratedRef.current ||
        !funModeRef.current ||
        normalized.length === 0
      ) {
        return;
      }

      if (normalized === "sudo hire rj") {
        unlock("sudo-hire");
      }

      if (!terminalCmdsSetRef.current.has(normalized)) {
        if (terminalCmdsSetRef.current.size < 64) {
          terminalCmdsSetRef.current.add(normalized);
          const next = Array.from(terminalCmdsSetRef.current);
          setTerminalCommandsRun(next);
          safeSetJSON(STORAGE_KEYS.terminalCmds, next);
        }
      }

      if (terminalCmdsSetRef.current.size >= 5) {
        unlock("shell-poweruser");
      }
    },
    [unlock]
  );

  const recordProjectVisit = useCallback(
    (slug: string) => {
      const normalized = slug.trim();
      if (
        !hydratedRef.current ||
        !funModeRef.current ||
        !ALL_PROJECT_SLUGS.includes(normalized)
      ) {
        return;
      }

      if (!visitedProjectsSetRef.current.has(normalized)) {
        visitedProjectsSetRef.current.add(normalized);
        const next = Array.from(visitedProjectsSetRef.current);
        setVisitedProjects(next);
        safeSetJSON(STORAGE_KEYS.visitedProjects, next);
      }

      if (
        ALL_PROJECT_SLUGS.length > 0 &&
        ALL_PROJECT_SLUGS.every((s) => visitedProjectsSetRef.current.has(s))
      ) {
        unlock("project-curator");
      }
    },
    [unlock]
  );

  const recordGameComplete = useCallback(
    (game: GameId) => {
      if (!hydratedRef.current || !funModeRef.current || !isGameId(game)) {
        return;
      }

      if (!completedGamesSetRef.current.has(game)) {
        completedGamesSetRef.current.add(game);
        const next = Array.from(completedGamesSetRef.current);
        setCompletedGames(next);
        safeSetJSON(STORAGE_KEYS.completedGames, next);
      }

      if (ALL_GAME_IDS.every((id) => completedGamesSetRef.current.has(id))) {
        unlock("arcade-clear");
      }
    },
    [unlock]
  );

  const resetProgress = useCallback(() => {
    unlockedSetRef.current = new Set();
    terminalCmdsSetRef.current = new Set();
    visitedProjectsSetRef.current = new Set();
    completedGamesSetRef.current = new Set();
    toastQueueRef.current = [];
    activeToastRef.current = null;

    setUnlockedIds([]);
    setTerminalCommandsRun([]);
    setVisitedProjects([]);
    setCompletedGames([]);
    setActiveToast(null);
    setAccentPaletteState("default");
    setTerminalThemeState("espresso");

    safeRemoveItem(STORAGE_KEYS.achievements);
    safeRemoveItem(STORAGE_KEYS.terminalCmds);
    safeRemoveItem(STORAGE_KEYS.visitedProjects);
    safeRemoveItem(STORAGE_KEYS.completedGames);
    safeRemoveItem(STORAGE_KEYS.palette);
    safeRemoveItem(STORAGE_KEYS.terminalTheme);
  }, []);

  const openGame = useCallback((game: GameId) => {
    if (!hydratedRef.current || !funModeRef.current) {
      return;
    }
    setTerminalOpen(false);
    setAchievementsOpen(false);
    setActiveGame(game);
  }, []);

  const closeGame = useCallback(() => {
    setActiveGame(null);
  }, []);

  const motionAllowed = funMode && !reducedMotion;

  const contextValue = useMemo<FunContextValue>(
    () => ({
      funMode,
      setFunMode,
      toggleFunMode,
      reducedMotion,
      motionAllowed,
      isCoarsePointer,
      pageVisible,
      soundEnabled,
      setSoundEnabled,
      toggleSound,
      accentPalette,
      setAccentPalette,
      unlockedIds,
      isUnlocked,
      unlock,
      activeToast,
      dismissToast,
      pushToast,
      hydrated,
      terminalOpen,
      openTerminal,
      closeTerminal,
      terminalInitialCommand,
      clearTerminalInitialCommand,
      terminalTheme,
      setTerminalTheme,
      terminalCommandsRun,
      recordTerminalCommand,
      achievementsOpen,
      openAchievements,
      closeAchievements,
      visitedProjects,
      recordProjectVisit,
      completedGames,
      recordGameComplete,
      resetProgress,
      activeGame,
      openGame,
      closeGame,
    }),
    [
      funMode,
      setFunMode,
      toggleFunMode,
      reducedMotion,
      motionAllowed,
      isCoarsePointer,
      pageVisible,
      soundEnabled,
      setSoundEnabled,
      toggleSound,
      accentPalette,
      setAccentPalette,
      unlockedIds,
      isUnlocked,
      unlock,
      activeToast,
      dismissToast,
      pushToast,
      hydrated,
      terminalOpen,
      openTerminal,
      closeTerminal,
      terminalInitialCommand,
      clearTerminalInitialCommand,
      terminalTheme,
      setTerminalTheme,
      terminalCommandsRun,
      recordTerminalCommand,
      achievementsOpen,
      openAchievements,
      closeAchievements,
      visitedProjects,
      recordProjectVisit,
      completedGames,
      recordGameComplete,
      resetProgress,
      activeGame,
      openGame,
      closeGame,
    ]
  );

  return (
    <FunContext.Provider value={contextValue}>
      {children}
      <AchievementToast />
    </FunContext.Provider>
  );
}

export function useFun(): FunContextValue {
  const ctx = useContext(FunContext);
  if (!ctx) {
    throw new Error("useFun must be used within a FunProvider");
  }
  return ctx;
}

export function useOptionalFun(): FunContextValue | null {
  return useContext(FunContext);
}
