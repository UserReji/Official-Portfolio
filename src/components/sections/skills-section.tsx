"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { useOptionalFun } from "@/components/fun/fun-provider";
import { getProjectsForSkill } from "@/lib/skill-projects";
import { cn } from "@/lib/utils";
import type { SkillGroup } from "@/types";
import { SkillIcon } from "./skill-icons";

interface SkillsSectionProps {
  groups: SkillGroup[];
}

type SkillsViewMode = "sphere" | "grid";

const PROFICIENCY_LABELS = [
  "—",
  "Basic",
  "Familiar",
  "Proficient",
  "Advanced",
  "Expert",
] as const;

function SkillSphereSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
    >
      <div className="lg:col-span-7 flex flex-col items-center">
        <div className="w-full h-[400px] xl:h-[440px] flex items-center justify-center border border-border/30 bg-card/30">
          <div className="h-64 w-64 rounded-full border border-border/50 animate-pulse" />
        </div>
        <div className="mt-2 h-4 w-56 bg-muted/60 rounded animate-pulse" />
      </div>
      <div className="lg:col-span-5">
        <div className="border border-border/50 bg-card p-6 md:p-8 min-h-[340px] flex flex-col justify-between">
          <div className="space-y-3">
            <div className="h-3 w-24 bg-muted rounded animate-pulse" />
            <div className="h-7 w-44 bg-muted rounded animate-pulse" />
            <div className="h-4 w-full bg-muted/70 rounded animate-pulse" />
            <div className="h-4 w-4/5 bg-muted/70 rounded animate-pulse" />
          </div>
          <div className="flex flex-wrap gap-2 pt-6">
            <div className="h-7 w-20 rounded-full bg-muted/70 animate-pulse" />
            <div className="h-7 w-24 rounded-full bg-muted/70 animate-pulse" />
            <div className="h-7 w-16 rounded-full bg-muted/70 animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}

const SkillSphere = dynamic(
  () => import("./skill-sphere").then((m) => m.SkillSphere),
  {
    ssr: false,
    loading: () => <SkillSphereSkeleton />,
  }
);

export function SkillsSection({ groups }: SkillsSectionProps) {
  const fun = useOptionalFun();
  const funMode = fun?.funMode ?? false;
  const reducedMotion = fun?.reducedMotion ?? false;
  const hydrated = fun?.hydrated ?? false;

  const [active, setActive] = useState(0);
  const [view, setView] = useState<SkillsViewMode>("sphere");
  const [isMdUp, setIsMdUp] = useState(false);
  const [nearViewport, setNearViewport] = useState(false);
  const [activeGridSkill, setActiveGridSkill] = useState<string | null>(null);

  const sectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }

    const mediaQuery = window.matchMedia("(min-width: 768px)");
    setIsMdUp(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setIsMdUp(event.matches);
    };

    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", handleChange);
      return () => {
        mediaQuery.removeEventListener("change", handleChange);
      };
    }

    mediaQuery.addListener(handleChange);
    return () => {
      mediaQuery.removeListener(handleChange);
    };
  }, []);

  const sphereEligible = hydrated && funMode && !reducedMotion && isMdUp;

  useEffect(() => {
    if (!sphereEligible || nearViewport) {
      return;
    }

    const target = sectionRef.current;
    if (!target) return;

    if (typeof IntersectionObserver === "undefined") {
      setNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px" }
    );

    observer.observe(target);

    return () => {
      observer.disconnect();
    };
  }, [sphereEligible, nearViewport]);

  const current = groups[active] ?? groups[0];

  const projectsBySkillName = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getProjectsForSkill>>();
    for (const group of groups) {
      for (const skill of group.skills) {
        map.set(skill.name, getProjectsForSkill(skill.name));
      }
    }
    return map;
  }, [groups]);

  const showSphere = sphereEligible && view === "sphere";

  return (
    <div ref={sectionRef} className="space-y-6">
      {sphereEligible && (
        <div className="flex items-center justify-end">
          <div
            role="group"
            aria-label="Skills display view"
            className="inline-flex items-center border border-border/60 bg-card p-1 rounded-full"
          >
            <button
              type="button"
              aria-pressed={view === "sphere"}
              onClick={() => setView("sphere")}
              className={cn(
                "px-3.5 py-1 rounded-full font-sans text-xs tracking-[0.08em] uppercase transition-colors",
                view === "sphere"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Sphere
            </button>
            <button
              type="button"
              aria-pressed={view === "grid"}
              onClick={() => setView("grid")}
              className={cn(
                "px-3.5 py-1 rounded-full font-sans text-xs tracking-[0.08em] uppercase transition-colors",
                view === "grid"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Grid
            </button>
          </div>
        </div>
      )}

      {showSphere ? (
        <>
          {nearViewport ? (
            <SkillSphere groups={groups} />
          ) : (
            <SkillSphereSkeleton />
          )}

          {/* Screen-reader accessible structured skill directory */}
          <div className="sr-only">
            {groups.map((group) => (
              <section key={group.category}>
                <h3>{group.category}</h3>
                <ul>
                  {group.skills.map((skill) => {
                    const matched = projectsBySkillName.get(skill.name) ?? [];
                    const projectTitles = matched
                      .map((project) => project.title)
                      .join(", ");
                    return (
                      <li key={skill.name}>
                        {skill.name} — {PROFICIENCY_LABELS[skill.level]}
                        {projectTitles ? ` (Projects: ${projectTitles})` : ""}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Category tabs */}
          <div className="lg:col-span-1 flex flex-col gap-0">
            {groups.map((group, i) => (
              <button
                key={group.category}
                type="button"
                onClick={() => {
                  setActive(i);
                  setActiveGridSkill(null);
                }}
                className={`text-left px-0 py-4 border-b border-border/40 transition-all duration-300 ${
                  active === i
                    ? "border-l-2 border-l-primary pl-4"
                    : "pl-0 hover:pl-2"
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3
                    className={`font-sans text-xs tracking-[0.12em] uppercase transition-colors ${
                      active === i ? "text-primary" : "text-muted-foreground"
                    }`}
                  >
                    {group.category}
                  </h3>
                  <span className="font-serif text-sm text-muted-foreground/60">
                    {group.skills.length}
                  </span>
                </div>
                {active === i && group.description && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="font-sans text-xs text-muted-foreground mt-1 leading-relaxed"
                  >
                    {group.description}
                  </motion.p>
                )}
              </button>
            ))}
          </div>

          {/* Skills grid */}
          <div className="lg:col-span-3">
            {current && (
              <motion.div
                key={active}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reducedMotion ? 0.15 : 0.4 }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                {current.skills.map((skill, i) => {
                  const linkedProjects =
                    projectsBySkillName.get(skill.name) ?? [];
                  const showLinkedPills =
                    funMode &&
                    linkedProjects.length > 0 &&
                    activeGridSkill === skill.name;

                  return (
                    <motion.div
                      key={skill.name}
                      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={
                        reducedMotion
                          ? { duration: 0.15 }
                          : { delay: i * 0.04, duration: 0.35 }
                      }
                      onMouseEnter={() => {
                        if (funMode && linkedProjects.length > 0) {
                          setActiveGridSkill(skill.name);
                        }
                      }}
                      onMouseLeave={() => {
                        if (activeGridSkill === skill.name) {
                          setActiveGridSkill(null);
                        }
                      }}
                      className="group border border-border/50 bg-card hover:border-primary/30 transition-colors duration-300 p-5"
                    >
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <SkillIcon
                            name={skill.name}
                            className="text-muted-foreground group-hover:text-primary transition-colors"
                          />
                          {funMode && linkedProjects.length > 0 ? (
                            <button
                              type="button"
                              aria-expanded={showLinkedPills}
                              onClick={() =>
                                setActiveGridSkill((prev) =>
                                  prev === skill.name ? null : skill.name
                                )
                              }
                              className="font-sans text-sm text-foreground text-left truncate hover:text-primary transition-colors focus:outline-none focus-visible:underline"
                            >
                              {skill.name}
                            </button>
                          ) : (
                            <span className="font-sans text-sm text-foreground truncate">
                              {skill.name}
                            </span>
                          )}
                        </div>
                        <span className="font-serif italic text-muted-foreground/60 text-sm shrink-0">
                          {PROFICIENCY_LABELS[skill.level]}
                        </span>
                      </div>
                      <div className="h-px bg-border overflow-hidden">
                        <motion.div
                          initial={
                            reducedMotion
                              ? { width: `${(skill.level / 5) * 100}%` }
                              : { width: 0 }
                          }
                          animate={{ width: `${(skill.level / 5) * 100}%` }}
                          transition={
                            reducedMotion
                              ? { duration: 0 }
                              : { duration: 0.9, ease: "easeOut", delay: i * 0.04 }
                          }
                          className="h-full bg-primary"
                        />
                      </div>
                      {funMode && linkedProjects.length > 0 && (
                        <div
                          className={cn(
                            "flex flex-wrap gap-1.5 transition-all duration-200 overflow-hidden",
                            showLinkedPills
                              ? "mt-3 max-h-24 opacity-100"
                              : "mt-0 max-h-0 opacity-0 group-hover:mt-3 group-hover:max-h-24 group-hover:opacity-100 group-focus-within:mt-3 group-focus-within:max-h-24 group-focus-within:opacity-100"
                          )}
                        >
                          {linkedProjects.map((project) => (
                            <Link
                              key={project.slug}
                              href={`/projects/${project.slug}`}
                              className="font-sans text-[11px] px-2 py-0.5 rounded-full border border-primary/40 bg-primary/5 text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
                            >
                              {project.title}
                            </Link>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
