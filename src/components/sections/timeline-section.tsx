"use client";

import {
  AnimatePresence,
  motion,
  useInView,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { Award, Briefcase, GraduationCap, Star, Trophy, TrendingUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useOptionalFun } from "@/components/fun/fun-provider";
import { safeGetItem, safeSetItem } from "@/lib/storage";
import { formatDate } from "@/lib/utils";
import type { TimelineEntry } from "@/types";

let hasFiredGraduationConfetti = false;

const GRADUATION_CONFETTI_COLORS = [
  "#9E7E5A",
  "#D4B896",
  "#F7F4EF",
  "#1F1A16",
  "#C4A47A",
];

const iconMap = {
  education: GraduationCap,
  experience: Briefcase,
  achievement: Trophy,
  certification: Award,
};

/** True for entries that should be rendered as a grand, centered milestone card. */
function isGraduationMilestone(entry: TimelineEntry): boolean {
  return entry.id.startsWith("milestone-graduation");
}

function gradeColor(raw: string): string {
  const n = parseFloat(raw);
  if (isNaN(n)) return "text-muted-foreground";
  if (n <= 1.5) return "text-emerald-500";
  if (n <= 2.0) return "text-primary";
  if (n <= 2.5) return "text-amber-500";
  return "text-orange-500";
}

function parseGrades(highlights: string[] = []) {
  return highlights.map((h) => {
    const match = h.match(/^(.+?)\s*—\s*Final Grade:\s*([\d.]+)$/);
    if (!match) return { subject: h, grade: null };
    return { subject: match[1].trim(), grade: match[2] };
  });
}

export function TimelineSection({ entries }: { entries: TimelineEntry[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const timelineRef = useRef<HTMLDivElement>(null);

  const fun = useOptionalFun();
  const funMode = fun?.funMode ?? false;
  const motionAllowed = fun?.motionAllowed ?? false;
  const reducedMotion = fun?.reducedMotion ?? false;
  const pageVisible = fun?.pageVisible ?? true;
  const hydrated = fun?.hydrated ?? false;

  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ["start 75%", "end 70%"],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 24,
    restDelta: 0.001,
  });
  const markerTop = useTransform(smoothProgress, [0, 1], ["0%", "100%"]);

  const useDepthMotion = motionAllowed && funMode && !reducedMotion;
  const regularEntries = entries.filter((entry) => !isGraduationMilestone(entry));
  const graduationEntries = entries.filter((entry) =>
    isGraduationMilestone(entry)
  );

  return (
    <div className="relative max-w-3xl mx-auto">
      {/* Regular timeline track — line & glowing marker terminate at the graduation Star */}
      <div
        ref={timelineRef}
        className={
          graduationEntries.length > 0 ? "relative space-y-4 pb-12" : "relative space-y-4"
        }
      >
        {/* Vertical line — scroll-drawn SVG + traveling gold marker when motion is allowed */}
        {motionAllowed ? (
          <>
            <svg
              aria-hidden="true"
              viewBox="0 0 2 100"
              preserveAspectRatio="none"
              className="absolute left-[18px] md:left-1/2 -translate-x-1/2 top-0 bottom-0 w-[2px] h-full z-[1] pointer-events-none"
            >
              <line
                x1="1"
                y1="0"
                x2="1"
                y2="100"
                stroke="hsl(var(--border))"
                strokeOpacity={0.4}
                strokeWidth={1.5}
              />
              <motion.path
                d="M 1 0 L 1 100"
                fill="none"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                style={{ pathLength: smoothProgress }}
              />
            </svg>
            <motion.div
              aria-hidden="true"
              style={{ top: markerTop }}
              className="absolute left-[18px] md:left-1/2 -translate-x-1/2 -translate-y-1/2 z-[2] pointer-events-none"
            >
              <div className="h-2.5 w-2.5 rounded-full bg-primary shadow-[0_0_16px_4px_hsl(var(--primary)/0.45)]" />
            </motion.div>
          </>
        ) : (
          <div className="absolute left-[18px] md:left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-border to-transparent md:-translate-x-px z-[1]" />
        )}

        {regularEntries.map((entry, i) => {
          const Icon = iconMap[entry.type];
          const isLeft = i % 2 === 0;
          const isOpen = openId === entry.id;
          const hasGrades = entry.highlights?.some((h) => h.includes("Final Grade"));
          const grades = parseGrades(entry.highlights);

          return (
            <motion.div
              key={entry.id}
              initial={
                useDepthMotion ? { opacity: 0, y: 28, scale: 0.97 } : { opacity: 0 }
              }
              whileInView={
                useDepthMotion ? { opacity: 1, y: 0, scale: 1 } : { opacity: 1 }
              }
              viewport={{ once: true, margin: "-40px" }}
              transition={
                useDepthMotion
                  ? { duration: 0.5, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }
                  : { duration: 0.2 }
              }
              className={`relative grid grid-cols-1 md:grid-cols-2 gap-4 ${
                isLeft ? "" : "md:[direction:rtl]"
              }`}
            >
              {/* Icon dot */}
              <div className="absolute left-[18px] md:left-1/2 top-3 -translate-x-1/2 z-10">
                <div className={`flex h-7 w-7 items-center justify-center border bg-background shadow-sm ring-2 ring-background transition-colors duration-300 ${
                  isOpen ? "border-primary text-primary" : "border-primary/40 text-primary/60"
                }`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
              </div>

              {/* Card */}
              <div className={`pl-10 md:pl-0 ${
                isLeft ? "md:pr-8 md:[direction:ltr]" : "md:pl-8 md:[direction:ltr]"
              }`}>
                <button
                  type="button"
                  aria-expanded={hasGrades ? isOpen : undefined}
                  onClick={() => hasGrades && setOpenId(isOpen ? null : entry.id)}
                  className={`w-full text-left border bg-card transition-all duration-300 ${
                    hasGrades ? "cursor-pointer" : "cursor-default"
                  } ${
                    isOpen
                      ? "border-primary/50"
                      : hasGrades
                      ? "border-border/50 hover:border-primary/30"
                      : "border-border/30"
                  }`}
                >
                  {/* Always-visible header */}
                  <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-3">
                    <div className="flex-1 min-w-0">
                      <span className="font-sans text-[clamp(0.75rem,0.6rem+0.65vw,0.9rem)] tracking-[0.14em] uppercase text-muted-foreground block mb-1">
                        {formatDate(entry.startDate, { month: "short", year: "numeric" })}
                        {" — "}
                        {entry.endDate
                          ? formatDate(entry.endDate, { month: "short", year: "numeric" })
                          : entry.current
                          ? "Present"
                          : "Completed"}
                      </span>
                      <h3 className="font-serif text-base font-light text-foreground leading-snug">
                        {entry.title}
                      </h3>
                      {entry.gpa && (
                        <p className="font-sans text-[clamp(0.75rem,0.6rem+0.65vw,0.9rem)] text-muted-foreground mt-0.5 flex items-center gap-1">
                          <TrendingUp className="h-2.5 w-2.5" />
                          {entry.gpa}
                        </p>
                      )}
                    </div>

                    {hasGrades && (
                      <motion.span
                        animate={{ rotate: isOpen ? 45 : 0 }}
                        transition={{ duration: motionAllowed ? 0.25 : 0.01 }}
                        className="text-primary/60 text-lg leading-none shrink-0 ml-2 select-none"
                      >
                        +
                      </motion.span>
                    )}
                  </div>

                  {/* Expandable grades */}
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="grades"
                        initial={motionAllowed ? { height: 0, opacity: 0 } : { opacity: 0 }}
                        animate={motionAllowed ? { height: "auto", opacity: 1 } : { opacity: 1 }}
                        exit={motionAllowed ? { height: 0, opacity: 0 } : { opacity: 0 }}
                        transition={{
                          duration: motionAllowed ? 0.35 : 0.15,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-border/40 mx-4" />
                        <div className="px-4 pb-4 pt-3 space-y-0">
                          {grades.map(({ subject, grade }, j) => (
                            <motion.div
                              key={j}
                              initial={motionAllowed ? { opacity: 0, x: -6 } : { opacity: 0 }}
                              animate={motionAllowed ? { opacity: 1, x: 0 } : { opacity: 1 }}
                              transition={{
                                delay: motionAllowed ? j * 0.05 : 0,
                                duration: motionAllowed ? 0.3 : 0.15,
                              }}
                              className="flex items-center justify-between py-2.5 border-b border-border/20 last:border-0"
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-primary/60 text-xs">▹</span>
                                <span className="font-sans text-sm text-foreground/80">{subject}</span>
                              </div>
                              {grade && (
                                <span className={`font-serif text-lg font-light leading-none ${gradeColor(grade)}`}>
                                  {grade}
                                </span>
                              )}
                            </motion.div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </button>
              </div>

              {/* Spacer */}
              <div className="hidden md:block" />
            </motion.div>
          );
        })}
      </div>

      {/* Grand, centered graduation milestone(s) anchored right at the line endpoint */}
      {graduationEntries.map((entry, idx) => (
        <GraduationCard
          key={entry.id}
          entry={entry}
          index={regularEntries.length + idx}
          motionAllowed={motionAllowed}
          pageVisible={pageVisible}
          hydrated={hydrated}
        />
      ))}
    </div>
  );
}

/**
 * Compact pure-CSS-3D mortarboard graduation cap that performs a smooth
 * toss-and-spin animation when `tossCount` increments.
 */
function GradCap3D({ tossCount }: { tossCount: number }) {
  return (
    <div
      aria-hidden="true"
      className="relative w-12 h-10 flex items-center justify-center"
      style={{ perspective: "500px" }}
    >
      <motion.div
        key={tossCount}
        initial={tossCount > 0 ? { y: 0, rotateY: 0, rotateX: 0, scale: 1 } : false}
        animate={
          tossCount > 0
            ? {
                y: [0, -34, 4, 0],
                rotateY: [0, 360],
                rotateX: [0, 22, -8, 0],
                scale: [1, 1.12, 1],
              }
            : { y: 0, rotateY: 0, rotateX: 0, scale: 1 }
        }
        transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-10 h-8"
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Crown base */}
        <div
          className="absolute left-1/2 bottom-0.5 -translate-x-1/2 w-5 h-3 rounded-b-md bg-gradient-to-b from-[#2E251F] to-[#1A1511] border border-[#9E7E5A]/30 shadow-sm"
          style={{ transform: "translateZ(-4px)" }}
        />

        {/* Dark espresso diamond cap top */}
        <div
          className="absolute left-1/2 top-0.5 -translate-x-1/2 w-7 h-7 rounded-[2px] bg-gradient-to-br from-[#342A23] via-[#241D18] to-[#17120F] border border-[#C4A47A]/45 shadow-[0_6px_14px_rgba(20,15,11,0.35)]"
          style={{ transform: "rotateX(56deg) rotateZ(45deg)" }}
        />

        {/* Gold top button */}
        <div
          className="absolute left-1/2 top-[11px] -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-gradient-to-br from-[#E6CFAF] to-[#9E7E5A] shadow-sm"
          style={{ transform: "translateZ(6px)" }}
        />

        {/* Dangling gold tassel */}
        <div
          className="absolute left-1/2 top-[11px] w-4 h-[1.5px] origin-left bg-[#D4B896]"
          style={{ transform: "translateZ(5px) rotateZ(12deg)" }}
        />
        <div
          className="absolute right-[2px] top-[14px] flex flex-col items-center"
          style={{ transform: "translateZ(6px)" }}
        >
          <span className="w-[1.5px] h-2.5 bg-[#D4B896]" />
          <span className="w-1.5 h-2 rounded-b-sm bg-gradient-to-b from-[#E2C7A2] to-[#9E7E5A] shadow-sm" />
        </div>
      </motion.div>
    </div>
  );
}

/**
 * GraduationCard — grand, centered milestone layout used for the graduation
 * entry. Breaks the alternating left/right pattern to feel like a culmination,
 * with a larger star icon, accent ring, serif headline, optional 3D cap toss,
 * and a once-per-visit confetti burst.
 */
function GraduationCard({
  entry,
  index,
  motionAllowed,
  pageVisible,
  hydrated,
}: {
  entry: TimelineEntry;
  index: number;
  motionAllowed: boolean;
  pageVisible: boolean;
  hydrated: boolean;
}) {
  const gradRef = useRef<HTMLDivElement>(null);
  const starAnchorRef = useRef<HTMLDivElement>(null);
  const inView = useInView(gradRef, { once: true, amount: 0.4 });
  const [tossCount, setTossCount] = useState(0);
  const hasAutoTossedRef = useRef(false);

  useEffect(() => {
    if (!hydrated || !inView || !motionAllowed || !pageVisible) {
      return;
    }

    if (!hasAutoTossedRef.current) {
      hasAutoTossedRef.current = true;
      setTossCount((c) => c + 1);
    }

    if (hasFiredGraduationConfetti) {
      return;
    }

    if (safeGetItem("rj:grad-confetti", "session")) {
      hasFiredGraduationConfetti = true;
      return;
    }

    hasFiredGraduationConfetti = true;
    safeSetItem("rj:grad-confetti", "1", "session");

    let cancelled = false;
    const fireConfetti = async () => {
      try {
        const { default: confetti } = await import("canvas-confetti");
        if (cancelled) {
          return;
        }
        const rect = starAnchorRef.current?.getBoundingClientRect();
        const origin =
          rect && window.innerWidth > 0 && window.innerHeight > 0
            ? {
                x: Math.min(
                  0.95,
                  Math.max(0.05, (rect.left + rect.width / 2) / window.innerWidth)
                ),
                y: Math.min(
                  0.95,
                  Math.max(0.05, (rect.top + rect.height / 2) / window.innerHeight)
                ),
              }
            : { x: 0.5, y: 0.6 };

        confetti({
          particleCount: 55,
          spread: 68,
          origin,
          colors: GRADUATION_CONFETTI_COLORS,
          disableForReducedMotion: true,
        });
      } catch {
        // Ignore confetti failures when dynamic import or canvas fails.
      }
    };

    void fireConfetti();

    return () => {
      cancelled = true;
    };
  }, [hydrated, inView, motionAllowed, pageVisible]);

  return (
    <motion.div
      ref={gradRef}
      initial={motionAllowed ? { opacity: 0, y: 24, scale: 0.97 } : { opacity: 0 }}
      whileInView={motionAllowed ? { opacity: 1, y: 0, scale: 1 } : { opacity: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={
        motionAllowed
          ? { duration: 0.7, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }
          : { duration: 0.2 }
      }
      className="relative flex flex-col items-center text-center pt-10 pb-4"
    >
      {/* Star icon — sits at top-0 centered right on the timeline line endpoint */}
      <div
        ref={starAnchorRef}
        className="absolute left-[18px] md:left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 z-20"
      >
        <div className="relative flex h-10 w-10 items-center justify-center border-2 border-primary bg-background shadow-md ring-4 ring-background">
          <Star className="h-4 w-4 text-primary" fill="currentColor" />
          {/* Subtle outer glow that echoes the cursor spotlight treatment */}
          <span
            aria-hidden
            className="absolute inset-0 -z-10 blur-md"
            style={{
              background:
                "radial-gradient(circle, hsl(28 32% 32% / 0.35), transparent 70%)",
            }}
          />
        </div>
      </div>

      {/* Interactive 3D graduation cap toss (Fun Mode + motion allowed only) */}
      {motionAllowed && (
        <div className="pl-14 md:pl-0 mt-5 mb-1">
          <button
            type="button"
            aria-label="Toss graduation cap"
            onClick={() => setTossCount((c) => c + 1)}
            className="group inline-flex flex-col items-center justify-center rounded-md px-2 py-1 cursor-pointer transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
          >
            <GradCap3D tossCount={tossCount} />
          </button>
        </div>
      )}

      {/* Date eyebrow — pl-14 (56px) clears the 40px icon + 16px breathing room on mobile */}
      <span
        className={`font-sans text-[clamp(0.75rem,0.6rem+0.65vw,0.9rem)] tracking-[0.2em] uppercase text-primary mb-3 pl-14 md:pl-0 ${
          motionAllowed ? "mt-2" : "mt-5"
        }`}
      >
        {formatDate(entry.startDate, { day: "numeric", month: "long", year: "numeric" })}
      </span>

      {/* Headline */}
      <h3 className="font-serif text-3xl md:text-4xl font-light text-foreground leading-tight max-w-xl pl-14 md:pl-0">
        {entry.title}
      </h3>

      {/* Organization */}
      {entry.organization && (
        <p className="font-sans text-sm tracking-wide text-muted-foreground mt-2 pl-14 md:pl-0">
          {entry.organization}
          {entry.location ? ` · ${entry.location}` : ""}
        </p>
      )}

      {/* Description — slightly larger than regular cards */}
      {entry.description && (
        <p className="font-serif text-base md:text-lg font-light italic text-foreground/80 mt-5 max-w-lg leading-relaxed pl-14 md:pl-0">
          {entry.description}
        </p>
      )}

      {/* Decorative accent line under the card */}
      <div className="mt-8 flex items-center gap-3 text-primary/40 pl-14 md:pl-0">
        <span className="h-px w-10 bg-primary/30" />
        <span className="text-xs tracking-[0.3em] uppercase">End of Chapter</span>
        <span className="h-px w-10 bg-primary/30" />
      </div>
    </motion.div>
  );
}
