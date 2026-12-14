"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { motion } from "framer-motion";
import { ArrowUpRight, Compass, Terminal as TerminalIcon, X } from "lucide-react";
import {
  executeCommandLine,
  getAutocompleteMatches,
  getWelcomeLines,
  type CommandContext,
  type TerminalLine,
  type TerminalSegment,
} from "@/lib/terminal-commands";
import { playBlip } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { useFun, type GameId, type TerminalTheme } from "./fun-provider";
import { useLenis } from "./smooth-scroll-provider";

interface ScrollbackEntry {
  id: number;
  line: TerminalLine;
}

interface TerminalPalette {
  shell: string;
  header: string;
  toolbar: string;
  pill: string;
  chip: string;
  inputBar: string;
  prompt: string;
  selection: string;
  tones: Record<
    "default" | "muted" | "accent" | "success" | "error" | "heading",
    string
  >;
}

const TERMINAL_PALETTES: Record<TerminalTheme, TerminalPalette> = {
  espresso: {
    shell: "bg-[#1A1512] text-[#F0EDE8]",
    header: "bg-[#14100E] border-[#F0EDE8]/12",
    toolbar: "bg-[#17120F] border-[#F0EDE8]/10",
    pill: "border-primary/40 bg-[#251E1A] text-[#D4B896]",
    chip: "border-[#F0EDE8]/15 bg-[#241D19] text-[#E6DFD6] hover:border-primary/60 hover:text-[#D4B896]",
    inputBar: "bg-[#14100E] border-[#F0EDE8]/12",
    prompt: "text-[#D4B896]",
    selection: "selection:bg-primary/30 selection:text-[#FDFCFA]",
    tones: {
      default: "text-[#F0EDE8]",
      muted: "text-[#B0A89E]",
      accent: "text-[#D4B896]",
      success: "text-emerald-400",
      error: "text-rose-400",
      heading: "text-[#FDFCFA] font-semibold tracking-wide",
    },
  },
  amber: {
    shell: "bg-[#14110B] text-[#F5D08A]",
    header: "bg-[#0F0C08] border-amber-400/20",
    toolbar: "bg-[#120F0A] border-amber-400/15",
    pill: "border-amber-400/45 bg-[#221B0E] text-amber-300",
    chip: "border-amber-400/20 bg-[#1D170D] text-[#F5D08A]/90 hover:border-amber-300/60 hover:text-amber-200",
    inputBar: "bg-[#0F0C08] border-amber-400/20",
    prompt: "text-amber-300",
    selection: "selection:bg-amber-400/25 selection:text-amber-100",
    tones: {
      default: "text-[#F5D08A]",
      muted: "text-amber-200/60",
      accent: "text-amber-300",
      success: "text-lime-300",
      error: "text-rose-400",
      heading: "text-amber-100 font-semibold tracking-wide",
    },
  },
  slate: {
    shell: "bg-[#11151B] text-[#E6ECF5]",
    header: "bg-[#0C1015] border-slate-300/15",
    toolbar: "bg-[#0F1319] border-slate-300/10",
    pill: "border-sky-400/35 bg-[#18202B] text-sky-300",
    chip: "border-slate-300/15 bg-[#181E27] text-slate-200 hover:border-sky-300/60 hover:text-sky-200",
    inputBar: "bg-[#0C1015] border-slate-300/15",
    prompt: "text-sky-300",
    selection: "selection:bg-sky-400/25 selection:text-white",
    tones: {
      default: "text-[#E6ECF5]",
      muted: "text-slate-400",
      accent: "text-sky-300",
      success: "text-emerald-400",
      error: "text-rose-400",
      heading: "text-white font-semibold tracking-wide",
    },
  },
};

const QUICK_COMMANDS = [
  "help",
  "about",
  "projects",
  "skills",
  "certs",
  "hire",
  "resume",
] as const;

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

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

export function TerminalOverlay() {
  const {
    closeTerminal,
    reducedMotion,
    soundEnabled,
    setSoundEnabled,
    unlockedIds,
    openGame,
    terminalTheme,
    terminalInitialCommand,
    clearTerminalInitialCommand,
    recordTerminalCommand,
  } = useFun();

  const lenis = useLenis();
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();

  const palette = TERMINAL_PALETTES[terminalTheme] ?? TERMINAL_PALETTES.espresso;

  const entryIdRef = useRef<number>(1);
  const makeEntries = useCallback((rawLines: TerminalLine[]): ScrollbackEntry[] => {
    return rawLines.map((line) => ({
      id: entryIdRef.current++,
      line,
    }));
  }, []);

  const [cwd, setCwd] = useState<string>("~");
  const [input, setInput] = useState<string>("");
  const [entries, setEntries] = useState<ScrollbackEntry[]>(() =>
    makeEntries(getWelcomeLines())
  );

  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef<number>(-1);
  const draftInputRef = useRef<string>("");

  const dialogRef = useRef<HTMLDivElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const previousFocusRef = useRef<HTMLElement | null>(null);
  const skipRestoreFocusRef = useRef<boolean>(false);
  const shouldKeepInputFocusRef = useRef<boolean>(true);
  const initialCommandHandledRef = useRef<string | null>(null);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const restoreScrollLock = useCallback(() => {
    if (typeof document !== "undefined") {
      document.body.style.overflow = "";
    }
    lenis?.start();
  }, [lenis]);

  const handleClose = useCallback(
    (skipRestoreFocus = false) => {
      if (skipRestoreFocus) {
        skipRestoreFocusRef.current = true;
      }
      restoreScrollLock();
      closeTerminal();
    },
    [closeTerminal, restoreScrollLock]
  );

  // Capture focus on mount, focus command input, and restore focus on unmount.
  useEffect(() => {
    const active = document.activeElement;
    previousFocusRef.current =
      active instanceof HTMLElement ? active : null;

    const rafId = window.requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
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

  // Lock body scroll while mounted.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Pause Lenis smooth scroll while terminal is open.
  useEffect(() => {
    if (!lenis) {
      return;
    }
    lenis.stop();
    return () => {
      lenis.start();
    };
  }, [lenis]);

  // Global Escape handler while open.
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

  // Auto-scroll output container to bottom whenever scrollback updates.
  useEffect(() => {
    const el = outputRef.current;
    if (!el) {
      return;
    }
    el.scrollTop = el.scrollHeight;
  }, [entries]);

  const commandContext = useMemo<CommandContext>(
    () => ({
      cwd,
      setCwd,
      navigate: (href: string) => {
        shouldKeepInputFocusRef.current = false;
        handleClose(true);
        router.push(href);
      },
      downloadFile: (href: string) => {
        const anchor = document.createElement("a");
        anchor.href = href;
        anchor.download = "";
        anchor.rel = "noopener noreferrer";
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      },
      close: () => {
        shouldKeepInputFocusRef.current = false;
        handleClose(false);
      },
      clear: () => {
        setEntries([]);
      },
      theme,
      setTheme: (next: "light" | "dark") => {
        setTheme(next);
      },
      soundEnabled,
      setSoundEnabled: (next: boolean) => {
        soundEnabledRef.current = next;
        setSoundEnabled(next);
      },
      unlockedIds,
      openGame: (game: GameId) => {
        shouldKeepInputFocusRef.current = false;
        handleClose(true);
        openGame(game);
      },
    }),
    [
      cwd,
      handleClose,
      openGame,
      router,
      setSoundEnabled,
      setTheme,
      soundEnabled,
      theme,
      unlockedIds,
    ]
  );

  const runCommand = useCallback(
    (rawCommand: string) => {
      const trimmed = rawCommand.trim();
      const echoLine: TerminalLine = {
        segments: [
          { text: `rj:${cwd}$ `, tone: "accent" },
          { text: rawCommand },
        ],
      };

      if (trimmed.length === 0) {
        setEntries((prev) => [...prev, ...makeEntries([echoLine])]);
        setInput("");
        return;
      }

      shouldKeepInputFocusRef.current = true;
      const { result, canonicalCommand } = executeCommandLine(
        rawCommand,
        commandContext
      );

      if (result.clear) {
        setEntries(makeEntries(result.lines));
      } else {
        setEntries((prev) => [
          ...prev,
          ...makeEntries([echoLine, ...result.lines]),
        ]);
      }

      const history = historyRef.current;
      if (history[history.length - 1] !== rawCommand) {
        history.push(rawCommand);
      }
      historyIndexRef.current = -1;
      draftInputRef.current = "";
      setInput("");

      if (canonicalCommand) {
        recordTerminalCommand(canonicalCommand);
      }

      if (soundEnabledRef.current) {
        playBlip("click");
      }

      if (shouldKeepInputFocusRef.current) {
        window.requestAnimationFrame(() => {
          inputRef.current?.focus({ preventScroll: true });
        });
      }
    },
    [commandContext, cwd, makeEntries, recordTerminalCommand]
  );

  // Execute initial command once if supplied.
  useEffect(() => {
    if (!terminalInitialCommand) {
      return;
    }
    if (initialCommandHandledRef.current === terminalInitialCommand) {
      return;
    }
    initialCommandHandledRef.current = terminalInitialCommand;
    clearTerminalInitialCommand();
    runCommand(terminalInitialCommand);
  }, [clearTerminalInitialCommand, runCommand, terminalInitialCommand]);

  const handleClassicView = useCallback(() => {
    shouldKeepInputFocusRef.current = false;
    handleClose(true);

    if (pathname === "/") {
      window.requestAnimationFrame(() => {
        const target = document.getElementById("featured-projects");
        if (!target) {
          return;
        }
        if (lenis) {
          lenis.scrollTo(target, {
            offset: -84,
            immediate: reducedMotion,
          });
        } else {
          target.scrollIntoView({
            behavior: reducedMotion ? "auto" : "smooth",
            block: "start",
          });
        }
      });
      return;
    }

    router.push("/#featured-projects");
  }, [handleClose, lenis, pathname, reducedMotion, router]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    runCommand(input);
  };

  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "l") {
      event.preventDefault();
      setEntries([]);
      return;
    }

    if (event.key === "ArrowUp") {
      const history = historyRef.current;
      if (history.length === 0) {
        return;
      }
      event.preventDefault();
      if (historyIndexRef.current === -1) {
        draftInputRef.current = input;
        historyIndexRef.current = history.length - 1;
      } else if (historyIndexRef.current > 0) {
        historyIndexRef.current -= 1;
      }
      setInput(history[historyIndexRef.current] ?? "");
      return;
    }

    if (event.key === "ArrowDown") {
      const history = historyRef.current;
      if (historyIndexRef.current === -1) {
        return;
      }
      event.preventDefault();
      if (historyIndexRef.current < history.length - 1) {
        historyIndexRef.current += 1;
        setInput(history[historyIndexRef.current] ?? "");
      } else {
        historyIndexRef.current = -1;
        setInput(draftInputRef.current);
      }
      return;
    }

    if (event.key === "Tab" && !event.shiftKey && input.trim().length > 0) {
      event.preventDefault();
      const { completedInput, candidates } = getAutocompleteMatches(input, cwd);
      setInput(completedInput);
      if (candidates.length > 1) {
        const candidatesLine: TerminalLine = {
          segments: [
            { text: "suggestions: ", tone: "muted" },
            { text: candidates.join("  "), tone: "muted" },
          ],
        };
        setEntries((prev) => [...prev, ...makeEntries([candidatesLine])]);
      }
    }
  };

  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "l") {
      event.preventDefault();
      setEntries([]);
      inputRef.current?.focus({ preventScroll: true });
      return;
    }

    if (event.key !== "Tab" || event.defaultPrevented) {
      return;
    }

    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    const focusables = getFocusableElements(dialog);
    if (focusables.length === 0) {
      event.preventDefault();
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;

    if (!(active instanceof HTMLElement) || !dialog.contains(active)) {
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

  const handleOutputClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest("a, button")) {
      return;
    }
    const selection = window.getSelection();
    if (selection && selection.toString().length > 0) {
      return;
    }
    inputRef.current?.focus({ preventScroll: true });
  };

  const renderSegment = (segment: TerminalSegment, index: number) => {
    const toneClass = palette.tones[segment.tone ?? "default"];

    if (segment.href) {
      const linkClass = cn(
        toneClass,
        "inline break-all underline decoration-primary/50 underline-offset-4 hover:decoration-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      );

      if (segment.external) {
        return (
          <a
            key={index}
            href={segment.href}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            <span>{segment.text}</span>
            <ArrowUpRight className="ml-0.5 inline h-3 w-3 shrink-0 align-text-bottom" aria-hidden="true" />
          </a>
        );
      }

      return (
        <Link
          key={index}
          href={segment.href}
          onClick={() => handleClose(true)}
          className={linkClass}
        >
          {segment.text}
        </Link>
      );
    }

    if (segment.actionCommand) {
      const cmd = segment.actionCommand;
      return (
        <button
          key={index}
          type="button"
          onClick={() => runCommand(cmd)}
          className={cn(
            toneClass,
            "inline text-left underline decoration-primary/50 underline-offset-4 hover:decoration-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          )}
        >
          {segment.text}
        </button>
      );
    }

    return (
      <span key={index} className={toneClass}>
        {segment.text}
      </span>
    );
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-6"
    >
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="terminal-dialog-title"
        onKeyDown={handleDialogKeyDown}
        initial={
          reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }
        }
        animate={
          reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }
        }
        transition={
          reducedMotion
            ? { duration: 0.15 }
            : { duration: 0.22, ease: [0.23, 1, 0.32, 1] }
        }
        className={cn(
          "flex w-full max-w-3xl max-h-[min(85dvh,42rem)] min-w-0 flex-col overflow-hidden rounded-none border border-primary/40 shadow-2xl",
          palette.shell,
          palette.selection
        )}
      >
        {/* Header Bar */}
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2.5 sm:px-5 sm:py-3",
            palette.header
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <TerminalIcon
              aria-hidden="true"
              className={cn("h-4 w-4 shrink-0", palette.prompt)}
            />
            <h2
              id="terminal-dialog-title"
              className="truncate font-serif text-base font-normal tracking-wide sm:text-lg"
            >
              rj@portfolio
            </h2>
            <span
              className={cn(
                "max-w-[9rem] truncate border px-2 py-0.5 font-mono text-[11px]",
                palette.pill
              )}
            >
              {cwd}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleClassicView}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-none border border-primary/60 bg-primary/15 px-3 py-1 font-sans text-xs tracking-wide text-[#F0EDE8] transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Classic view</span>
            </button>

            <button
              type="button"
              onClick={() => handleClose(false)}
              aria-label="Close terminal"
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-none border border-current/20 px-2.5 py-1 font-sans text-xs opacity-80 transition-colors hover:border-primary/60 hover:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <kbd className="hidden rounded-none border border-current/20 px-1 py-0.5 font-mono text-[10px] leading-none sm:inline-block">
                Esc
              </kbd>
            </button>
          </div>
        </div>

        {/* Scrollback Output */}
        <div
          ref={outputRef}
          data-lenis-prevent
          onClick={handleOutputClick}
          className="custom-scrollbar min-h-[14rem] min-w-0 flex-1 overflow-y-auto px-3.5 py-3 font-mono text-xs leading-relaxed sm:px-5 sm:py-4 sm:text-[13px]"
        >
          <div className="min-w-0 space-y-1.5">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="min-w-0 whitespace-pre-wrap break-words"
              >
                {entry.line.segments.length === 0 ? (
                  <span>&nbsp;</span>
                ) : (
                  entry.line.segments.map((segment, index) =>
                    renderSegment(segment, index)
                  )
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Quick-Command Touch Bar */}
        <div
          role="group"
          aria-label="Quick terminal commands"
          className={cn(
            "flex items-center gap-1.5 overflow-x-auto border-t px-3.5 py-2 sm:flex-wrap sm:px-5",
            palette.toolbar
          )}
        >
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => runCommand(cmd)}
              className={cn(
                "shrink-0 rounded-none border px-2.5 py-1 font-mono text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                palette.chip
              )}
            >
              {cmd}
            </button>
          ))}
        </div>

        {/* Command Input */}
        <form
          onSubmit={handleSubmit}
          className={cn(
            "flex min-w-0 items-center gap-2 border-t px-3.5 py-2.5 font-mono text-xs sm:px-5 sm:py-3 sm:text-[13px]",
            palette.inputBar
          )}
        >
          <label
            htmlFor="terminal-command-input"
            className={cn("shrink-0 select-none font-medium", palette.prompt)}
          >
            rj:{cwd}$
          </label>
          <input
            id="terminal-command-input"
            ref={inputRef}
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="type a command (try 'help')…"
            aria-label="Terminal command input"
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent font-mono text-inherit placeholder:text-current/40 focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
          />
        </form>
      </motion.div>
    </motion.div>
  );
}
