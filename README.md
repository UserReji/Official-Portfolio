# Robert John L. Aguio — Portfolio

Personal portfolio for **Robert John L. Aguio** (`IT Graduate & Software Developer`, Davao City, Philippines), built with **Next.js 15** (App Router), **TypeScript**, **Tailwind CSS 3**, **Framer Motion**, **Lenis + GSAP**, **next-themes**, **Supabase**, and **Resend**.

---

## Architecture: Two Layers

### 1. Recruiter Fast-Path (Core Layer)
- **Server-rendered routes** where interactive client state is unnecessary (`/`, `/projects`, `/projects/[slug]`, `/about`, `/resume`, `/contact`, plus `/certifications`).
- **2-click access** to project case studies, the embedded/downloadable CV (`public/resume/robert-john-aguio-cv.pdf`), certifications, and contact form.
- **Unblocked navigation**: core pages, links, and content never wait on intros, modals, or animations.
- **Optional Fun Mode toggle**: visitors can switch all cinematic effects and easter eggs off or on anytime via `Fun mode: On/Off` in the footer (`FunModeToggle`).

### 2. Interactive & Cinematic Layer (Fun Mode)
When `Fun Mode` is enabled and `prefers-reduced-motion` is off:
- **Smooth Scroll & Scroll Progress**: `Lenis` synced to `GSAP ScrollTrigger` (`SmoothScrollProvider`) plus a top scroll progress bar (`ScrollProgressBar`).
- **Hero Motion**: `GSAP SplitText` headline reveal, scroll-linked portrait parallax/scale/blur, scroll-velocity marquee, desktop magnetic buttons (`Magnetic`), mobile `DeviceOrientationEvent` portrait tilt, and portrait boop easter egg.
- **Journey Timeline**: scroll-drawn SVG progress line with traveling gold marker (`TimelineSection`), expandable course grade breakdowns, once-per-session `canvas-confetti` graduation burst, and a 3D-CSS mortarboard cap toss (`GradCap3D`).
- **3D Skill Sphere**: interactive Fibonacci-lattice 3D tag cloud (`SkillSphere`) on `md+` screens, with a manual `Sphere / Grid` switch and automatic grid fallback on mobile or reduced motion.
- **Interactive Terminal**: command palette overlay (`TerminalOverlay`, opened via `/`, `` ` ``, or the floating `Terminal` button) with a virtual filesystem (`/about`, `/projects`, `/skills`, `/certs`, `/contact`), Tab autocomplete, command history, and a `"Classic view"` escape hatch.
- **12 Secrets & Cosmetic Rewards**: local-only achievement tracker (`SECRETS` in `src/data/secrets.ts`, `AchievementsDrawer`) unlocking Terminal Themes (`Espresso`, `Amber CRT`, `Slate Mono` at 2/12), Accent Palettes (`Classic Gold`, `Warm Copper`, `Botanical Sage`, `Midnight Slate` at 4/12), the hidden `/secrets` vault at 6/12, and a 100% Collector Card at 12/12.
- **Arcade Mini-Games**: `Packet Snake` (collect real skills & certifications) and `Bug Squash` (60s lane defense), launchable from the terminal (`play snake`, `play bug-squash`), Achievements Drawer, `/secrets`, or triple-clicking `"crafted with intention"` in the footer (`FooterArcadeTrigger`).
- **Opt-In WebAudio Blips**: zero-asset WebAudio cues (`src/lib/sound.ts`), muted by default.
- **Interactive 404 & Boot Sequence**: custom interactive 404 (`InteractiveNotFound` + `NotFoundSecret`) and a skippable 1350ms first-visit boot sequence on `/` (`BootSequence`).

---

## Tech Stack

- **Framework**: Next.js 15 (`App Router`, React 19)
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 3.4 + CSS custom properties (`src/app/globals.css`)
- **Typography**: `DM Sans` (`--font-sans`), `Cormorant Garamond` (`--font-serif`), `JetBrains Mono` (`--font-jetbrains`) via `next/font/google`
- **Motion**: Framer Motion 11, GSAP 3 (`SplitText`, `ScrollTrigger`), Lenis, `canvas-confetti`
- **Theme**: `next-themes` (light/dark) + `[data-palette]` cosmetic overrides
- **Forms & Validation**: `react-hook-form` + `zod`
- **Backend Integrations**: Supabase (server-side testimonials & contact logging) and Resend (optional contact email delivery)

---

## Folder Structure

```text
portfolio/
├── public/
│   ├── certifications/            # Certification badges
│   ├── images/                    # Profile portrait and media
│   ├── projects/                  # Project cover assets
│   ├── resume/                    # Downloadable CV PDF
│   ├── og-image.svg
│   ├── robots.txt
│   └── site.webmanifest
├── src/
│   ├── app/
│   │   ├── about/page.tsx
│   │   ├── admin/
│   │   │   ├── layout.tsx
│   │   │   └── testimonials/page.tsx
│   │   ├── api/
│   │   │   ├── contact/route.ts   # Contact submission (Resend + Supabase)
│   │   │   └── testimonials/      # Testimonials CRUD API routes
│   │   ├── blog/page.tsx
│   │   ├── certifications/page.tsx
│   │   ├── contact/page.tsx
│   │   ├── projects/
│   │   │   ├── page.tsx
│   │   │   └── [slug]/page.tsx
│   │   ├── resume/page.tsx
│   │   ├── secrets/page.tsx       # Hidden secrets & arcade vault
│   │   ├── globals.css            # Design tokens, palette overrides, utilities
│   │   ├── layout.tsx             # Fonts, ThemeProvider, FunProvider, SmoothScrollProvider
│   │   ├── not-found.tsx          # Interactive 404 + lost-and-found trigger
│   │   ├── page.tsx               # Home page
│   │   ├── robots.ts
│   │   └── sitemap.ts
│   ├── components/
│   │   ├── effects/
│   │   │   └── cursor-spotlight.tsx
│   │   ├── fun/
│   │   │   ├── games/
│   │   │   │   ├── bug-squash.tsx
│   │   │   │   └── packet-snake.tsx
│   │   │   ├── achievement-toast.tsx
│   │   │   ├── achievements-drawer.tsx
│   │   │   ├── boot-sequence.tsx
│   │   │   ├── esp32-led.tsx
│   │   │   ├── footer-arcade-trigger.tsx
│   │   │   ├── footer-curtain.tsx
│   │   │   ├── fun-mode-toggle.tsx
│   │   │   ├── fun-overlays.tsx
│   │   │   ├── fun-provider.tsx
│   │   │   ├── game-modal.tsx
│   │   │   ├── interactive-not-found.tsx
│   │   │   ├── magnetic.tsx
│   │   │   ├── not-found-secret.tsx
│   │   │   ├── scroll-progress-bar.tsx
│   │   │   ├── secret-listeners.tsx
│   │   │   ├── secrets-vault.tsx
│   │   │   ├── smooth-scroll-provider.tsx
│   │   │   ├── sound-toggle.tsx
│   │   │   ├── terminal-overlay.tsx
│   │   │   └── tilt-card.tsx
│   │   ├── layout/                # Navbar, Footer, ThemeProvider, ThemeToggle
│   │   ├── projects/              # ProjectCard, ProjectsExplorer
│   │   ├── sections/              # HeroSection, SkillsSection, SkillSphere, TimelineSection, etc.
│   │   ├── ui/                    # Primitives (Button, Card, Badge, Input, animated, motion)
│   │   ├── contact-form.tsx
│   │   └── resume-viewer.tsx
│   ├── data/
│   │   ├── certifications.ts
│   │   ├── projects.ts
│   │   ├── secrets.ts             # 12 secrets, reward milestones, palettes, terminal themes
│   │   ├── skills.ts
│   │   ├── testimonials.json
│   │   ├── testimonials.ts
│   │   └── timeline.ts
│   ├── hooks/
│   │   ├── use-is-coarse-pointer.ts
│   │   ├── use-page-visible.ts
│   │   └── use-reduced-motion.ts
│   ├── lib/
│   │   ├── game-facts.ts          # Packet Snake deck & local high-score helpers
│   │   ├── site.ts                # Site config, social links, navLinks, resumeUrl
│   │   ├── skill-projects.ts
│   │   ├── sound.ts               # WebAudio synthesizer cues (playBlip)
│   │   ├── storage.ts             # Safe localStorage/sessionStorage wrappers + memory fallback
│   │   ├── supabase-server.ts     # Server-only Supabase REST helper
│   │   ├── terminal-commands.ts   # Terminal parser, virtual FS, autocomplete, commands
│   │   └── utils.ts
│   └── types/
│       └── index.ts
├── .env.example
├── next.config.mjs
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

---

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment**:
   Copy `.env.example` to `.env.local` and populate the variables you need (see below).
3. **Run development server**:
   ```bash
   npm run dev
   ```
4. **Verify & build**:
   ```bash
   npm run type-check
   npm run lint
   npm run build
   npm run start
   ```

---

## Environment Variables

All variables defined in `.env.example`:

| Variable | Scope | Required | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public | Recommended | Canonical base URL for metadata, Open Graph, sitemap, and `siteConfig.url`. |
| `NEXT_PUBLIC_GITHUB_USERNAME` | Public | Optional | GitHub handle used for GitHub stats integration. |
| `NEXT_PUBLIC_EMAIL` | Public | Optional | Public contact email fallback used when `CONTACT_TO_EMAIL` is unset. |
| `RESEND_API_KEY` | Server | Optional | Resend API key for sending emails from `POST /api/contact`. |
| `CONTACT_TO_EMAIL` | Server | Optional | Recipient inbox for contact form submissions (falls back to `NEXT_PUBLIC_EMAIL` / `siteConfig.email`). |
| `CONTACT_FROM_EMAIL` | Server | Optional | Verified sender address for Resend (e.g. `Portfolio <onboarding@resend.dev>`). |
| `SUPABASE_URL` | Server | Optional | Supabase project URL for server-side queries (`src/lib/supabase-server.ts`). |
| `SUPABASE_SERVICE_ROLE_KEY` | Server | Optional | Supabase service role key (preferred server-only key; never expose client-side). |
| `SUPABASE_SECRET_KEY` | Server | Optional | Alternative Supabase server secret key used if `SUPABASE_SERVICE_ROLE_KEY` is unset. |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Optional | Public Supabase URL fallback when `SUPABASE_URL` is not set. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Optional | Publishable anon key if browser/client Supabase usage is added. |
| `ADMIN_PASSWORD` | Server | Optional | Password protecting `/admin/testimonials` and testimonial mutation endpoints. |

---

## Developer How-To Guides

### How to Disable Fun Mode

- **For visitors (UI)**: Click **`Fun mode: On`** in the site footer (`src/components/fun/fun-mode-toggle.tsx`) to toggle it to `Fun mode: Off`. This closes active overlays, clears active toasts, resets `[data-palette]` to `default`, and persists `false` in `localStorage`.
- **Via browser storage**: Set `localStorage.setItem("rj:fun-mode", "false")` (read via `STORAGE_KEYS.funMode` in `src/components/fun/fun-provider.tsx`).
- **As the site-wide default**: In `src/components/fun/fun-provider.tsx`, change both the initial state (`useState<boolean>(true)`) and the hydration fallback (`readPersistedBoolean(STORAGE_KEYS.funMode, true)`) from `true` to `false`.

### How to Add a New Secret

1. **Add the ID** to the `SecretId` union in `src/data/secrets.ts`.
2. **Register its metadata** in the `SECRETS` array in `src/data/secrets.ts` (`id`, `title`, `hint`, `triggerDescription`, optional `reward`, and `category`: `"exploration" | "terminal" | "interaction" | "arcade" | "timing"`).
3. **Wire the trigger** by calling `unlock("<your-secret-id>")` from `useFun()` / `useOptionalFun()` inside a component or `src/components/fun/secret-listeners.tsx`. `unlock()` automatically guards against SSR/unhydrated state, disabled Fun Mode, and duplicate unlocks, persists to `rj:achievements`, and displays `AchievementToast`.
4. **Verify counters & rewards**: `TOTAL_SECRETS` derives from `SECRETS.length`, which automatically updates `AchievementsDrawer`, `/secrets` (`SecretsVault`), and the floating trophy counter. Review `REWARD_MILESTONES` in `src/data/secrets.ts` if the completion milestone (`TOTAL_SECRETS`) affects pacing.

### How to Add a New Terminal Command

1. **Add a `TerminalCommandDef` entry** to `TERMINAL_COMMANDS` in `src/lib/terminal-commands.ts` with `name`, `usage`, `description`, optional `aliases`, and `execute(args, ctx)`.
2. **Source output strictly from real data**: pull copy, links, counts, skills, projects, and certifications from `src/data/*` and `src/lib/site.ts` — never hardcode duplicate or invented facts.
3. **Add contextual Tab completion (if the command takes arguments)**: update `getAutocompleteMatches` in `src/lib/terminal-commands.ts` to suggest valid arguments when Token 1 matches your command. (Top-level command-name Tab completion, fuzzy `"Did you mean"` suggestions, and `help` listing are generated automatically from `TERMINAL_COMMANDS`.)
4. **Update `terminal-overlay.tsx` (optional)**: if you want a quick-action chip in the toolbar, add the command name to `QUICK_COMMANDS` in `src/components/fun/terminal-overlay.tsx`.

---

## License

MIT — fork, modify, and use freely. Attribution appreciated.
