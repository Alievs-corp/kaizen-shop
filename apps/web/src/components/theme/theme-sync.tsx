"use client";

import { useLayoutEffect } from "react";

import { useTheme } from "./theme-store";

export function ThemeSync() {
  const theme = useTheme();

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return null;
}
