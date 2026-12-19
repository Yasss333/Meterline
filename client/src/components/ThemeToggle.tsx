import { Moon, Sun } from "lucide-react";

export interface ThemeToggleProps {
  dark: boolean;
  onToggleTheme: () => void;
}

export function ThemeToggle({ dark, onToggleTheme }: ThemeToggleProps) {
  const Icon = dark ? Sun : Moon;
  return (
    <button
      type="button"
      className="cal-theme-toggle"
      aria-label="Dark mode"
      aria-pressed={dark}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={onToggleTheme}
    >
      <Icon size={18} aria-hidden="true" />
    </button>
  );
}
