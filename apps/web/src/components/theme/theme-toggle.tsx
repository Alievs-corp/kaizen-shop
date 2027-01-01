"use client";

import { Moon, Sun1 } from "iconsax-reactjs";

import { toggleTheme, useTheme } from "./theme-store";

export function ThemeToggle({ label, className }: { label: string; className?: string }) {
  const theme = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={theme === "dark"}
      title={label}
      className={className}
    >
      <Moon size={20} className="dark:hidden" aria-hidden="true" />
      <Sun1 size={20} className="not-dark:hidden" aria-hidden="true" />
    </button>
  );
}
