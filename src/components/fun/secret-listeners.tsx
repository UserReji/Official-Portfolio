"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useFun } from "@/components/fun/fun-provider";

const KONAMI_SEQUENCE = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
] as const;

const SPEEDRUNNER_WINDOW_MS = 10_000;
const HERO_ZEN_SECONDS = 60;

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export function SecretListeners() {
  const pathname = usePathname();
  const {
    hydrated,
    funMode,
    pageVisible,
    unlock,
    recordProjectVisit,
    terminalOpen,
    achievementsOpen,
    activeGame,
  } = useFun();

  const konamiBufferRef = useRef<string[]>([]);
  const landingAtRef = useRef<number>(0);

  // Night Owl: visited between midnight and 4:00 a.m. local time
  useEffect(() => {
    if (!hydrated || !funMode) {
      return;
    }
    const hour = new Date().getHours();
    if (hour >= 0 && hour < 4) {
      unlock("night-owl");
    }
  }, [hydrated, funMode, unlock]);

  // Konami code listener
  useEffect(() => {
    if (
      !hydrated ||
      !funMode ||
      terminalOpen ||
      achievementsOpen ||
      activeGame !== null
    ) {
      konamiBufferRef.current = [];
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (isEditableTarget(event.target)) {
        return;
      }

      const key =
        event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (key === "Shift" || key === "CapsLock") {
        return;
      }

      const buffer = konamiBufferRef.current;
      buffer.push(key);
      if (buffer.length > KONAMI_SEQUENCE.length) {
        buffer.shift();
      }

      if (
        buffer.length === KONAMI_SEQUENCE.length &&
        KONAMI_SEQUENCE.every((expected, index) => buffer[index] === expected)
      ) {
        konamiBufferRef.current = [];
        unlock("konami");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    hydrated,
    funMode,
    terminalOpen,
    achievementsOpen,
    activeGame,
    unlock,
  ]);

  // Speedrunner: reach the bottom of "/" within 10s of landing
  useEffect(() => {
    if (!hydrated || !funMode || pathname !== "/") {
      return;
    }

    landingAtRef.current = Date.now();
    let triggered = false;

    const handleScroll = () => {
      if (triggered) {
        return;
      }
      const docHeight = document.documentElement.scrollHeight;
      const winHeight = window.innerHeight;
      if (
        docHeight > winHeight + 100 &&
        window.scrollY + winHeight >= docHeight - 64 &&
        Date.now() - landingAtRef.current <= SPEEDRUNNER_WINDOW_MS
      ) {
        triggered = true;
        unlock("speedrunner");
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [hydrated, funMode, pathname, unlock]);

  // Hero Zen: 60 continuous visible idle seconds on the "/" hero section
  useEffect(() => {
    if (
      !hydrated ||
      !funMode ||
      pathname !== "/" ||
      !pageVisible ||
      terminalOpen ||
      achievementsOpen ||
      activeGame !== null
    ) {
      return;
    }

    let idleSeconds = 0;
    let unlocked = false;

    const resetIdle = () => {
      idleSeconds = 0;
    };

    const intervalId = window.setInterval(() => {
      if (unlocked) {
        return;
      }
      if (window.scrollY >= window.innerHeight * 0.65) {
        idleSeconds = 0;
        return;
      }
      idleSeconds += 1;
      if (idleSeconds >= HERO_ZEN_SECONDS) {
        unlocked = true;
        unlock("hero-zen");
      }
    }, 1000);

    window.addEventListener("pointermove", resetIdle, { passive: true });
    window.addEventListener("keydown", resetIdle, { passive: true });
    window.addEventListener("scroll", resetIdle, { passive: true });
    window.addEventListener("touchstart", resetIdle, { passive: true });
    window.addEventListener("click", resetIdle, { passive: true });

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("pointermove", resetIdle);
      window.removeEventListener("keydown", resetIdle);
      window.removeEventListener("scroll", resetIdle);
      window.removeEventListener("touchstart", resetIdle);
      window.removeEventListener("click", resetIdle);
    };
  }, [
    hydrated,
    funMode,
    pathname,
    pageVisible,
    terminalOpen,
    achievementsOpen,
    activeGame,
    unlock,
  ]);

  // Project Curator: record project detail page visits
  useEffect(() => {
    if (!hydrated || !funMode || !pathname.startsWith("/projects/")) {
      return;
    }

    const slug = pathname.slice("/projects/".length).split("/")[0]?.trim() ?? "";
    if (slug.length > 0) {
      recordProjectVisit(slug);
    }
  }, [hydrated, funMode, pathname, recordProjectVisit]);

  return null;
}
