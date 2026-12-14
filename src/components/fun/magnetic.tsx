"use client";

import * as React from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { useOptionalFun } from "@/components/fun/fun-provider";
import { cn } from "@/lib/utils";

interface MagneticProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
  maxOffset?: number;
}

export function Magnetic({
  children,
  className,
  strength = 0.28,
  maxOffset = 10,
}: MagneticProps) {
  const fun = useOptionalFun();
  const motionAllowed = fun?.motionAllowed ?? false;
  const isCoarsePointer = fun?.isCoarsePointer ?? false;
  const pageVisible = fun?.pageVisible ?? true;
  const active = motionAllowed && !isCoarsePointer && pageVisible;

  const ref = React.useRef<HTMLDivElement | null>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 220, damping: 18, mass: 0.4 });
  const y = useSpring(my, { stiffness: 220, damping: 18, mass: 0.4 });

  React.useEffect(() => {
    if (!active) {
      mx.set(0);
      my.set(0);
    }
  }, [active, mx, my]);

  if (!active) {
    return <div className={cn("inline-flex", className)}>{children}</div>;
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    mx.set(Math.max(-maxOffset, Math.min(maxOffset, dx)));
    my.set(Math.max(-maxOffset, Math.min(maxOffset, dy)));
  };

  const handlePointerLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn("inline-flex", className)}
    >
      {children}
    </motion.div>
  );
}
