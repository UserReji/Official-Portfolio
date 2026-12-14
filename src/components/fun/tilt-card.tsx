"use client";

import * as React from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { useOptionalFun } from "@/components/fun/fun-provider";
import { cn } from "@/lib/utils";

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
}

export function TiltCard({
  children,
  className,
  maxTilt = 4.5,
  glare = true,
}: TiltCardProps) {
  const fun = useOptionalFun();
  const motionAllowed = fun?.motionAllowed ?? false;
  const isCoarsePointer = fun?.isCoarsePointer ?? false;
  const pageVisible = fun?.pageVisible ?? true;
  const active = motionAllowed && !isCoarsePointer && pageVisible;

  const ref = React.useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = React.useState(false);

  const rxTarget = useMotionValue(0);
  const ryTarget = useMotionValue(0);
  const gxTarget = useMotionValue(50);
  const gyTarget = useMotionValue(50);

  const rotateX = useSpring(rxTarget, { stiffness: 200, damping: 22, mass: 0.5 });
  const rotateY = useSpring(ryTarget, { stiffness: 200, damping: 22, mass: 0.5 });
  const gx = useSpring(gxTarget, { stiffness: 180, damping: 24 });
  const gy = useSpring(gyTarget, { stiffness: 180, damping: 24 });

  const glareBg = useMotionTemplate`radial-gradient(circle 260px at ${gx}% ${gy}%, hsl(var(--primary) / 0.13), transparent 65%)`;

  React.useEffect(() => {
    if (!active) {
      rxTarget.set(0);
      ryTarget.set(0);
      setHovered(false);
    }
  }, [active, rxTarget, ryTarget]);

  if (!active) {
    return <div className={className}>{children}</div>;
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const clampedX = Math.max(0, Math.min(1, px));
    const clampedY = Math.max(0, Math.min(1, py));

    rxTarget.set((0.5 - clampedY) * 2 * maxTilt);
    ryTarget.set((clampedX - 0.5) * 2 * maxTilt);
    gxTarget.set(clampedX * 100);
    gyTarget.set(clampedY * 100);
    if (!hovered) setHovered(true);
  };

  const handlePointerLeave = () => {
    rxTarget.set(0);
    ryTarget.set(0);
    setHovered(false);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transformPerspective: 900,
        rotateX,
        rotateY,
      }}
      className={cn("relative", className)}
    >
      {children}
      {glare && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
          style={{
            background: glareBg,
            opacity: hovered ? 1 : 0,
          }}
        />
      )}
    </motion.div>
  );
}
