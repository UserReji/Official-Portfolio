import type { GameId } from "@/components/fun/fun-provider";
import { certifications } from "@/data/certifications";
import {
  getProjectBySlug,
  getProjectsByCategory,
  projectCategories,
  projects,
} from "@/data/projects";
import { skillGroups } from "@/data/skills";
import {
  REWARD_MILESTONES,
  SECRETS,
  TOTAL_SECRETS,
} from "@/data/secrets";
import { timeline } from "@/data/timeline";
import { siteConfig } from "@/lib/site";
import type { Certification, Project, SkillGroup } from "@/types";

export type SegmentTone =
  | "default"
  | "muted"
  | "accent"
  | "success"
  | "error"
  | "heading";

export interface TerminalSegment {
  text: string;
  tone?: SegmentTone;
  href?: string;
  external?: boolean;
  actionCommand?: string;
}

export interface TerminalLine {
  segments: TerminalSegment[];
}

export interface CommandContext {
  cwd: string;
  setCwd: (next: string) => void;
  navigate: (href: string) => void;
  downloadFile: (href: string) => void;
  close: () => void;
  clear: () => void;
  theme: string | undefined;
  setTheme: (next: "light" | "dark") => void;
  soundEnabled: boolean;
  setSoundEnabled: (next: boolean) => void;
  unlockedIds: string[];
  openGame: (game: GameId) => void;
}

export interface CommandResult {
  lines: TerminalLine[];
  clear?: boolean;
}

export interface TerminalCommandDef {
  name: string;
  usage: string;
  description: string;
  aliases?: readonly string[];
  execute: (args: string[], ctx: CommandContext) => CommandResult;
}

export interface VirtualFileNode {
  type: "file";
  name: string;
  path: string;
  read: () => TerminalLine[];
}

export interface VirtualDirNode {
  type: "dir";
  name: string;
  path: string;
  children: readonly string[];
}

export type VirtualNode = VirtualFileNode | VirtualDirNode;

const ROUTE_SHORTCUTS: Record<string, string> = {
  home: "/",
  about: "/about",
  projects: "/projects",
  resume: "/resume",
  certs: "/certifications",
  certifications: "/certifications",
  contact: "/contact",
};

const OPEN_SHORTCUT_KEYS = [
  "home",
  "about",
  "projects",
  "resume",
  "certs",
  "contact",
] as const;

const SKILL_CATEGORY_ALIASES: Record<string, string> = {
  languages: "Languages",
  language: "Languages",
  frontend: "Frontend",
  backend: "Backend",
  tools: "Tools & DevOps",
  devops: "Tools & DevOps",
  "tools & devops": "Tools & DevOps",
  ai: "AI / IoT",
  iot: "AI / IoT",
  "ai / iot": "AI / IoT",
  "ai/iot": "AI / IoT",
};

const SKILL_COMPLETION_KEYS = [
  "languages",
  "frontend",
  "backend",
  "tools",
  "ai",
] as const;

const PROJECT_CATEGORY_KEYS = projectCategories.map((category) => category.id);

function line(segments: TerminalSegment[]): TerminalLine {
  return { segments };
}

function textLine(text: string, tone: SegmentTone = "default"): TerminalLine {
  return { segments: [{ text, tone }] };
}

function emptyLine(): TerminalLine {
  return { segments: [{ text: "" }] };
}

function formatSkillBar(level: 1 | 2 | 3 | 4 | 5): string {
  return `${"█".repeat(level)}${"░".repeat(5 - level)} ${level}/5`;
}

function renderAboutLines(): TerminalLine[] {
  const graduationEntry = timeline.find(
    (entry) => entry.id === "milestone-graduation-2026"
  );
  const ojtEntry = timeline.find((entry) => entry.id === "edu-bsit-2nd-2026");

  const lines: TerminalLine[] = [
    line([{ text: siteConfig.name, tone: "heading" }]),
    line([
      { text: siteConfig.title, tone: "accent" },
      ...(siteConfig.pronouns
        ? [{ text: ` (${siteConfig.pronouns})`, tone: "muted" as const }]
        : []),
    ]),
    line([
      { text: "Location: ", tone: "muted" },
      { text: siteConfig.location, tone: "default" },
    ]),
    emptyLine(),
    textLine(siteConfig.longBio),
  ];

  if (graduationEntry) {
    lines.push(
      emptyLine(),
      line([
        { text: "Graduation Milestone — ", tone: "heading" },
        { text: graduationEntry.title, tone: "accent" },
      ]),
      line([
        { text: `${graduationEntry.organization}`, tone: "default" },
        ...(graduationEntry.location
          ? [{ text: ` · ${graduationEntry.location}`, tone: "muted" as const }]
          : []),
        { text: ` (${graduationEntry.startDate})`, tone: "muted" },
      ]),
      textLine(graduationEntry.description, "muted")
    );
  }

  if (ojtEntry) {
    lines.push(
      emptyLine(),
      line([
        { text: "Practicum / OJT — ", tone: "heading" },
        { text: ojtEntry.title, tone: "accent" },
      ]),
      line([
        { text: ojtEntry.organization, tone: "default" },
        {
          text: ` (${ojtEntry.startDate} to ${ojtEntry.endDate ?? "present"})`,
          tone: "muted",
        },
        ...(ojtEntry.gpa
          ? [{ text: ` · ${ojtEntry.gpa}`, tone: "muted" as const }]
          : []),
      ]),
      textLine(ojtEntry.description, "muted")
    );
    if (ojtEntry.highlights && ojtEntry.highlights.length > 0) {
      for (const highlight of ojtEntry.highlights) {
        lines.push(textLine(`  • ${highlight}`, "default"));
      }
    }
  }

  return lines;
}

function renderProjectLines(project: Project): TerminalLine[] {
  const lines: TerminalLine[] = [
    line([{ text: project.title, tone: "heading" }]),
    line([
      { text: "Category: ", tone: "muted" },
      { text: project.category, tone: "accent" },
      { text: "  |  Status: ", tone: "muted" },
      { text: project.status, tone: "success" },
    ]),
  ];

  const metaParts: string[] = [];
  if (project.role) {
    metaParts.push(`Role: ${project.role}`);
  }
  if (project.duration) {
    metaParts.push(`Duration: ${project.duration}`);
  }
  if (typeof project.teamSize === "number") {
    metaParts.push(`Team Size: ${project.teamSize}`);
  }
  if (metaParts.length > 0) {
    lines.push(textLine(metaParts.join("  |  "), "muted"));
  }

  lines.push(
    emptyLine(),
    textLine(project.shortDescription, "accent"),
    emptyLine(),
    textLine(project.description, "default"),
    emptyLine(),
    line([
      { text: "Technologies: ", tone: "heading" },
      { text: project.technologies.join(", "), tone: "default" },
    ]),
    emptyLine(),
    textLine("Features:", "heading")
  );

  for (const feature of project.features) {
    lines.push(textLine(`  • ${feature}`, "default"));
  }

  if (project.highlights && project.highlights.length > 0) {
    lines.push(emptyLine(), textLine("Highlights:", "heading"));
    for (const highlight of project.highlights) {
      lines.push(textLine(`  ★ ${highlight}`, "success"));
    }
  }

  const linkSegments: TerminalSegment[] = [];
  if (project.githubUrl) {
    linkSegments.push({
      text: "[GitHub]",
      tone: "accent",
      href: project.githubUrl,
      external: true,
    });
  }
  if (project.liveUrl) {
    if (linkSegments.length > 0) {
      linkSegments.push({ text: "  " });
    }
    linkSegments.push({
      text: "[Live Demo]",
      tone: "accent",
      href: project.liveUrl,
      external: true,
    });
  }
  if (linkSegments.length > 0) {
    linkSegments.push({ text: "  " });
  }
  linkSegments.push({
    text: `[open ${project.slug}]`,
    tone: "success",
    actionCommand: `open ${project.slug}`,
  });

  lines.push(emptyLine(), line(linkSegments));
  return lines;
}

function renderSkillGroupLines(group: SkillGroup): TerminalLine[] {
  const lines: TerminalLine[] = [
    line([
      { text: group.category, tone: "heading" },
      ...(group.description
        ? [{ text: ` — ${group.description}`, tone: "muted" as const }]
        : []),
    ]),
  ];

  for (const skill of group.skills) {
    const paddedName = skill.name.padEnd(20, " ");
    lines.push(
      line([
        { text: `  ${paddedName} `, tone: "default" },
        { text: formatSkillBar(skill.level), tone: "accent" },
      ])
    );
  }

  return lines;
}

function renderSkillsLines(groups: readonly SkillGroup[] = skillGroups): TerminalLine[] {
  const lines: TerminalLine[] = [];
  groups.forEach((group, index) => {
    if (index > 0) {
      lines.push(emptyLine());
    }
    lines.push(...renderSkillGroupLines(group));
  });
  return lines;
}

function renderCertificationLines(cert: Certification): TerminalLine[] {
  const lines: TerminalLine[] = [
    line([{ text: cert.title, tone: "heading" }]),
    line([
      { text: "Issuer: ", tone: "muted" },
      { text: cert.issuer, tone: "default" },
      { text: "  |  Issued: ", tone: "muted" },
      { text: cert.issueDate, tone: "default" },
    ]),
  ];

  if (cert.credentialId) {
    lines.push(
      line([
        { text: "Credential ID: ", tone: "muted" },
        { text: cert.credentialId, tone: "accent" },
      ])
    );
  }

  lines.push(
    line([
      { text: "Skills: ", tone: "muted" },
      { text: cert.skills.join(", "), tone: "default" },
    ])
  );

  if (cert.credentialUrl) {
    lines.push(
      line([
        { text: "Verify: ", tone: "muted" },
        {
          text: cert.credentialUrl,
          tone: "accent",
          href: cert.credentialUrl,
          external: true,
        },
      ])
    );
  }

  return lines;
}

function renderCertsLines(): TerminalLine[] {
  const lines: TerminalLine[] = [
    textLine(`Certifications (${certifications.length})`, "heading"),
  ];
  for (const cert of certifications) {
    lines.push(emptyLine(), ...renderCertificationLines(cert));
  }
  return lines;
}

function renderContactLines(): TerminalLine[] {
  const lines: TerminalLine[] = [
    textLine(`Contact — ${siteConfig.name}`, "heading"),
    emptyLine(),
    line([
      { text: "Email:       ", tone: "muted" },
      {
        text: siteConfig.email,
        tone: "accent",
        href: `mailto:${siteConfig.email}`,
      },
    ]),
  ];

  if (siteConfig.phone) {
    lines.push(
      line([
        { text: "Phone:       ", tone: "muted" },
        { text: siteConfig.phone, tone: "default" },
      ])
    );
  }

  lines.push(
    line([
      { text: "Location:    ", tone: "muted" },
      { text: siteConfig.location, tone: "default" },
    ])
  );

  if (siteConfig.onlineJobsUrl) {
    lines.push(
      line([
        { text: "OnlineJobs:  ", tone: "muted" },
        {
          text: siteConfig.onlineJobsUrl,
          tone: "accent",
          href: siteConfig.onlineJobsUrl,
          external: true,
        },
      ])
    );
  }

  lines.push(emptyLine(), textLine("Social:", "heading"));
  for (const entry of siteConfig.social) {
    const isHttp = entry.url.startsWith("http://") || entry.url.startsWith("https://");
    const label = entry.handle ? `${entry.handle} (${entry.url})` : entry.url;
    lines.push(
      line([
        { text: `  ${entry.name.padEnd(11, " ")} `, tone: "muted" },
        {
          text: label,
          tone: "accent",
          href: entry.url,
          external: isHttp,
        },
      ])
    );
  }

  return lines;
}

function renderHireLines(): TerminalLine[] {
  const github = siteConfig.social.find(
    (entry) => entry.name.toLowerCase() === "github"
  );
  const linkedin = siteConfig.social.find(
    (entry) => entry.name.toLowerCase() === "linkedin"
  );

  const lines: TerminalLine[] = [
    textLine(`Hire ${siteConfig.name}`, "heading"),
    textLine(siteConfig.title, "accent"),
    emptyLine(),
  ];

  if (siteConfig.onlineJobsUrl) {
    lines.push(
      line([
        { text: "OnlineJobs.ph: ", tone: "muted" },
        {
          text: siteConfig.onlineJobsUrl,
          tone: "accent",
          href: siteConfig.onlineJobsUrl,
          external: true,
        },
      ])
    );
  }

  if (github) {
    lines.push(
      line([
        { text: "GitHub:        ", tone: "muted" },
        {
          text: github.url,
          tone: "accent",
          href: github.url,
          external: true,
        },
      ])
    );
  }

  if (linkedin) {
    lines.push(
      line([
        { text: "LinkedIn:      ", tone: "muted" },
        {
          text: linkedin.url,
          tone: "accent",
          href: linkedin.url,
          external: true,
        },
      ])
    );
  }

  lines.push(
    line([
      { text: "Email:         ", tone: "muted" },
      {
        text: siteConfig.email,
        tone: "accent",
        href: `mailto:${siteConfig.email}`,
      },
    ]),
    line([
      { text: "Location:      ", tone: "muted" },
      { text: siteConfig.location, tone: "default" },
    ]),
    line([
      { text: "Resume:        ", tone: "muted" },
      {
        text: siteConfig.resumeUrl,
        tone: "accent",
        href: siteConfig.resumeUrl,
      },
      { text: "  ", tone: "default" },
      {
        text: "[resume --download]",
        tone: "success",
        actionCommand: "resume --download",
      },
    ])
  );

  return lines;
}

/**
 * Normalizes a virtual filesystem path relative to `cwd`.
 */
export function resolvePath(cwd: string, target: string): string {
  const normalizeBase = (inputPath: string): string[] => {
    const trimmed = inputPath.trim();
    if (trimmed === "" || trimmed === "~" || trimmed === "/") {
      return [];
    }
    const stripped = trimmed.startsWith("~/") ? trimmed.slice(2) : trimmed;
    const parts = stripped.split("/");
    const stack: string[] = [];
    for (const part of parts) {
      if (part === "" || part === ".") {
        continue;
      }
      if (part === "..") {
        stack.pop();
        continue;
      }
      stack.push(part);
    }
    return stack;
  };

  const trimmedTarget = target.trim();
  if (trimmedTarget === "") {
    const baseParts = normalizeBase(cwd);
    return baseParts.length === 0 ? "/" : `/${baseParts.join("/")}`;
  }

  let stack: string[];
  let rawSegments: string[];

  if (trimmedTarget === "~") {
    return "/";
  }
  if (trimmedTarget.startsWith("~/")) {
    stack = [];
    rawSegments = trimmedTarget.slice(2).split("/");
  } else if (trimmedTarget.startsWith("/")) {
    stack = [];
    rawSegments = trimmedTarget.slice(1).split("/");
  } else {
    stack = normalizeBase(cwd);
    rawSegments = trimmedTarget.split("/");
  }

  for (const segment of rawSegments) {
    if (segment === "" || segment === ".") {
      continue;
    }
    if (segment === "..") {
      stack.pop();
      continue;
    }
    stack.push(segment);
  }

  return stack.length === 0 ? "/" : `/${stack.join("/")}`;
}

/**
 * Builds the virtual filesystem populated strictly from portfolio data sources.
 */
export function buildVirtualFS(): Record<string, VirtualNode> {
  const projectSlugs = projects.map((project) => project.slug);

  const fs: Record<string, VirtualNode> = {
    "/": {
      type: "dir",
      name: "/",
      path: "/",
      children: ["about", "projects", "skills", "certs", "contact"],
    },
    "/about": {
      type: "file",
      name: "about",
      path: "/about",
      read: renderAboutLines,
    },
    "/projects": {
      type: "dir",
      name: "projects",
      path: "/projects",
      children: projectSlugs,
    },
    "/skills": {
      type: "file",
      name: "skills",
      path: "/skills",
      read: () => renderSkillsLines(),
    },
    "/certs": {
      type: "file",
      name: "certs",
      path: "/certs",
      read: renderCertsLines,
    },
    "/contact": {
      type: "file",
      name: "contact",
      path: "/contact",
      read: renderContactLines,
    },
  };

  for (const project of projects) {
    const path = `/projects/${project.slug}`;
    fs[path] = {
      type: "file",
      name: project.slug,
      path,
      read: () => renderProjectLines(project),
    };
  }

  return fs;
}

/**
 * Splits a raw terminal line into tokens, supporting single and double quotes.
 */
export function parseCommandLine(raw: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let quote: '"' | "'" | null = null;
  let hasToken = false;

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];

    if (quote !== null) {
      if (ch === "\\" && quote === '"' && i + 1 < raw.length) {
        const next = raw[i + 1];
        if (next === '"' || next === "\\") {
          current += next;
          i += 1;
          continue;
        }
      }
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      hasToken = true;
      continue;
    }

    if (/\s/.test(ch)) {
      if (hasToken) {
        tokens.push(current);
        current = "";
        hasToken = false;
      }
      continue;
    }

    if (ch === "\\" && i + 1 < raw.length && raw[i + 1] === " ") {
      current += " ";
      hasToken = true;
      i += 1;
      continue;
    }

    current += ch;
    hasToken = true;
  }

  if (hasToken) {
    tokens.push(current);
  }

  return tokens;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  let curr = new Array<number>(n + 1).fill(0);

  for (let i = 1; i <= m; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    const swap = prev;
    prev = curr;
    curr = swap;
  }

  return prev[n];
}

function longestCommonPrefix(values: readonly string[]): string {
  if (values.length === 0) return "";
  let prefix = values[0];
  for (let i = 1; i < values.length; i += 1) {
    const item = values[i];
    let j = 0;
    while (j < prefix.length && j < item.length && prefix[j] === item[j]) {
      j += 1;
    }
    prefix = prefix.slice(0, j);
    if (prefix === "") break;
  }
  return prefix;
}

function getPathCompletions(
  rawArg: string,
  cwd: string,
  dirsOnly: boolean
): string[] {
  const fs = buildVirtualFS();
  const lastSlash = rawArg.lastIndexOf("/");
  const prefix = lastSlash >= 0 ? rawArg.slice(0, lastSlash + 1) : "";
  const leaf = lastSlash >= 0 ? rawArg.slice(lastSlash + 1) : rawArg;

  let baseDirPath: string;
  if (prefix === "") {
    baseDirPath = resolvePath(cwd, ".");
  } else if (prefix === "/") {
    baseDirPath = "/";
  } else if (prefix === "~/") {
    baseDirPath = "/";
  } else {
    baseDirPath = resolvePath(cwd, prefix);
  }

  const dirNode = fs[baseDirPath];
  if (!dirNode || dirNode.type !== "dir") {
    return [];
  }

  const candidates: string[] = [];
  for (const childName of dirNode.children) {
    if (!childName.toLowerCase().startsWith(leaf.toLowerCase())) {
      continue;
    }
    const childPath =
      baseDirPath === "/" ? `/${childName}` : `${baseDirPath}/${childName}`;
    const childNode = fs[childPath];
    if (!childNode) continue;
    if (dirsOnly && childNode.type !== "dir") {
      continue;
    }
    const formatted =
      childNode.type === "dir" ? `${prefix}${childName}/` : `${prefix}${childName}`;
    candidates.push(formatted);
  }

  return candidates;
}

/**
 * Computes Tab-autocomplete candidates and completed input for the current command line.
 */
export function getAutocompleteMatches(
  input: string,
  cwd: string
): { completedInput: string; candidates: string[] } {
  const trailingSpace = /\s$/.test(input);
  const tokens = parseCommandLine(input);

  // Completing Token 1 (command name)
  if (tokens.length === 0 || (tokens.length === 1 && !trailingSpace)) {
    const partial = (tokens[0] ?? "").toLowerCase();
    const allCommandNames = [
      ...TERMINAL_COMMANDS.map((cmd) => cmd.name),
      "sudo",
    ];
    const candidates = allCommandNames.filter((name) =>
      name.startsWith(partial)
    );

    if (candidates.length === 0) {
      return { completedInput: input, candidates: [] };
    }

    const leadingSpaces = input.match(/^\s*/)?.[0] ?? "";
    if (candidates.length === 1) {
      return {
        completedInput: `${leadingSpaces}${candidates[0]} `,
        candidates,
      };
    }

    const lcp = longestCommonPrefix(candidates);
    return {
      completedInput:
        lcp.length > partial.length ? `${leadingSpaces}${lcp}` : input,
      candidates,
    };
  }

  // Completing Token 2 (contextual argument)
  if ((tokens.length === 1 && trailingSpace) || (tokens.length === 2 && !trailingSpace)) {
    const rawCmd = tokens[0];
    const cmdLower = rawCmd.toLowerCase();
    const partial = tokens.length === 2 ? tokens[1] : "";
    const partialLower = partial.toLowerCase();

    let candidates: string[] = [];

    if (cmdLower === "open") {
      const pool = [
        ...projects.map((p) => p.slug),
        ...OPEN_SHORTCUT_KEYS,
      ];
      candidates = pool.filter((item) => item.toLowerCase().startsWith(partialLower));
    } else if (cmdLower === "ls") {
      candidates = getPathCompletions(partial, cwd, false);
    } else if (cmdLower === "cd") {
      candidates = getPathCompletions(partial, cwd, true);
    } else if (cmdLower === "cat") {
      candidates = getPathCompletions(partial, cwd, false);
    } else if (cmdLower === "theme") {
      candidates = ["light", "dark"].filter((t) => t.startsWith(partialLower));
    } else if (cmdLower === "sound") {
      candidates = ["on", "off"].filter((s) => s.startsWith(partialLower));
    } else if (cmdLower === "play") {
      candidates = ["snake", "bug-squash"].filter((g) =>
        g.startsWith(partialLower)
      );
    } else if (cmdLower === "help") {
      candidates = TERMINAL_COMMANDS.map((c) => c.name).filter((name) =>
        name.startsWith(partialLower)
      );
    } else if (cmdLower === "skills") {
      candidates = SKILL_COMPLETION_KEYS.filter((k) =>
        k.startsWith(partialLower)
      );
    } else if (cmdLower === "projects") {
      candidates = PROJECT_CATEGORY_KEYS.filter((k) =>
        k.startsWith(partialLower)
      );
    }

    if (candidates.length === 0) {
      return { completedInput: input, candidates: [] };
    }

    const beforeArg = trailingSpace
      ? input
      : input.slice(0, input.length - partial.length);

    if (candidates.length === 1) {
      const single = candidates[0];
      const suffix = single.endsWith("/") ? "" : " ";
      return {
        completedInput: `${beforeArg}${single}${suffix}`,
        candidates,
      };
    }

    const lcp = longestCommonPrefix(candidates);
    return {
      completedInput:
        lcp.length > partial.length ? `${beforeArg}${lcp}` : input,
      candidates,
    };
  }

  return { completedInput: input, candidates: [] };
}

function findClosestStrings(
  target: string,
  pool: readonly string[],
  maxDistance: number
): string[] {
  const lower = target.toLowerCase();
  const scored: Array<{ value: string; dist: number; prefix: boolean }> = [];

  for (const item of pool) {
    const itemLower = item.toLowerCase();
    const isPrefix =
      itemLower.startsWith(lower) || lower.startsWith(itemLower);
    const dist = levenshtein(lower, itemLower);
    if (dist <= maxDistance || (lower.length >= 2 && isPrefix)) {
      scored.push({ value: item, dist, prefix: isPrefix });
    }
  }

  scored.sort((a, b) => {
    if (a.dist !== b.dist) return a.dist - b.dist;
    if (a.prefix !== b.prefix) return a.prefix ? -1 : 1;
    return a.value.localeCompare(b.value);
  });

  return scored.slice(0, 3).map((entry) => entry.value);
}

function findCommandDef(name: string): TerminalCommandDef | undefined {
  const lower = name.toLowerCase();
  return TERMINAL_COMMANDS.find(
    (cmd) =>
      cmd.name === lower || (cmd.aliases ? cmd.aliases.includes(lower) : false)
  );
}

export const TERMINAL_COMMANDS: readonly TerminalCommandDef[] = [
  {
    name: "help",
    usage: "help [command]",
    description: "List all available commands or show usage for one command.",
    execute: (args) => {
      if (args.length > 0) {
        const target = args[0].toLowerCase();
        if (target === "sudo") {
          return {
            lines: [
              line([
                { text: "sudo", tone: "heading" },
                { text: " — Execute a command with superuser flair.", tone: "default" },
              ]),
              textLine("Usage: sudo hire rj", "muted"),
            ],
          };
        }

        const cmd = findCommandDef(target);
        if (!cmd) {
          return {
            lines: [
              textLine(`No help entry for '${args[0]}'.`, "error"),
              line([
                { text: "Type ", tone: "muted" },
                { text: "help", tone: "accent", actionCommand: "help" },
                { text: " to list all commands.", tone: "muted" },
              ]),
            ],
          };
        }

        const lines: TerminalLine[] = [
          line([
            { text: cmd.name, tone: "heading" },
            { text: ` — ${cmd.description}`, tone: "default" },
          ]),
          textLine(`Usage: ${cmd.usage}`, "accent"),
        ];
        if (cmd.aliases && cmd.aliases.length > 0) {
          lines.push(
            textLine(`Aliases: ${cmd.aliases.join(", ")}`, "muted")
          );
        }
        return { lines };
      }

      const lines: TerminalLine[] = [
        textLine("Available Commands", "heading"),
        emptyLine(),
      ];

      for (const cmd of TERMINAL_COMMANDS) {
        lines.push(
          line([
            {
              text: cmd.usage.padEnd(26, " "),
              tone: "accent",
              actionCommand: cmd.usage.includes("[") || cmd.usage.includes("<")
                ? `help ${cmd.name}`
                : cmd.name,
            },
            { text: cmd.description, tone: "default" },
          ])
        );
      }

      lines.push(
        emptyLine(),
        line([
          { text: "Tip: Press ", tone: "muted" },
          { text: "Tab", tone: "accent" },
          { text: " to autocomplete commands and paths, or try ", tone: "muted" },
          {
            text: "sudo hire rj",
            tone: "success",
            actionCommand: "sudo hire rj",
          },
          { text: ".", tone: "muted" },
        ])
      );

      return { lines };
    },
  },
  {
    name: "about",
    usage: "about",
    description: "Display bio, graduation milestone, and OJT highlights.",
    execute: () => ({
      lines: renderAboutLines(),
    }),
  },
  {
    name: "whoami",
    usage: "whoami",
    description: "Print identity, role, location, and pronouns.",
    execute: () => ({
      lines: [
        line([
          { text: siteConfig.name, tone: "heading" },
          ...(siteConfig.pronouns
            ? [{ text: ` (${siteConfig.pronouns})`, tone: "muted" as const }]
            : []),
        ]),
        textLine(siteConfig.title, "accent"),
        line([
          { text: "Location: ", tone: "muted" },
          { text: siteConfig.location, tone: "default" },
        ]),
      ],
    }),
  },
  {
    name: "ls",
    usage: "ls [path]",
    description: "List virtual filesystem directory contents.",
    execute: (args, ctx) => {
      const target = args[0] ?? ".";
      const resolved = resolvePath(ctx.cwd, target);
      const fs = buildVirtualFS();
      const node = fs[resolved];

      if (!node) {
        return {
          lines: [
            textLine(`ls: cannot access '${target}': No such file or directory`, "error"),
          ],
        };
      }

      if (node.type === "file") {
        return {
          lines: [
            line([
              {
                text: node.name,
                tone: "default",
                actionCommand: `cat ${node.path}`,
              },
            ]),
          ],
        };
      }

      if (node.children.length === 0) {
        return { lines: [textLine("(empty directory)", "muted")] };
      }

      const lines: TerminalLine[] = [
        textLine(`${resolved}:`, "heading"),
      ];

      for (const childName of node.children) {
        const childPath =
          resolved === "/" ? `/${childName}` : `${resolved}/${childName}`;
        const child = fs[childPath];
        if (!child) continue;

        if (child.type === "dir") {
          lines.push(
            line([
              {
                text: `  ${childName}/`,
                tone: "accent",
                actionCommand: `ls ${childPath}`,
              },
            ])
          );
        } else {
          lines.push(
            line([
              {
                text: `  ${childName}`,
                tone: "default",
                actionCommand: `cat ${childPath}`,
              },
            ])
          );
        }
      }

      return { lines };
    },
  },
  {
    name: "cd",
    usage: "cd [path]",
    description: "Change the current virtual working directory.",
    execute: (args, ctx) => {
      const target = args[0] ?? "/";
      const resolved = resolvePath(ctx.cwd, target);
      const fs = buildVirtualFS();
      const node = fs[resolved];

      if (!node) {
        return {
          lines: [
            textLine(`cd: no such file or directory: ${target}`, "error"),
          ],
        };
      }

      if (node.type !== "dir") {
        return {
          lines: [textLine(`cd: not a directory: ${target}`, "error")],
        };
      }

      ctx.setCwd(resolved);
      return { lines: [] };
    },
  },
  {
    name: "cat",
    usage: "cat <path>",
    description: "Read a file from the virtual filesystem.",
    execute: (args, ctx) => {
      if (args.length === 0) {
        return {
          lines: [textLine("Usage: cat <path>", "error")],
        };
      }

      const target = args[0];
      const resolved = resolvePath(ctx.cwd, target);
      const fs = buildVirtualFS();
      const node = fs[resolved];

      if (!node) {
        return {
          lines: [
            textLine(`cat: ${target}: No such file or directory`, "error"),
          ],
        };
      }

      if (node.type === "dir") {
        return {
          lines: [
            line([
              { text: `cat: ${target}: Is a directory (try `, tone: "error" },
              {
                text: `ls ${resolved}`,
                tone: "accent",
                actionCommand: `ls ${resolved}`,
              },
              { text: " instead)", tone: "error" },
            ]),
          ],
        };
      }

      return { lines: node.read() };
    },
  },
  {
    name: "projects",
    usage: "projects [category]",
    description: "List portfolio projects, optionally filtered by category.",
    execute: (args) => {
      const categoryArg = (args[0] ?? "all").toLowerCase();
      const validIds = projectCategories.map((c) => c.id);

      if (!(validIds as readonly string[]).includes(categoryArg)) {
        return {
          lines: [
            textLine(`Unknown project category: '${args[0]}'.`, "error"),
            textLine(`Available categories: ${validIds.join(", ")}`, "muted"),
          ],
        };
      }

      const filtered =
        categoryArg === "all" ? projects : getProjectsByCategory(categoryArg);

      if (filtered.length === 0) {
        return {
          lines: [
            textLine(
              `No projects found in category '${categoryArg}'.`,
              "muted"
            ),
          ],
        };
      }

      const lines: TerminalLine[] = [
        textLine(
          `Projects (${filtered.length}${categoryArg === "all" ? "" : ` · ${categoryArg}`})`,
          "heading"
        ),
      ];

      for (const project of filtered) {
        lines.push(
          emptyLine(),
          line([
            { text: project.title, tone: "heading" },
            { text: ` [${project.category}]`, tone: "accent" },
            { text: ` (${project.status})`, tone: "success" },
          ]),
          textLine(`  ${project.shortDescription}`, "default"),
          textLine(`  Stack: ${project.technologies.join(", ")}`, "muted"),
          line([
            { text: "  Actions: ", tone: "muted" },
            {
              text: `[open ${project.slug}]`,
              tone: "accent",
              actionCommand: `open ${project.slug}`,
            },
            { text: "  ", tone: "default" },
            {
              text: `[cat /projects/${project.slug}]`,
              tone: "default",
              actionCommand: `cat /projects/${project.slug}`,
            },
          ])
        );
      }

      return { lines };
    },
  },
  {
    name: "open",
    usage: "open <slug|page>",
    description: "Navigate to a project detail page or site route.",
    execute: (args, ctx) => {
      if (args.length === 0) {
        return {
          lines: [
            textLine("Usage: open <slug|page>", "error"),
            textLine(
              `Pages: ${OPEN_SHORTCUT_KEYS.join(", ")}`,
              "muted"
            ),
            textLine(
              `Projects: ${projects.map((p) => p.slug).join(", ")}`,
              "muted"
            ),
          ],
        };
      }

      const rawTarget = args[0];
      const lower = rawTarget.toLowerCase();

      if (Object.prototype.hasOwnProperty.call(ROUTE_SHORTCUTS, lower)) {
        const href = ROUTE_SHORTCUTS[lower];
        ctx.navigate(href);
        return {
          lines: [textLine(`Navigating to ${href}...`, "success")],
        };
      }

      const project = getProjectBySlug(lower);
      if (project) {
        const href = `/projects/${project.slug}`;
        ctx.navigate(href);
        return {
          lines: [
            textLine(`Opening ${project.title} (${href})...`, "success"),
          ],
        };
      }

      const allTargets = [
        ...projects.map((p) => p.slug),
        ...OPEN_SHORTCUT_KEYS,
      ];
      const suggestions = findClosestStrings(lower, allTargets, 4);

      const lines: TerminalLine[] = [
        textLine(`Unknown page or project slug: '${rawTarget}'.`, "error"),
      ];

      if (suggestions.length > 0) {
        const suggestionSegments: TerminalSegment[] = [
          { text: "Did you mean: ", tone: "muted" },
        ];
        suggestions.forEach((match, index) => {
          if (index > 0) {
            suggestionSegments.push({ text: ", ", tone: "muted" });
          }
          suggestionSegments.push({
            text: match,
            tone: "accent",
            actionCommand: `open ${match}`,
          });
        });
        suggestionSegments.push({ text: "?", tone: "muted" });
        lines.push(line(suggestionSegments));
      }

      return { lines };
    },
  },
  {
    name: "skills",
    usage: "skills [category]",
    description: "Display technical skills and proficiency bars.",
    execute: (args) => {
      if (args.length === 0) {
        return { lines: renderSkillsLines() };
      }

      const query = args.join(" ").trim().toLowerCase();
      const mappedCategory = SKILL_CATEGORY_ALIASES[query];
      const matched = skillGroups.filter(
        (group) =>
          group.category.toLowerCase() === query ||
          (mappedCategory !== undefined && group.category === mappedCategory)
      );

      if (matched.length === 0) {
        return {
          lines: [
            textLine(`Unknown skill category: '${args.join(" ")}'.`, "error"),
            textLine(
              `Available categories: ${SKILL_COMPLETION_KEYS.join(", ")}`,
              "muted"
            ),
          ],
        };
      }

      return { lines: renderSkillsLines(matched) };
    },
  },
  {
    name: "certs",
    usage: "certs",
    description: "List certifications and verification links.",
    execute: () => ({
      lines: renderCertsLines(),
    }),
  },
  {
    name: "contact",
    usage: "contact [--info]",
    description: "Open the contact page, or print contact info inline.",
    execute: (args, ctx) => {
      if (args.includes("--info") || args.includes("-i")) {
        return { lines: renderContactLines() };
      }

      ctx.navigate("/contact");
      return {
        lines: [
          textLine("Navigating to /contact...", "success"),
          line([
            { text: "Tip: run ", tone: "muted" },
            {
              text: "contact --info",
              tone: "accent",
              actionCommand: "contact --info",
            },
            { text: " to view details inline.", tone: "muted" },
          ]),
        ],
      };
    },
  },
  {
    name: "resume",
    usage: "resume [--download]",
    description: "Open the resume page or download the CV PDF.",
    execute: (args, ctx) => {
      if (args.includes("--download") || args.includes("-d")) {
        ctx.downloadFile(siteConfig.resumeUrl);
        return {
          lines: [
            line([
              { text: "Downloading CV: ", tone: "success" },
              {
                text: siteConfig.resumeUrl,
                tone: "accent",
                href: siteConfig.resumeUrl,
              },
            ]),
          ],
        };
      }

      ctx.navigate("/resume");
      return {
        lines: [
          textLine("Navigating to /resume...", "success"),
          line([
            { text: "Tip: run ", tone: "muted" },
            {
              text: "resume --download",
              tone: "accent",
              actionCommand: "resume --download",
            },
            { text: " to download the PDF directly.", tone: "muted" },
          ]),
        ],
      };
    },
  },
  {
    name: "hire",
    usage: "hire",
    description: "Show hiring links, email, location, and resume.",
    execute: () => ({
      lines: renderHireLines(),
    }),
  },
  {
    name: "theme",
    usage: "theme [light|dark]",
    description: "Show or switch the site color theme.",
    execute: (args, ctx) => {
      if (args.length === 0) {
        return {
          lines: [
            line([
              { text: "Current theme: ", tone: "muted" },
              { text: ctx.theme ?? "system", tone: "accent" },
            ]),
            line([
              { text: "Usage: theme <", tone: "muted" },
              {
                text: "light",
                tone: "accent",
                actionCommand: "theme light",
              },
              { text: "|", tone: "muted" },
              {
                text: "dark",
                tone: "accent",
                actionCommand: "theme dark",
              },
              { text: ">", tone: "muted" },
            ]),
          ],
        };
      }

      const next = args[0].toLowerCase();
      if (next !== "light" && next !== "dark") {
        return {
          lines: [
            textLine(`Invalid theme '${args[0]}'. Use 'light' or 'dark'.`, "error"),
          ],
        };
      }

      ctx.setTheme(next);
      return {
        lines: [textLine(`Theme switched to ${next}.`, "success")],
      };
    },
  },
  {
    name: "sound",
    usage: "sound [on|off]",
    description: "Check or toggle interactive sound effects.",
    execute: (args, ctx) => {
      if (args.length === 0) {
        return {
          lines: [
            line([
              { text: "Sound effects: ", tone: "muted" },
              { text: ctx.soundEnabled ? "on" : "off", tone: "accent" },
            ]),
            line([
              { text: "Usage: sound <", tone: "muted" },
              { text: "on", tone: "accent", actionCommand: "sound on" },
              { text: "|", tone: "muted" },
              { text: "off", tone: "accent", actionCommand: "sound off" },
              { text: ">", tone: "muted" },
            ]),
          ],
        };
      }

      const next = args[0].toLowerCase();
      if (next !== "on" && next !== "off") {
        return {
          lines: [
            textLine(`Invalid sound option '${args[0]}'. Use 'on' or 'off'.`, "error"),
          ],
        };
      }

      const enabled = next === "on";
      ctx.setSoundEnabled(enabled);
      return {
        lines: [textLine(`Sound effects turned ${next}.`, "success")],
      };
    },
  },
  {
    name: "achievements",
    usage: "achievements",
    description: "View unlocked portfolio achievements.",
    execute: (_args, ctx) => {
      const unlockedSet = new Set(ctx.unlockedIds);
      const unlockedSecrets = SECRETS.filter((secret) =>
        unlockedSet.has(secret.id)
      );
      const lockedSecrets = SECRETS.filter(
        (secret) => !unlockedSet.has(secret.id)
      );
      const unlockedCount = ctx.unlockedIds.length;

      const lines: TerminalLine[] = [
        line([
          { text: "Achievements: ", tone: "heading" },
          {
            text: `${unlockedCount}/${TOTAL_SECRETS} secrets unlocked`,
            tone: "accent",
          },
        ]),
      ];

      if (unlockedSecrets.length === 0) {
        lines.push(
          textLine(
            "No secrets unlocked yet — explore pages, run terminal commands, and hunt for hidden easter eggs!",
            "muted"
          )
        );
      } else {
        lines.push(emptyLine(), textLine("Unlocked:", "heading"));
        for (const secret of unlockedSecrets) {
          lines.push(
            line([
              { text: `  ✓ ${secret.title}`, tone: "success" },
              { text: ` — ${secret.triggerDescription}`, tone: "muted" },
            ])
          );
        }
      }

      if (lockedSecrets.length > 0) {
        lines.push(
          emptyLine(),
          textLine(`Hints (${lockedSecrets.length} remaining):`, "heading")
        );
        for (const secret of lockedSecrets) {
          lines.push(
            line([
              { text: "  ○ ", tone: "muted" },
              { text: secret.hint, tone: "default" },
            ])
          );
        }
      }

      const milestones: ReadonlyArray<{
        label: string;
        required: number;
        href?: string;
      }> = [
        {
          label: "Terminal Themes",
          required: REWARD_MILESTONES.terminalThemes,
        },
        {
          label: "Accent Palettes",
          required: REWARD_MILESTONES.accentPalettes,
        },
        {
          label: "/secrets Vault",
          required: REWARD_MILESTONES.secretsVault,
          href: "/secrets",
        },
        {
          label: "100% Collector Card",
          required: REWARD_MILESTONES.completionCard,
        },
      ];

      lines.push(emptyLine(), textLine("Reward Milestones:", "heading"));
      for (const milestone of milestones) {
        const reached = unlockedCount >= milestone.required;
        const segments: TerminalSegment[] = [
          {
            text: reached ? "  ★ " : "  · ",
            tone: reached ? "success" : "muted",
          },
          {
            text: `${milestone.label} (${milestone.required}/${TOTAL_SECRETS})`,
            tone: reached ? "accent" : "muted",
          },
          {
            text: reached ? " — Unlocked" : " — Locked",
            tone: reached ? "success" : "muted",
          },
        ];

        if (reached && milestone.href) {
          segments.push(
            { text: "  ", tone: "default" },
            {
              text: "[Open /secrets]",
              tone: "accent",
              href: milestone.href,
            }
          );
        }

        lines.push(line(segments));
      }

      return { lines };
    },
  },
  {
    name: "play",
    usage: "play [snake|bug-squash]",
    description: "Launch a mini-game (snake or bug-squash).",
    execute: (args, ctx) => {
      if (args.length === 0) {
        return {
          lines: [
            textLine("Usage: play <snake|bug-squash>", "accent"),
            line([
              { text: "Available games: ", tone: "muted" },
              { text: "snake", tone: "accent", actionCommand: "play snake" },
              { text: ", ", tone: "muted" },
              {
                text: "bug-squash",
                tone: "accent",
                actionCommand: "play bug-squash",
              },
            ]),
          ],
        };
      }

      const raw = args[0].toLowerCase();
      let game: GameId | null = null;
      if (raw === "snake") {
        game = "snake";
      } else if (raw === "bug-squash" || raw === "bug" || raw === "squash") {
        game = "bug-squash";
      }

      if (!game) {
        return {
          lines: [
            textLine(`Unknown game '${args[0]}'.`, "error"),
            textLine("Available games: snake, bug-squash", "muted"),
          ],
        };
      }

      ctx.openGame(game);
      return {
        lines: [textLine(`Launching ${game}...`, "success")],
      };
    },
  },
  {
    name: "clear",
    usage: "clear",
    description: "Clear the terminal output buffer.",
    execute: (_args, ctx) => {
      ctx.clear();
      return { lines: [], clear: true };
    },
  },
  {
    name: "exit",
    usage: "exit",
    description: "Close the terminal overlay.",
    aliases: ["quit", "q"],
    execute: (_args, ctx) => {
      ctx.close();
      return {
        lines: [textLine("Closing terminal...", "muted")],
      };
    },
  },
];

/**
 * Returns the initial welcome banner lines shown when the terminal opens.
 */
export function getWelcomeLines(): TerminalLine[] {
  return [
    line([
      { text: `${siteConfig.name}`, tone: "heading" },
      { text: ` — ${siteConfig.location}`, tone: "muted" },
    ]),
    line([
      { text: "Type ", tone: "muted" },
      { text: "help", tone: "accent", actionCommand: "help" },
      { text: " for available commands, press ", tone: "muted" },
      { text: "Tab", tone: "accent" },
      {
        text: " to autocomplete, or switch back to Classic view anytime.",
        tone: "muted",
      },
    ]),
  ];
}

/**
 * Parses and executes a command line against `TERMINAL_COMMANDS` and `sudo`.
 */
export function executeCommandLine(
  rawInput: string,
  ctx: CommandContext
): { result: CommandResult; canonicalCommand?: string } {
  const tokens = parseCommandLine(rawInput);
  if (tokens.length === 0) {
    return { result: { lines: [] } };
  }

  const [rawCmd, ...args] = tokens;
  const cmdLower = rawCmd.toLowerCase();

  if (cmdLower === "sudo") {
    if (
      args.length >= 2 &&
      args[0].toLowerCase() === "hire" &&
      args[1].toLowerCase() === "rj"
    ) {
      return {
        result: {
          lines: [
            textLine("[sudo] password for visitor: **********", "muted"),
            textLine(
              "Access granted. Root privileges conferred for hiring RJ.",
              "success"
            ),
            emptyLine(),
            ...renderHireLines(),
          ],
        },
        canonicalCommand: "sudo hire rj",
      };
    }

    return {
      result: {
        lines: [
          line([
            {
              text: "rj is not in the sudoers file — try '",
              tone: "error",
            },
            { text: "hire", tone: "accent", actionCommand: "hire" },
            { text: "' instead.", tone: "error" },
          ]),
        ],
      },
      canonicalCommand: "sudo",
    };
  }

  const commandDef = findCommandDef(cmdLower);
  if (commandDef) {
    return {
      result: commandDef.execute(args, ctx),
      canonicalCommand: commandDef.name,
    };
  }

  const allCommandPool = [
    ...TERMINAL_COMMANDS.map((cmd) => cmd.name),
    "sudo",
  ];
  const suggestions = findClosestStrings(cmdLower, allCommandPool, 2);

  const lines: TerminalLine[] = [
    textLine(`Command not found: ${rawCmd}.`, "error"),
  ];

  if (suggestions.length > 0) {
    const suggestionSegments: TerminalSegment[] = [
      { text: "Did you mean: ", tone: "muted" },
    ];
    suggestions.forEach((suggestion, index) => {
      if (index > 0) {
        suggestionSegments.push({ text: ", ", tone: "muted" });
      }
      suggestionSegments.push({
        text: suggestion,
        tone: "accent",
        actionCommand: suggestion,
      });
    });
    suggestionSegments.push({ text: "?", tone: "muted" });
    lines.push(line(suggestionSegments));
  }

  lines.push(
    line([
      { text: "Type '", tone: "muted" },
      { text: "help", tone: "accent", actionCommand: "help" },
      { text: "' to see all commands.", tone: "muted" },
    ])
  );

  return { result: { lines } };
}
