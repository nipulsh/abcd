import { Moon, Sun } from "lucide-react";

import { useTheme } from "@/lib/theme-context";
import { cn } from "@/lib/utils";

export function ThemeSegment({ className }: { className?: string }) {
  const { mode, setMode } = useTheme();

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-md border border-zinc-300 bg-white p-0.5 shadow-sm dark:border-zinc-500 dark:bg-zinc-800",
        className,
      )}
      role="group"
      aria-label="Color theme"
    >
      <button
        type="button"
        title="Light mode"
        aria-pressed={mode === "light"}
        onClick={() => setMode("light")}
        className={cn(
          "rounded px-2 py-1.5 text-zinc-700 transition-colors dark:text-zinc-200",
          mode === "light"
            ? "bg-violet-600 text-white shadow-sm dark:bg-violet-500 dark:text-white"
            : "hover:bg-zinc-100 dark:hover:bg-zinc-700",
        )}
      >
        <Sun className="h-4 w-4" />
      </button>
      <button
        type="button"
        title="Dark mode"
        aria-pressed={mode === "dark"}
        onClick={() => setMode("dark")}
        className={cn(
          "rounded px-2 py-1.5 text-zinc-700 transition-colors dark:text-zinc-200",
          mode === "dark"
            ? "bg-violet-600 text-white shadow-sm dark:bg-violet-500 dark:text-white"
            : "hover:bg-zinc-100 dark:hover:bg-zinc-700",
        )}
      >
        <Moon className="h-4 w-4" />
      </button>
    </div>
  );
}
