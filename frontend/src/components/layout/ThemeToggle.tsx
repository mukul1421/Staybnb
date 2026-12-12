"use client";

import { MoonIcon, SunIcon } from "@/components/icons";
import { setTheme, useTheme } from "@/hooks/useTheme";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const isDark = useTheme() === "dark";
  const Icon = isDark ? SunIcon : MoonIcon;
  return (
    <button type="button" onClick={() => setTheme(isDark ? "light" : "dark")} className={className}>
      <Icon width={18} height={18} /> {isDark ? "Light mode" : "Dark mode"}
    </button>
  );
}
