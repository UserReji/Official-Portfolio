"use client";

import * as React from "react";
import type Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useFun } from "@/components/fun/fun-provider";

const ANCHOR_SCROLL_OFFSET = -84;

export const LenisContext = React.createContext<Lenis | null>(null);

export function useLenis(): Lenis | null {
  return React.useContext(LenisContext);
}

export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { funMode, reducedMotion, pageVisible, hydrated } = useFun();
  const pathname = usePathname();
  const [lenis, setLenis] = React.useState<Lenis | null>(null);
  const lenisRef = React.useRef<Lenis | null>(null);
  const scrollTriggerRef = React.useRef<{ refresh: () => void } | null>(null);
  const pageVisibleRef = React.useRef<boolean>(pageVisible);
  const previousPathnameRef = React.useRef<string | null>(null);

  const isActive = hydrated && funMode && !reducedMotion;

  React.useEffect(() => {
    pageVisibleRef.current = pageVisible;
    const instance = lenisRef.current;
    if (!instance) {
      return;
    }

    if (pageVisible) {
      instance.start();
    } else {
      instance.stop();
    }
  }, [pageVisible]);

  React.useEffect(() => {
    if (!isActive) {
      lenisRef.current = null;
      scrollTriggerRef.current = null;
      setLenis(null);
      return;
    }

    let cancelled = false;
    let cleanupFn: (() => void) | null = null;

    void (async () => {
      try {
        const [{ default: LenisCtor }, { default: gsap }, { ScrollTrigger }] =
          await Promise.all([
            import("lenis"),
            import("gsap"),
            import("gsap/ScrollTrigger"),
          ]);

        if (cancelled) {
          return;
        }

        gsap.registerPlugin(ScrollTrigger);
        scrollTriggerRef.current = ScrollTrigger;

        const instance = new LenisCtor({
          duration: 0.85,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          touchMultiplier: 1.2,
          autoRaf: false,
        });

        document.documentElement.classList.add("lenis");

        const onScroll = () => {
          ScrollTrigger.update();
        };
        const unsubscribeScroll = instance.on("scroll", onScroll);

        const raf = (time: number) => {
          if (!pageVisibleRef.current) {
            return;
          }
          instance.raf(time * 1000);
        };
        gsap.ticker.add(raf);
        gsap.ticker.lagSmoothing(0);

        if (!pageVisibleRef.current) {
          instance.stop();
        }

        const handleAnchorClick = (event: MouseEvent) => {
          if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          ) {
            return;
          }

          if (!(event.target instanceof Element)) {
            return;
          }

          const anchor = event.target.closest<HTMLAnchorElement>("a[href]");
          if (!anchor) {
            return;
          }

          if (
            anchor.hasAttribute("download") ||
            (anchor.target && anchor.target !== "_self")
          ) {
            return;
          }

          const rawHref = anchor.getAttribute("href");
          if (!rawHref || rawHref === "#") {
            return;
          }

          let url: URL;
          try {
            url = new URL(anchor.href, window.location.href);
          } catch {
            return;
          }

          if (
            url.origin !== window.location.origin ||
            url.pathname !== window.location.pathname ||
            url.search !== window.location.search ||
            url.hash.length <= 1
          ) {
            return;
          }

          let targetId = url.hash.slice(1);
          try {
            targetId = decodeURIComponent(targetId);
          } catch {
            // Keep raw hash fragment if URI decoding fails.
          }

          const targetEl = document.getElementById(targetId);
          if (!targetEl) {
            return;
          }

          event.preventDefault();
          instance.scrollTo(targetEl, { offset: ANCHOR_SCROLL_OFFSET });

          if (window.location.hash !== url.hash) {
            window.history.pushState(null, "", url.hash);
          }

          if (targetEl instanceof HTMLElement) {
            const hadTabIndex = targetEl.hasAttribute("tabindex");
            if (!hadTabIndex) {
              targetEl.setAttribute("tabindex", "-1");
              targetEl.addEventListener(
                "blur",
                () => {
                  targetEl.removeAttribute("tabindex");
                },
                { once: true }
              );
            }
            targetEl.focus({ preventScroll: true });
          }
        };

        document.addEventListener("click", handleAnchorClick);

        lenisRef.current = instance;
        setLenis(instance);

        cleanupFn = () => {
          document.removeEventListener("click", handleAnchorClick);
          gsap.ticker.remove(raf);
          gsap.ticker.lagSmoothing(500, 33);
          unsubscribeScroll();
          instance.destroy();
          document.documentElement.classList.remove("lenis");
          lenisRef.current = null;
          scrollTriggerRef.current = null;
          setLenis(null);
        };
      } catch {
        // Gracefully fall back to native scrolling if chunk loading fails.
      }
    })();

    return () => {
      cancelled = true;
      cleanupFn?.();
    };
  }, [isActive]);

  React.useEffect(() => {
    if (previousPathnameRef.current === null) {
      previousPathnameRef.current = pathname;
      return;
    }

    if (previousPathnameRef.current === pathname) {
      return;
    }

    previousPathnameRef.current = pathname;

    if (!window.location.hash && lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true, force: true });
    }

    if (!isActive || !scrollTriggerRef.current) {
      return;
    }

    const st = scrollTriggerRef.current;
    const rafId = window.requestAnimationFrame(() => {
      st.refresh();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [pathname, isActive]);

  return (
    <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>
  );
}
