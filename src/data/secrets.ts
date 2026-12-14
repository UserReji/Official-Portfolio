import type { AccentPalette, TerminalTheme } from "@/components/fun/fun-provider";

export type SecretCategory =
  | "exploration"
  | "terminal"
  | "interaction"
  | "arcade"
  | "timing";

export type SecretId =
  | "konami"
  | "portrait-boop"
  | "sudo-hire"
  | "esp32-morse"
  | "theme-disco"
  | "speedrunner"
  | "night-owl"
  | "project-curator"
  | "arcade-clear"
  | "shell-poweruser"
  | "hero-zen"
  | "lost-and-found";

export interface SecretDefinition {
  id: SecretId;
  title: string;
  hint: string;
  triggerDescription: string;
  reward?: string;
  category: SecretCategory;
}

export const SECRETS: readonly SecretDefinition[] = [
  {
    id: "konami",
    title: "Konami Veteran",
    hint: "Some classic cheat codes never stop working on the keyboard.",
    triggerDescription: "Entered the classic Konami sequence (↑↑↓↓←→←→BA).",
    reward: "Counts toward cosmetic accent & terminal theme unlocks",
    category: "interaction",
  },
  {
    id: "portrait-boop",
    title: "Hello, RJ!",
    hint: "Try saying hello to the portrait on the hero section a few times.",
    triggerDescription: "Tapped or clicked RJ's hero portrait 5 times.",
    category: "interaction",
  },
  {
    id: "sudo-hire",
    title: "Root Privileges",
    hint: "Ask the interactive terminal to hire RJ with elevated permissions.",
    triggerDescription: "Executed `sudo hire rj` inside the interactive terminal.",
    reward: "Direct shortcut to RJ's hiring links",
    category: "terminal",
  },
  {
    id: "esp32-morse",
    title: "GPIO Pin 2",
    hint: "Check the footer for a tiny blinking hardware status LED.",
    triggerDescription: "Found and tapped the footer ESP32 LED blinking 'RJ' in Morse.",
    category: "interaction",
  },
  {
    id: "theme-disco",
    title: "Light Switch Rave",
    hint: "Flick the light/dark theme toggle rapidly back and forth.",
    triggerDescription: "Toggled between light and dark themes 7 times in 5 seconds.",
    category: "interaction",
  },
  {
    id: "speedrunner",
    title: "Any% Scroll Speedrun",
    hint: "Reach the very bottom of the home page right after landing.",
    triggerDescription: "Scrolled to the bottom of the home page within 10 seconds.",
    category: "timing",
  },
  {
    id: "night-owl",
    title: "Night Owl",
    hint: "Late-night builders notice things between midnight and 4 a.m.",
    triggerDescription: "Visited between 12:00 a.m. and 4:00 a.m. local time.",
    category: "timing",
  },
  {
    id: "project-curator",
    title: "Code Archaeologist",
    hint: "Inspect the full case study for every project in the portfolio.",
    triggerDescription: "Opened all 4 project detail pages.",
    category: "exploration",
  },
  {
    id: "arcade-clear",
    title: "Arcade Regular",
    hint: "Play through a round of both Packet Snake and Bug Squash.",
    triggerDescription: "Finished a round of both Packet Snake and Bug Squash.",
    category: "arcade",
  },
  {
    id: "shell-poweruser",
    title: "Shell Power User",
    hint: "Try at least five different commands inside the terminal.",
    triggerDescription: "Ran 5 distinct commands in the interactive terminal.",
    category: "terminal",
  },
  {
    id: "hero-zen",
    title: "Take It In",
    hint: "Linger quietly at the top of the home page for a full minute.",
    triggerDescription: "Stayed idle on the hero section for 60 visible seconds.",
    category: "timing",
  },
  {
    id: "lost-and-found",
    title: "Off the Map",
    hint: "Wander onto a route that doesn't exist.",
    triggerDescription: "Discovered the interactive 404 page.",
    category: "exploration",
  },
] as const;

export const TOTAL_SECRETS = SECRETS.length;

export function getSecretById(id: string): SecretDefinition | undefined {
  return SECRETS.find((secret) => secret.id === id);
}

export const REWARD_MILESTONES = {
  terminalThemes: 2,
  accentPalettes: 4,
  secretsVault: 6,
  completionCard: TOTAL_SECRETS,
} as const;

export interface AccentPaletteOption {
  id: AccentPalette;
  label: string;
  swatch: string;
  description: string;
}

export const ACCENT_PALETTE_OPTIONS: readonly AccentPaletteOption[] = [
  {
    id: "default",
    label: "Classic Gold",
    swatch: "#9E7E5A",
    description: "Signature warm umber & gold",
  },
  {
    id: "copper",
    label: "Warm Copper",
    swatch: "#B35C3E",
    description: "Burnished terracotta & copper",
  },
  {
    id: "sage",
    label: "Botanical Sage",
    swatch: "#4D7358",
    description: "Deep editorial forest sage",
  },
  {
    id: "midnight",
    label: "Midnight Slate",
    swatch: "#4A6185",
    description: "Cool dusk blue & champagne",
  },
] as const;

export interface TerminalThemeOption {
  id: TerminalTheme;
  label: string;
  swatch: string;
  description: string;
}

export const TERMINAL_THEME_OPTIONS: readonly TerminalThemeOption[] = [
  {
    id: "espresso",
    label: "Espresso",
    swatch: "#1A1512",
    description: "Default warm dark roast",
  },
  {
    id: "amber",
    label: "Amber CRT",
    swatch: "#2B1E10",
    description: "Retro phosphor gold glow",
  },
  {
    id: "slate",
    label: "Slate Mono",
    swatch: "#161B22",
    description: "Crisp cool developer slate",
  },
] as const;
