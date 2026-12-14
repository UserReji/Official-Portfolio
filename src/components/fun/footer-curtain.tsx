"use client";

import * as React from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useOptionalFun } from "@/components/fun/fun-provider";

interface FooterCurtainProps {
  name: string;
  children: React.ReactNode;
}

function ActiveFooterCurtain({ name, children }: FooterCurtainProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end end"],
  });

  const curtainY = useTransform(scrollYProgress, [0, 1], [-48, 0]);
  const curtainOpacity = useTransform(scrollYProgress, [0, 1], [0.4, 1]);
  const watermarkY = useTransform(scrollYProgress, [0, 1], [36, 0]);

  return (
    <div ref={ref} className="relative overflow-hidden">
      <motion.div style={{ y: curtainY, opacity: curtainOpacity }}>
        {children}
      </motion.div>

      <div
        aria-hidden="true"
        className="overflow-hidden pt-2 -mb-2 sm:-mb-3 select-none pointer-events-none"
      >
        <motion.p
          style={{ y: watermarkY }}
          className="font-serif font-light tracking-tight text-foreground/[0.045] select-none pointer-events-none leading-[0.82] text-center whitespace-nowrap text-[clamp(3.25rem,11vw,9.5rem)]"
        >
          {name}
        </motion.p>
      </div>
    </div>
  );
}

export function FooterCurtain({ name, children }: FooterCurtainProps) {
  const fun = useOptionalFun();
  const hydrated = fun?.hydrated ?? false;
  const funMode = fun?.funMode ?? false;
  const reducedMotion = fun?.reducedMotion ?? false;
  const [isMdUp, setIsMdUp] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const mql = window.matchMedia("(min-width: 768px)");
    const update = () => setIsMdUp(mql.matches);
    update();

    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", update);
      return () => mql.removeEventListener("change", update);
    }

    mql.addListener(update);
    return () => mql.removeListener(update);
  }, []);

  if (!hydrated || !funMode || reducedMotion || !isMdUp) {
    return <>{children}</>;
  }

  return <ActiveFooterCurtain name={name}>{children}</ActiveFooterCurtain>;
}
