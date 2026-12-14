"use client";

import { useEffect } from "react";
import { useOptionalFun } from "@/components/fun/fun-provider";

export function NotFoundSecret() {
  const fun = useOptionalFun();
  const hydrated = fun?.hydrated ?? false;
  const funMode = fun?.funMode ?? false;
  const unlock = fun?.unlock;

  useEffect(() => {
    if (hydrated && funMode && unlock) {
      unlock("lost-and-found");
    }
  }, [hydrated, funMode, unlock]);

  return null;
}
