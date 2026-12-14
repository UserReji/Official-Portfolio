# CLAUDE.md — Engineering Guide

Repository guide for AI coding agents and contributors working in `d:\FOR CODINGS\portfolio`.

---

## Stack & Commands

- **Framework**: Next.js 15 (`App Router`, React 19, TypeScript 5.6)
- **Styling**: Tailwind CSS 3.4 + CSS custom properties in `src/app/globals.css`
- **Motion & Interactive**: Framer Motion 11, GSAP 3 (`SplitText`, `ScrollTrigger`), Lenis, `canvas-confetti`
- **Backend / Integrations**: Supabase (`src/lib/supabase-server.ts`), Resend (`src/app/api/contact/route.ts`), `react-hook-form` + `zod`

### Verification Scripts
Run these cleanly before completing any code change:

```bash
npm run type-check   # tsc --noEmit
npm run lint         # next lint
npm run build        # next build
```

Development server: `npm run dev` (never commit `dev*.log`).

---

## Design Tokens & Typography

- **Fonts** (configured via `next/font/google` in `src/app/layout.tsx` and mapped in `src/app/globals.css`):
  - Sans body / UI: `DM Sans` (`--font-sans`)
  - Display / headings / editorial: `Cormorant Garamond` (`--font-serif`)
  - Code / terminal / counters: `JetBrains Mono` (`--font-jetbrains`)
- **Color Palette (`src/app/globals.css`)**:
  - Light `:root` tokens: cream `--cream: #F7F4EF` (`--background: 36 33% 97%`), warm white `--warm-white: #FDFCFA`, stone `--stone: #E8E3DA`, ash `--ash: #C9C3B8`, espresso `--espresso: #1F1A16` (`--foreground: 20 18% 10%`), gold `--gold: #9E7E5A` (`--primary: 30 28% 48%`), light gold `--gold-light: #D4B896`.
  - Dark `.dark` tokens: deep espresso `--background: 20 14% 10%`, `--cream: #1E1916`, `--warm-white: #231F1C`, `--espresso: #F0EDE8`, `--gold: #C4A47A`.
  - Cosmetic `[data-palette]` overrides (`copper`, `sage`, `midnight`) apply on `<html>` only when Fun Mode is active (`document.documentElement.dataset.palette`).

---

## Non-Negotiable Architecture Rules

### 1. Zero Invented Facts
- **Single source of truth**: every bio line, contact detail, project, technology stack, certification, timeline milestone, skill level, and social link MUST read from `src/lib/site.ts` and `src/data/*` (`projects.ts`, `skills.ts`, `certifications.ts`, `timeline.ts`, `testimonials.ts`, `secrets.ts`).
- Never hardcode duplicate portfolio facts, fake metrics, unverified URLs, or invented credentials in UI components, terminal commands, or mini-games.

### 2. Recruiter Fast-Path & SSR
- Keep pages as **Server Components** by default whenever client state is not required.
- Never gate core navigation (`/`, `/projects`, `/projects/[slug]`, `/about`, `/resume`, `/certifications`, `/contact`) behind interactive overlays, boot animations, or Fun Mode checks.
- `TerminalOverlay` (`src/components/fun/terminal-overlay.tsx`) must always retain its visible **`"Classic view"`** escape button (`handleClassicView`) so visitors can immediately return to standard page browsing.
- Respect `funMode` cleanly: when `Fun Mode` is off, interactive overlays (`FunOverlays`), `BootSequence`, `SkillSphere`, confetti, and secret listeners must degrade gracefully or unmount without breaking layout or navigation.

### 3. Performance Budget & Lazy Boundaries
- Heavy interactive modules and animation libraries MUST remain dynamically imported (`next/dynamic` with `{ ssr: false }`) or loaded via dynamic `import()`:
  - `TerminalOverlay`, `AchievementsDrawer`, `GameModal`, and `BootSequence` in `src/components/fun/fun-overlays.tsx`
  - `PacketSnake` and `BugSquash` in `src/components/fun/game-modal.tsx`
  - `SkillSphere` in `src/components/sections/skills-section.tsx`
  - `lenis`, `gsap`, `gsap/ScrollTrigger` in `src/components/fun/smooth-scroll-provider.tsx`
  - `gsap`, `gsap/SplitText` in `src/components/sections/hero.tsx`
  - `canvas-confetti` in `src/components/sections/timeline-section.tsx`
- Do not move these into top-level static imports in layouts or server-rendered pages.

### 4. Accessibility & Reduced Motion
- Honor `prefers-reduced-motion` via `useReducedMotion()` (`src/hooks/use-reduced-motion.ts`) and `motionAllowed` (`funMode && !reducedMotion`) from `useFun()`.
- Honor touch/coarse devices via `useIsCoarsePointer()` (`src/hooks/use-is-coarse-pointer.ts`); avoid cursor-only traps and provide touch/grid fallbacks (e.g., `SkillSphere` grid fallback below `md` or when reduced motion is active).
- All interactive dialogs/drawers (`TerminalOverlay`, `AchievementsDrawer`, `GameModal`, `BootSequence`) must use `role="dialog"`, `aria-modal="true"`, keyboard focus trapping (for multi-control modals), `Esc` dismissal, and focus restoration to the trigger element on close.
- All animation loops, `requestAnimationFrame` tickers, `setInterval`/`setTimeout` game loops, and timers MUST pause or gate on `usePageVisible()` (`src/hooks/use-page-visible.ts` / `pageVisible` from `useFun()`).

### 5. Opt-In Sound & Local-Only Persistence
- **Sound is opt-in (off by default)**: `soundEnabled` defaults to `false` in `FunProvider`, and audio cues must use zero-asset WebAudio synthesis via `playBlip()` in `src/lib/sound.ts` — never bundle audio files or auto-play sound without explicit user opt-in.
- **Safe browser storage**: all `localStorage` and `sessionStorage` reads/writes MUST go through `safeGetItem`, `safeSetItem`, `safeRemoveItem`, `safeGetJSON`, and `safeSetJSON` in `src/lib/storage.ts` (wrapped in `try/catch` with an in-memory `Map` fallback).
- **Zero backend storage for Fun Mode**: do NOT create Supabase tables, migrations, or API routes for achievements, unlocked secrets, cosmetic palettes, or mini-game high scores. All Fun Mode progression lives strictly in browser storage (`rj:*` keys).

### 6. Git & Verification Hygiene
- **Never commit** `.env*` files, `dev*.log` (`dev.log`, `dev-server.log`, `dev-server.err.log`), or `tsconfig.tsbuildinfo`.
- Always run `npm run type-check`, `npm run lint`, and `npm run build` after edits and confirm all three pass with zero errors before concluding work.
