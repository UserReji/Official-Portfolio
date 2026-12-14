"use client";

import Link from "next/link";
import Image from "next/image";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight, Download, Github, Linkedin } from "lucide-react";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import { useOptionalFun } from "@/components/fun/fun-provider";
import { useLenis } from "@/components/fun/smooth-scroll-provider";
import { Magnetic } from "@/components/fun/magnetic";
import { projects } from "@/data/projects";
import { certifications } from "@/data/certifications";

interface DeviceOrientationPermissionConstructor {
  requestPermission?: () => Promise<"granted" | "denied">;
}

function getDeviceOrientationConstructor(): DeviceOrientationPermissionConstructor | null {
  if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
    return null;
  }
  return window.DeviceOrientationEvent as unknown as DeviceOrientationPermissionConstructor;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

// Floating badge component with spring-driven mouse repulsion
function FloatingBadge({
  number,
  label,
  parentRef,
  active,
  reducedMotion,
}: {
  number: string;
  label: string;
  // Accept a nullable ref (the caller typically uses useRef<HTMLDivElement | null>())
  parentRef: React.RefObject<HTMLDivElement | null>;
  active: boolean;
  reducedMotion: boolean;
}) {
  const badgeRef = useRef<HTMLDivElement>(null);
  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const x = useSpring(targetX, { stiffness: 120, damping: 18 });
  const y = useSpring(targetY, { stiffness: 120, damping: 18 });

  useEffect(() => {
    if (!active) {
      targetX.set(0);
      targetY.set(0);
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (!parentRef.current || !badgeRef.current) return;

      const parentRect = parentRef.current.getBoundingClientRect();
      const badgeRect = badgeRef.current.getBoundingClientRect();
      const parentCenterX = parentRect.left + parentRect.width / 2;
      const parentCenterY = parentRect.top + parentRect.height / 2;

      const mouseDist = Math.hypot(
        e.clientX - parentCenterX,
        e.clientY - parentCenterY
      );
      const repelRadius = 150;

      if (mouseDist < repelRadius) {
        const angle = Math.atan2(
          badgeRect.top + badgeRect.height / 2 - e.clientY,
          badgeRect.left + badgeRect.width / 2 - e.clientX
        );
        const distance = repelRadius - mouseDist;
        const strength = Math.max(20, distance * 0.3);

        targetX.set(Math.cos(angle) * strength);
        targetY.set(Math.sin(angle) * strength);
      } else {
        targetX.set(0);
        targetY.set(0);
      }
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [active, parentRef, targetX, targetY]);

  return (
    <motion.div
      ref={badgeRef}
      initial={reducedMotion ? { opacity: 0 } : { scale: 0.5, opacity: 0 }}
      animate={reducedMotion ? { opacity: 1 } : { scale: 1, opacity: 1 }}
      transition={{ delay: reducedMotion ? 0 : 0.5, duration: reducedMotion ? 0.35 : 0.6 }}
      style={{ x, y }}
      className="absolute glass border border-border/60 px-4 py-2.5 shadow-lg rounded-lg whitespace-nowrap pointer-events-none"
    >
      <p className="font-serif text-xl font-light text-foreground leading-none">
        {number}
      </p>
      <p className="font-sans text-[clamp(0.6875rem,0.55rem+0.55vw,0.8rem)] tracking-[0.15em] uppercase text-muted-foreground mt-0.5">
        {label}
      </p>
    </motion.div>
  );
}

const fadeUp = (delay = 0, reducedMotion = false) => ({
  initial: reducedMotion ? { opacity: 0 } : { opacity: 0, y: 28 },
  animate: reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 },
  transition: {
    duration: reducedMotion ? 0.35 : 0.8,
    delay: reducedMotion ? 0 : delay,
    ease: [0.22, 1, 0.36, 1] as const,
  },
});

const marqueeItems = [
  "React & Next.js", "UI/UX Design", "IoT Systems", "RESTful APIs",
  "AI Integration", "Full Stack Dev", "Laravel & PHP", "TypeScript",
];

function VelocityMarquee({
  funMode,
  motionAllowed,
  reducedMotion,
  pageVisible,
}: {
  funMode: boolean;
  motionAllowed: boolean;
  reducedMotion: boolean;
  pageVisible: boolean;
}) {
  const lenis = useLenis();
  const lenisRef = useRef(lenis);
  const trackRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);
  const hoveredRef = useRef(false);

  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);

  useEffect(() => {
    if (!motionAllowed || !pageVisible) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastScrollY = typeof window !== "undefined" ? window.scrollY : 0;
    let fallbackVelocity = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const track = trackRef.current;
      if (track) {
        const activeLenis = lenisRef.current;
        let velocity = 0;

        if (activeLenis) {
          velocity = activeLenis.velocity;
        } else if (typeof window !== "undefined") {
          const currentScrollY = window.scrollY;
          const scrollDelta = currentScrollY - lastScrollY;
          lastScrollY = currentScrollY;
          const instantVel = scrollDelta / Math.max(dt * 60, 0.25);
          fallbackVelocity = fallbackVelocity * 0.8 + instantVel * 0.2;
          velocity = fallbackVelocity;
        }

        if (!hoveredRef.current) {
          const boost = Math.min(240, Math.abs(velocity) * 14);
          const direction = velocity < -0.15 ? 1 : -1;
          const speed = (42 + boost) * direction;
          const halfWidth = track.scrollWidth / 2;

          offsetRef.current += speed * dt;
          if (halfWidth > 0) {
            if (offsetRef.current <= -halfWidth) {
              offsetRef.current += halfWidth;
            } else if (offsetRef.current > 0) {
              offsetRef.current -= halfWidth;
            }
          }

          track.style.transform = `translate3d(${offsetRef.current}px, 0, 0)`;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [motionAllowed, pageVisible]);

  if (reducedMotion) {
    return (
      <div className="border-y border-border/50 py-3 px-6">
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-2">
          {marqueeItems.map((item) => (
            <span key={item} className="font-serif italic text-muted-foreground text-base">
              {item}
              <span className="text-primary ml-10 not-italic">&middot;</span>
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (!funMode) {
    return (
      <div className="border-y border-border/50 overflow-hidden py-3">
        <div className="flex animate-marquee whitespace-nowrap gap-10">
          {[...marqueeItems, ...marqueeItems].map((item, i) => (
            <span key={i} className="font-serif italic text-muted-foreground text-base">
              {item}
              <span className="text-primary ml-10 not-italic">&middot;</span>
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className="border-y border-border/50 overflow-hidden py-3"
      onMouseEnter={() => {
        hoveredRef.current = true;
      }}
      onMouseLeave={() => {
        hoveredRef.current = false;
      }}
    >
      <div
        ref={trackRef}
        className="flex whitespace-nowrap w-max will-change-transform"
      >
        {[...marqueeItems, ...marqueeItems].map((item, i) => (
          <span key={i} className="font-serif italic text-muted-foreground text-base pr-10">
            {item}
            <span className="text-primary ml-10 not-italic">&middot;</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function HeroSection() {
  const fun = useOptionalFun();
  const funMode = fun?.funMode ?? false;
  const motionAllowed = fun?.motionAllowed ?? false;
  const reducedMotion = fun?.reducedMotion ?? false;
  const isCoarsePointer = fun?.isCoarsePointer ?? false;
  const pageVisible = fun?.pageVisible ?? true;
  const hydrated = fun?.hydrated ?? false;

  const heroRef = useRef<HTMLElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const orientationBaselineRef = useRef<{ beta: number; gamma: number } | null>(null);
  const [orientationGranted, setOrientationGranted] = useState(false);
  const portraitBoopCountRef = useRef(0);
  const portraitBoopTimeoutRef = useRef<number | null>(null);
  const [portraitBoopFlash, setPortraitBoopFlash] = useState(false);

  // Scroll-linked desktop portrait parallax, scale, and blur
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const portraitY = useTransform(scrollYProgress, [0, 1], [0, 52]);
  const portraitScale = useTransform(scrollYProgress, [0, 1], [1, 1.07]);
  const portraitBlur = useTransform(scrollYProgress, [0, 1], [0, 4.5]);
  const portraitFilter = useMotionTemplate`sepia(6%) contrast(1.05) blur(${portraitBlur}px)`;

  // Mobile portrait device-orientation tilt springs
  const tiltActive = motionAllowed && isCoarsePointer && pageVisible;
  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const mobileRotateX = useSpring(rawTiltX, { stiffness: 160, damping: 20 });
  const mobileRotateY = useSpring(rawTiltY, { stiffness: 160, damping: 20 });

  // GSAP SplitText headline word-reveal
  useEffect(() => {
    if (!hydrated || !motionAllowed || !headingRef.current) return;

    let cancelled = false;
    let split: { revert: () => void } | null = null;
    let tween: { kill: () => void } | null = null;

    void (async () => {
      try {
        const [{ default: gsap }, { SplitText }] = await Promise.all([
          import("gsap"),
          import("gsap/SplitText"),
        ]);
        if (cancelled || !headingRef.current) return;

        gsap.registerPlugin(SplitText);
        await document.fonts?.ready;
        if (cancelled || !headingRef.current) return;

        const created = SplitText.create(headingRef.current, {
          type: "words",
          mask: "words",
        });
        split = created;

        tween = gsap.from(created.words, {
          yPercent: 110,
          opacity: 0,
          duration: 0.75,
          stagger: 0.045,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });
      } catch {
        // Keep static fallback heading if GSAP SplitText fails to load.
      }
    })();

    return () => {
      cancelled = true;
      tween?.kill();
      split?.revert();
    };
  }, [hydrated, motionAllowed]);

  // Mobile portrait orientation tilt listener
  useEffect(() => {
    if (!tiltActive) {
      orientationBaselineRef.current = null;
      rawTiltX.set(0);
      rawTiltY.set(0);
      return;
    }

    const orientationCtor = getDeviceOrientationConstructor();
    if (!orientationCtor) return;

    const needsPermission = typeof orientationCtor.requestPermission === "function";
    if (needsPermission && !orientationGranted) {
      return;
    }

    const handleDeviceOrientation = (event: DeviceOrientationEvent) => {
      const { beta, gamma } = event;
      if (typeof beta !== "number" || typeof gamma !== "number") {
        return;
      }

      if (!orientationBaselineRef.current) {
        orientationBaselineRef.current = { beta, gamma };
      }

      const deltaBeta = beta - orientationBaselineRef.current.beta;
      const deltaGamma = gamma - orientationBaselineRef.current.gamma;
      rawTiltX.set(clamp(-deltaBeta * 0.25, -7, 7));
      rawTiltY.set(clamp(deltaGamma * 0.25, -7, 7));
    };

    window.addEventListener("deviceorientation", handleDeviceOrientation, {
      passive: true,
    });

    return () => {
      window.removeEventListener("deviceorientation", handleDeviceOrientation);
      orientationBaselineRef.current = null;
      rawTiltX.set(0);
      rawTiltY.set(0);
    };
  }, [tiltActive, orientationGranted, rawTiltX, rawTiltY]);

  useEffect(() => {
    return () => {
      if (portraitBoopTimeoutRef.current !== null) {
        window.clearTimeout(portraitBoopTimeoutRef.current);
      }
    };
  }, []);

  const handlePortraitBoop = () => {
    if (!funMode || !fun) {
      return;
    }

    portraitBoopCountRef.current += 1;

    if (!reducedMotion) {
      if (portraitBoopTimeoutRef.current !== null) {
        window.clearTimeout(portraitBoopTimeoutRef.current);
      }
      setPortraitBoopFlash(true);
      portraitBoopTimeoutRef.current = window.setTimeout(() => {
        setPortraitBoopFlash(false);
        portraitBoopTimeoutRef.current = null;
      }, 450);
    }

    if (portraitBoopCountRef.current >= 5) {
      fun.unlock("portrait-boop");
    }
  };

  const handleMobilePortraitTap = async () => {
    handlePortraitBoop();
    if (!tiltActive || orientationGranted) return;
    const orientationCtor = getDeviceOrientationConstructor();
    if (typeof orientationCtor?.requestPermission !== "function") return;

    try {
      const result = await orientationCtor.requestPermission();
      if (result === "granted") {
        setOrientationGranted(true);
      }
    } catch {
      // Ignore permission rejection or unsupported prompt errors.
    }
  };

  const badgeActive = motionAllowed && !isCoarsePointer && pageVisible;

  return (
    <>
      {/* ── Hero ────────────────────────────────────── */}
      <section
        id="home"
        ref={heroRef}
        className="relative min-h-screen grid grid-cols-1 lg:grid-cols-2 overflow-visible"
      >
        {/* Left column */}
        <div className="relative z-10 flex flex-col justify-center px-6 sm:px-10 lg:px-16 pt-28 pb-16 lg:pt-28 lg:pb-24">

          {/* Mobile / tablet portrait — the big portrait on the right is lg-only, so show a compact one here */}
          <motion.div
            {...fadeUp(0.1, reducedMotion)}
            className="lg:hidden flex items-center gap-5 mb-8"
          >
            <motion.div
              onClick={handleMobilePortraitTap}
              style={
                tiltActive
                  ? {
                      transformPerspective: 600,
                      rotateX: mobileRotateX,
                      rotateY: mobileRotateY,
                    }
                  : undefined
              }
              className="relative w-28 sm:w-36 shrink-0"
            >
              <div
                className={cn(
                  "absolute -inset-1.5 border transition-all duration-300 pointer-events-none",
                  funMode && portraitBoopFlash && !reducedMotion
                    ? "border-primary ring-2 ring-primary/45 shadow-[0_0_24px_hsl(var(--primary)/0.35)]"
                    : "border-primary/20"
                )}
              />
              <div className="relative overflow-hidden" style={{ aspectRatio: "3/4" }}>
                <Image
                  src="/images/profile.jpg"
                  alt={`${siteConfig.name} portrait`}
                  fill
                  className="object-cover object-top"
                  style={{ filter: "sepia(6%) contrast(1.05)" }}
                  priority
                  sizes="(max-width: 640px) 112px, 144px"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/30 via-transparent to-transparent" />
              </div>
            </motion.div>
            <div>
              <p className="font-serif text-lg font-light text-foreground/80 leading-tight">
                {siteConfig.name}
              </p>
              <p className="font-sans text-[0.7rem] tracking-[0.2em] uppercase text-muted-foreground mt-1">
                {siteConfig.location}
              </p>
            </div>
          </motion.div>

          {/* Eyebrow */}
          <motion.p
            {...fadeUp(0.2, reducedMotion)}
            className="font-sans text-xs tracking-[0.22em] uppercase text-primary mb-8 label-line"
          >
            Available for internships &amp; freelance
          </motion.p>

          <h1
            ref={headingRef}
            className="font-serif font-light text-foreground leading-tight mb-2"
            style={{ fontSize: "clamp(2.25rem, 1.8rem + 1.85vw, 2.7rem)" }}
          >
            Hi, I&apos;m <em className="text-primary not-italic">Robert John.</em> Let&apos;s build something great.
          </h1>

          {/* Role */}
          <motion.p
            {...fadeUp(0.42, reducedMotion)}
            className="font-sans text-xs tracking-[0.18em] uppercase text-muted-foreground mb-8"
          >
            IT Graduate &amp; Software Developer &nbsp;·&nbsp; Davao City, PH
          </motion.p>

          {/* Bio — conversational, matching about page tone */}
          <motion.div
            {...fadeUp(0.54, reducedMotion)}
            className="space-y-4 mb-10 max-w-lg"
          >
            <p className="font-sans text-sm leading-relaxed text-muted-foreground">
              I&apos;m a freshly IT Graduate from{" "}
              <span className="text-foreground">Holy Cross of Davao College</span> with a
              genuine love for building things on the web — from clean, thoughtful interfaces
              to the backend logic that holds everything together.
            </p>
            <p className="font-sans text-sm leading-relaxed text-muted-foreground">
              I also find myself pulled toward AI and IoT whenever curiosity gets the better
              of me. Right now I&apos;m looking for a place where I can contribute something
              real, grow alongside people who care about what they build, and keep getting
              better at this craft.
            </p>
          </motion.div>

          {/* CTAs */}
          <motion.div {...fadeUp(0.66, reducedMotion)} className="flex flex-wrap items-center gap-4 mb-8">
            <Magnetic>
              <Link
                href="/projects"
                className="inline-flex items-center gap-2 font-sans text-xs tracking-[0.14em] uppercase bg-foreground text-background px-6 py-3 hover:bg-primary transition-colors duration-300"
              >
                View Work <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Magnetic>
            <Magnetic>
              <a
                href={siteConfig.resumeUrl}
                download
                className="inline-flex items-center gap-2 font-sans text-xs tracking-[0.14em] uppercase border border-border text-muted-foreground px-6 py-3 hover:border-primary hover:text-primary transition-colors duration-300"
              >
                <Download className="h-3.5 w-3.5" /> Download CV
              </a>
            </Magnetic>
            <Link
              href="/about"
              className="font-sans text-xs tracking-[0.14em] uppercase text-muted-foreground hover:text-primary transition-colors duration-300 underline-offset-4 hover:underline"
            >
              More about me
            </Link>
          </motion.div>

          {/* Social links */}
          <motion.div {...fadeUp(0.76, reducedMotion)} className="flex items-center gap-3">
            {siteConfig.social.filter((s) => ["github", "linkedin"].includes(s.icon)).map((s) => {
              const Icon = s.icon === "github" ? Github : Linkedin;
              return (
                <Link
                  key={s.name}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.name}
                  className="inline-flex h-9 w-9 items-center justify-center border border-border/60 text-muted-foreground hover:border-primary hover:text-primary transition-all duration-300"
                >
                  <Icon className="h-4 w-4" />
                </Link>
              );
            })}
          </motion.div>
        </div>

        {/* Right column — portrait */}
        <motion.div
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 20 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
          transition={{
            duration: reducedMotion ? 0.35 : 1,
            delay: reducedMotion ? 0 : 0.4,
            ease: [0.22, 1, 0.36, 1] as const,
          }}
          className="relative hidden lg:flex items-center justify-center overflow-visible lg:pt-24 lg:pb-20"
        >
          <div
            ref={profileRef}
            className="relative flex flex-col items-center gap-6"
          >
            {/* Portrait — contained card */}
            <motion.div
              onClick={handlePortraitBoop}
              style={motionAllowed ? { y: portraitY, scale: portraitScale } : undefined}
              className="relative w-64 xl:w-72"
            >
              {/* Decorative border offset */}
              <div
                className={cn(
                  "absolute -inset-2 border transition-all duration-300 pointer-events-none",
                  funMode && portraitBoopFlash && !reducedMotion
                    ? "border-primary ring-2 ring-primary/45 shadow-[0_0_28px_hsl(var(--primary)/0.35)]"
                    : "border-primary/20"
                )}
              />
              <motion.div
                className="relative overflow-hidden"
                style={
                  motionAllowed
                    ? { aspectRatio: "3/4", filter: portraitFilter }
                    : { aspectRatio: "3/4", filter: "sepia(6%) contrast(1.05)" }
                }
              >
                <Image
                  src="/images/profile.jpg"
                  alt={`${siteConfig.name} portrait`}
                  fill
                  className="object-cover object-top"
                  priority
                  sizes="320px"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/30 via-transparent to-transparent" />
              </motion.div>
            </motion.div>

            {/* Name label below photo */}
            <div className="text-center">
              <p className="font-serif text-sm font-light text-foreground/70 tracking-wide">
                {siteConfig.name}
              </p>
              <p className="font-sans text-[clamp(0.6875rem,0.55rem+0.55vw,0.8rem)] tracking-[0.2em] uppercase text-muted-foreground mt-0.5">
                {siteConfig.location}
              </p>
            </div>

            {/* GPA Badge - Top Left */}
            <div className="absolute" style={{ top: "60px", left: "-100px" }}>
              <FloatingBadge
                number="3.94"
                label="GPA Average"
                parentRef={profileRef}
                active={badgeActive}
                reducedMotion={reducedMotion}
              />
            </div>

            {/* Certifications Badge - Top Right */}
            <div className="absolute" style={{ top: "60px", right: "-30px" }}>
              <FloatingBadge
                number={String(certifications.length)}
                label="Certifications"
                parentRef={profileRef}
                active={badgeActive}
                reducedMotion={reducedMotion}
              />
            </div>

            {/* Projects Badge - Bottom Left */}
            <div className="absolute" style={{ bottom: "120px", left: "-120px" }}>
              <FloatingBadge
                number={String(projects.length)}
                label="Projects Built"
                parentRef={profileRef}
                active={badgeActive}
                reducedMotion={reducedMotion}
              />
            </div>
          </div>
        </motion.div>

        {/* Scroll hint */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: reducedMotion ? 0 : 1.4 }}
          className="absolute bottom-8 left-6 sm:left-10 lg:left-16 flex items-center gap-3 text-muted-foreground"
        >
          <div className="w-10 h-px bg-border" />
          <span className="font-sans text-[clamp(0.75rem,0.6rem+0.65vw,0.9rem)] tracking-[0.2em] uppercase">Scroll to explore</span>
        </motion.div>
      </section>

      {/* ── Marquee ─────────────────────────────────── */}
      <VelocityMarquee
        funMode={funMode}
        motionAllowed={motionAllowed}
        reducedMotion={reducedMotion}
        pageVisible={pageVisible}
      />
    </>
  );
}
