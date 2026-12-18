import { useState } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "calibarate-theme";

export default function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === "dark");

  function toggle() {
    const next = !dark;
    const theme = next ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    setDark(next);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // The toggle still works when storage is blocked.
    }
  }

  return (
    <button
      type="button"
      className="cal-theme-toggle"
      aria-label="Dark mode"
      aria-pressed={dark}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggle}
    >
      {dark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
    </button>
  );
}
