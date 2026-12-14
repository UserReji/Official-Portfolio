"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { useOptionalFun } from "@/components/fun/fun-provider";
import { motion, AnimatePresence } from "framer-motion";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const fun = useOptionalFun();
  const toggleTimestampsRef = React.useRef<number[]>([]);

  React.useEffect(() => setMounted(true), []);

  const isDark = mounted && theme === "dark";

  const handleToggle = () => {
    setTheme(isDark ? "light" : "dark");

    if (!fun?.funMode) {
      return;
    }

    const now = Date.now();
    const recent = toggleTimestampsRef.current.filter(
      (timestamp) => timestamp >= now - 5000
    );
    recent.push(now);
    toggleTimestampsRef.current = recent;

    if (recent.length >= 7) {
      toggleTimestampsRef.current = [];
      fun.unlock("theme-disco");
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleToggle}
      aria-label="Toggle theme"
      className="relative overflow-hidden"
    >
      <AnimatePresence mode="wait" initial={false}>
        {mounted && (
          <motion.span
            key={theme}
            initial={{ rotate: -90, opacity: 0, scale: 0.5 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: 90, opacity: 0, scale: 0.5 }}
            transition={{ duration: 0.3 }}
            className="flex items-center justify-center"
          >
            {isDark ? (
              <Sun className="h-5 w-5 text-yellow-400" />
            ) : (
              <Moon className="h-5 w-5 text-slate-700" />
            )}
          </motion.span>
        )}
        {!mounted && (
          <Moon className="h-5 w-5 text-slate-700" />
        )}
      </AnimatePresence>
    </Button>
  );
}
