import { Moon, Sun } from "lucide-react";
import { useTheme } from "./provider";
import { Button } from "./ui/kit";

/** Light/dark switch for screens without the sidebar (login). */
export function ThemeToggleCompact() {
  const { pref, setPref } = useTheme();
  const systemDark = typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = pref === "dark" || (pref === "system" && systemDark);
  const next = isDark ? "light" : "dark";
  return (
    <Button variant="ghost" size="icon" aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`} onClick={() => setPref(next)}>
      {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  );
}
