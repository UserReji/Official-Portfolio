"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Compass, Home, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOptionalFun } from "@/components/fun/fun-provider";
import { navLinks } from "@/lib/site";
import { cn } from "@/lib/utils";

export function InteractiveNotFound() {
  const fun = useOptionalFun();
  const pathname = usePathname();

  const hydrated = fun?.hydrated ?? false;
  const funMode = fun?.funMode ?? false;
  const reducedMotion = fun?.reducedMotion ?? false;
  const openTerminal = fun?.openTerminal;

  if (!hydrated || !funMode) {
    return (
      <div className="text-center max-w-md">
        <p className="text-7xl font-bold text-gradient">404</p>
        <h1 className="mt-4 text-2xl font-bold">Page not found</h1>
        <p className="mt-2 text-muted-foreground">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button asChild variant="gradient">
            <Link href="/">
              <Home className="h-4 w-4" />
              Back home
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/projects">
              <ArrowLeft className="h-4 w-4" />
              View projects
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const requestedPath = pathname && pathname.length > 0 ? pathname : "/unknown";

  return (
    <section
      aria-labelledby="interactive-404-title"
      className="max-w-xl w-full min-w-0 border border-primary/40 bg-card text-card-foreground shadow-xl overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/30 bg-[#1F1A16] px-4 py-2.5 text-[#F0EDE8]">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="h-2 w-2 shrink-0 rounded-full bg-[#D4B896]"
            aria-hidden="true"
          />
          <span className="truncate font-mono text-xs tracking-wide text-[#F0EDE8]">
            rj@portfolio — 404
          </span>
        </div>
        <span className="shrink-0 border border-primary/40 bg-primary/15 px-2 py-0.5 font-mono text-[11px] tracking-wide text-[#D4B896]">
          command not found
        </span>
      </div>

      <div className="min-w-0 space-y-5 p-5 sm:p-6">
        <div className="space-y-1.5 font-mono text-xs sm:text-sm">
          <p className="min-w-0 break-all text-foreground">
            <span className="text-primary select-none">$ </span>
            <span>open {requestedPath}</span>
          </p>
          <p className="min-w-0 break-all text-muted-foreground">
            rj: {requestedPath}: route not found (exit code 404)
          </p>
        </div>

        <div className="border-t border-border/80 pt-4">
          <h1
            id="interactive-404-title"
            className="mb-3 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground"
          >
            <Compass className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Available routes</span>
          </h1>
          <nav aria-label="Available portfolio routes">
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {navLinks.map((route) => (
                <li key={route.href} className="min-w-0">
                  <Link
                    href={route.href}
                    className="group flex min-w-0 items-center justify-between gap-2 border border-border/80 bg-background/60 px-3 py-2 font-mono text-xs transition-colors hover:border-primary/60 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <span className="truncate font-medium text-primary">
                      {route.href}
                    </span>
                    <span className="shrink-0 text-muted-foreground transition-colors group-hover:text-foreground">
                      {route.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <p className="border-l-2 border-primary/50 pl-3 font-mono text-xs text-muted-foreground">
          Secret progress: discovering this page counts toward &ldquo;Off the
          Map&rdquo;.
        </p>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <Button
            asChild
            variant="default"
            className={cn(
              "rounded-none",
              reducedMotion && "transition-none hover:translate-y-0"
            )}
          >
            <Link href="/">
              <Home className="h-4 w-4" aria-hidden="true" />
              Back home
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className={cn(
              "rounded-none border-primary/40",
              reducedMotion && "transition-none"
            )}
          >
            <Link href="/projects">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              View projects
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => openTerminal?.()}
            className={cn(
              "rounded-none border-primary/40",
              reducedMotion && "transition-none"
            )}
          >
            <Terminal className="h-4 w-4 text-primary" aria-hidden="true" />
            Open terminal
          </Button>
        </div>
      </div>
    </section>
  );
}
