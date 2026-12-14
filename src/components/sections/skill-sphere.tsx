"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { usePageVisible } from "@/hooks/use-page-visible";
import {
  doesProjectTechMatchSkill,
  getProjectsForSkill,
} from "@/lib/skill-projects";
import { cn } from "@/lib/utils";
import type { ProjectCategory, Skill, SkillGroup } from "@/types";
import { SkillIcon } from "./skill-icons";

interface SkillSphereProps {
  groups: SkillGroup[];
}

interface SkillItem {
  skill: Skill;
  category: string;
}

interface SpherePoint {
  x: number;
  y: number;
  z: number;
}

interface DragState {
  active: boolean;
  pointerId: number | null;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  moved: boolean;
}

const PROFICIENCY_LABELS = [
  "—",
  "Basic",
  "Familiar",
  "Proficient",
  "Advanced",
  "Expert",
] as const;

const PROJECT_CATEGORY_LABELS: Record<ProjectCategory, string> = {
  "web-development": "Web Development",
  ai: "AI",
  iot: "IoT",
  academic: "Academic",
};

const QUICK_JUMP_NAMES = [
  "Laravel",
  "ESP32 / Arduino",
  "React",
  "Next.js",
  "Python",
  "MySQL",
] as const;

const BASE_VEL_Y = 0.0024;
const BASE_VEL_X = 0.0007;

function createFibonacciPoints(count: number): SpherePoint[] {
  const points: SpherePoint[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i += 1) {
    const y = count > 1 ? 1 - (i / (count - 1)) * 2 : 0;
    const radial = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;

    points.push({
      x: Math.cos(theta) * radial,
      y,
      z: Math.sin(theta) * radial,
    });
  }

  return points;
}

function rotatePoint(point: SpherePoint, angleX: number, angleY: number): void {
  const cosY = Math.cos(angleY);
  const sinY = Math.sin(angleY);
  const x1 = point.x * cosY + point.z * sinY;
  const z1 = -point.x * sinY + point.z * cosY;

  const cosX = Math.cos(angleX);
  const sinX = Math.sin(angleX);
  const y2 = point.y * cosX - z1 * sinX;
  const z2 = point.y * sinX + z1 * cosX;

  const len = Math.hypot(x1, y2, z2) || 1;
  point.x = x1 / len;
  point.y = y2 / len;
  point.z = z2 / len;
}

export function SkillSphere({ groups }: SkillSphereProps) {
  const pageVisible = usePageVisible();

  const items = useMemo<SkillItem[]>(() => {
    const list: SkillItem[] = [];
    for (const group of groups) {
      for (const skill of group.skills) {
        list.push({ skill, category: group.category });
      }
    }
    return list;
  }, [groups]);

  const quickJumpItems = useMemo<SkillItem[]>(() => {
    const byName = new Map(
      items.map((item) => [item.skill.name.toLowerCase(), item])
    );
    const resolved: SkillItem[] = [];
    for (const name of QUICK_JUMP_NAMES) {
      const match = byName.get(name.toLowerCase());
      if (match) {
        resolved.push(match);
      }
    }
    return resolved.length > 0 ? resolved : items.slice(0, 6);
  }, [items]);

  const [hoveredItem, setHoveredItem] = useState<SkillItem | null>(null);
  const [selectedItem, setSelectedItem] = useState<SkillItem | null>(null);

  const activeItem = hoveredItem ?? selectedItem;
  const activeSkillName = activeItem?.skill.name ?? null;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pointsRef = useRef<SpherePoint[]>([]);
  const sizeRef = useRef<{ width: number; height: number }>({
    width: 520,
    height: 420,
  });
  const velocityRef = useRef<{ vx: number; vy: number }>({
    vx: BASE_VEL_X,
    vy: BASE_VEL_Y,
  });
  const hoveringNodeRef = useRef(false);
  const focusedNodeRef = useRef(false);
  const isDraggingRef = useRef(false);
  const suppressClickRef = useRef(false);
  const activeSkillNameRef = useRef<string | null>(null);
  const dragRef = useRef<DragState>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
  });

  activeSkillNameRef.current = activeSkillName;

  const applyPositions = useCallback(() => {
    const points = pointsRef.current;
    const { width, height } = sizeRef.current;
    if (width <= 0 || height <= 0 || points.length === 0) {
      return;
    }

    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.max(105, Math.min(width * 0.36, height * 0.39));
    const currentActive = activeSkillNameRef.current;

    for (let i = 0; i < points.length; i += 1) {
      const el = nodeRefs.current[i];
      const point = points[i];
      if (!el || !point) continue;

      const depth = (point.z + 1) * 0.5;
      const scale = 0.74 + depth * 0.36;
      const spread = 0.88 + depth * 0.14;
      const x = cx + point.x * radius * spread;
      const y = cy + point.y * radius * spread;

      const skillName = items[i]?.skill.name;
      const isActive = currentActive !== null && skillName === currentActive;
      const opacity = isActive ? 1 : 0.34 + depth * 0.66;
      const zIndex = isActive ? 120 : Math.round(depth * 100);

      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = String(zIndex);
    }
  }, [items]);

  // Initialize Fibonacci points when skill list changes
  useEffect(() => {
    pointsRef.current = createFibonacciPoints(items.length);
    applyPositions();
  }, [items.length, applyPositions]);

  // Track container dimensions via ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        sizeRef.current = { width: rect.width, height: rect.height };
        applyPositions();
      }
    };

    updateSize();

    if (typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(() => {
      updateSize();
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, [applyPositions]);

  // Repaint zIndex/opacity immediately when active skill changes while paused
  useEffect(() => {
    applyPositions();
  }, [activeSkillName, applyPositions]);

  // 60fps rAF loop — stops completely when !pageVisible
  useEffect(() => {
    if (!pageVisible) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const frameScale = dt * 60;

      const isPaused = hoveringNodeRef.current || focusedNodeRef.current;
      const points = pointsRef.current;

      if (!isDraggingRef.current) {
        if (isPaused) {
          const pauseDamp = Math.pow(0.72, frameScale);
          velocityRef.current.vx *= pauseDamp;
          velocityRef.current.vy *= pauseDamp;
        } else {
          const blend = 1 - Math.pow(0.95, frameScale);
          velocityRef.current.vx +=
            (BASE_VEL_X - velocityRef.current.vx) * blend;
          velocityRef.current.vy +=
            (BASE_VEL_Y - velocityRef.current.vy) * blend;
        }

        const stepX = velocityRef.current.vx * frameScale;
        const stepY = velocityRef.current.vy * frameScale;

        if (Math.abs(stepX) > 0.00001 || Math.abs(stepY) > 0.00001) {
          for (let i = 0; i < points.length; i += 1) {
            rotatePoint(points[i], stepX, stepY);
          }
          applyPositions();
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [pageVisible, applyPositions]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const totalDist = Math.hypot(
      e.clientX - drag.startX,
      e.clientY - drag.startY
    );

    if (!drag.moved && totalDist > 4) {
      drag.moved = true;
      isDraggingRef.current = true;
      suppressClickRef.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic pointer capture errors
      }
    }

    if (!drag.moved) return;

    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;

    const angleY = dx * 0.0052;
    const angleX = -dy * 0.0052;

    velocityRef.current.vx = angleX;
    velocityRef.current.vy = angleY;

    const points = pointsRef.current;
    for (let i = 0; i < points.length; i += 1) {
      rotatePoint(points[i], angleX, angleY);
    }
    applyPositions();
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    if (drag.moved) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore synthetic pointer capture errors
      }
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }

    drag.active = false;
    drag.pointerId = null;
    drag.moved = false;
    isDraggingRef.current = false;
  };

  const matchingProjects = useMemo(() => {
    if (!activeItem) return [];
    return getProjectsForSkill(activeItem.skill.name);
  }, [activeItem]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      {/* Left: Interactive 3D Fibonacci Tag Sphere */}
      <div className="lg:col-span-7 flex flex-col items-center">
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          aria-label="Interactive 3D skill sphere"
          className="w-full h-[400px] xl:h-[440px] relative select-none touch-none overflow-hidden cursor-grab active:cursor-grabbing"
        >
          {/* Subtle orbital guide ring */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[74%] aspect-square rounded-full border border-border/30"
          />

          {items.map((item, index) => {
            const isActive = activeSkillName === item.skill.name;
            const isPinned = selectedItem?.skill.name === item.skill.name;

            return (
              <button
                key={item.skill.name}
                ref={(el) => {
                  nodeRefs.current[index] = el;
                }}
                type="button"
                aria-pressed={isPinned}
                onMouseEnter={() => {
                  hoveringNodeRef.current = true;
                  setHoveredItem(item);
                }}
                onMouseLeave={() => {
                  hoveringNodeRef.current = false;
                  setHoveredItem((prev) =>
                    prev?.skill.name === item.skill.name ? null : prev
                  );
                }}
                onFocus={() => {
                  focusedNodeRef.current = true;
                  setHoveredItem(item);
                }}
                onBlur={() => {
                  focusedNodeRef.current = false;
                  setHoveredItem((prev) =>
                    prev?.skill.name === item.skill.name ? null : prev
                  );
                }}
                onClick={() => {
                  if (suppressClickRef.current) {
                    suppressClickRef.current = false;
                    return;
                  }
                  setSelectedItem((prev) =>
                    prev?.skill.name === item.skill.name ? null : item
                  );
                }}
                className={cn(
                  "absolute left-0 top-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-sans whitespace-nowrap transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring will-change-transform",
                  isActive
                    ? "border-primary bg-primary text-primary-foreground shadow-md"
                    : "border-border/60 bg-card/90 text-foreground hover:border-primary/60"
                )}
              >
                <SkillIcon name={item.skill.name} />
                <span>{item.skill.name}</span>
              </button>
            );
          })}
        </div>

        <p className="mt-2 text-center font-sans text-xs text-muted-foreground/80 tracking-wide">
          Drag to rotate · hover or focus a skill to inspect projects
        </p>
      </div>

      {/* Right: Editorial Project & Skill Inspector */}
      <div className="lg:col-span-5">
        <div className="border border-border/50 bg-card p-6 md:p-8 min-h-[360px] lg:h-[420px] xl:h-[460px] flex flex-col overflow-hidden">
          {activeItem ? (
            <>
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-border/40">
                <div>
                  <span className="block font-sans text-[11px] uppercase tracking-[0.16em] text-muted-foreground mb-1.5">
                    {activeItem.category}
                  </span>
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-border/60 bg-background text-primary">
                      <SkillIcon name={activeItem.skill.name} />
                    </span>
                    <h3 className="font-serif text-2xl font-normal tracking-tight text-foreground">
                      {activeItem.skill.name}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span className="font-serif italic text-sm text-primary">
                    {PROFICIENCY_LABELS[activeItem.skill.level]}
                  </span>
                  {selectedItem?.skill.name === activeItem.skill.name && (
                    <button
                      type="button"
                      onClick={() => setSelectedItem(null)}
                      className="font-sans text-[11px] uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Gold proficiency bar */}
              <div className="mt-4 mb-6">
                <div className="h-1 w-full bg-border/60 overflow-hidden rounded-full">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{
                      width: `${(activeItem.skill.level / 5) * 100}%`,
                    }}
                  />
                </div>
              </div>

              {/* Matching projects */}
              <div className="min-h-0 flex-1 flex flex-col">
                <div className="flex items-center justify-between mb-3 shrink-0">
                  <span className="font-sans text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    Linked Projects
                  </span>
                  <span className="font-serif text-xs text-muted-foreground">
                    {matchingProjects.length}{" "}
                    {matchingProjects.length === 1 ? "case study" : "case studies"}
                  </span>
                </div>

                {matchingProjects.length > 0 ? (
                  <div
                    data-lenis-prevent
                    className="min-h-0 flex-1 overflow-y-auto custom-scrollbar pr-1 space-y-3"
                  >
                    {matchingProjects.map((project) => (
                      <Link
                        key={project.slug}
                        href={`/projects/${project.slug}`}
                        className="group block border border-border/50 bg-background/60 hover:border-primary/50 hover:bg-background p-4 transition-colors duration-200"
                      >
                        <div className="flex items-start justify-between gap-3 mb-1.5">
                          <span className="inline-block font-sans text-[10px] uppercase tracking-[0.14em] text-primary border border-primary/30 bg-primary/5 px-2 py-0.5 rounded-full">
                            {PROJECT_CATEGORY_LABELS[project.category]}
                          </span>
                          <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                        </div>

                        <h4 className="font-serif text-base text-foreground group-hover:text-primary transition-colors mb-1">
                          {project.title}
                        </h4>

                        <p className="font-sans text-xs text-muted-foreground leading-relaxed line-clamp-2 mb-3">
                          {project.shortDescription}
                        </p>

                        <div className="flex flex-wrap gap-1.5">
                          {project.technologies.map((tech) => {
                            const isMatch = doesProjectTechMatchSkill(
                              tech,
                              activeItem.skill.name
                            );
                            return (
                              <span
                                key={tech}
                                className={cn(
                                  "font-sans text-[11px] px-2 py-0.5 border rounded-full transition-colors",
                                  isMatch
                                    ? "border-primary/50 text-primary bg-primary/5"
                                    : "border-border/60 text-muted-foreground"
                                )}
                              >
                                {tech}
                              </span>
                            );
                          })}
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="flex-1 flex items-center border border-dashed border-border/60 p-5 bg-background/40">
                    <p className="font-serif italic text-sm text-muted-foreground leading-relaxed">
                      Core stack skill — no featured case study linked yet.
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col justify-between">
              <div>
                <span className="block font-sans text-[11px] uppercase tracking-[0.16em] text-primary mb-2">
                  Stack Explorer
                </span>
                <h3 className="font-serif text-2xl font-normal tracking-tight text-foreground mb-3">
                  Inspect my stack
                </h3>
                <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-6">
                  Hover, focus, or click any technology on the sphere to view
                  proficiency and the real projects built with it.
                </p>

                <div>
                  <span className="block font-sans text-[11px] uppercase tracking-[0.14em] text-muted-foreground mb-3">
                    Quick-jump skills
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {quickJumpItems.map((item) => (
                      <button
                        key={item.skill.name}
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border/60 bg-background/70 hover:border-primary/60 hover:text-primary text-xs font-sans text-foreground transition-colors"
                      >
                        <SkillIcon name={item.skill.name} />
                        <span>{item.skill.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-border/40 flex items-center justify-between text-xs font-sans text-muted-foreground">
                <span>{items.length} skills across {groups.length} domains</span>
                <span className="font-serif italic text-primary">
                  Click a tag to pin
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
