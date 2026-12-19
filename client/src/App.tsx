import { lazy, Suspense, useLayoutEffect, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import AppShell from "./components/AppShell";

const Landing = lazy(() => import("./pages/Landing"));
const Wizard = lazy(() => import("./pages/Wizard"));
const SharedReport = lazy(() => import("./pages/SharedReport"));

type Theme = "light" | "dark";
const themeKey = "calibrate-theme";
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");

export default function App() {
  const [preference, setPreference] = useState<Theme | null>(() => {
    try {
      const saved = localStorage.getItem(themeKey);
      return saved === "dark" || saved === "light" ? saved : null;
    } catch {
      return null;
    }
  });
  const [systemDark, setSystemDark] = useState(systemTheme.matches);
  const dark = preference ? preference === "dark" : systemDark;

  useLayoutEffect(() => {
    const sync = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    systemTheme.addEventListener("change", sync);
    return () => systemTheme.removeEventListener("change", sync);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  function onToggleTheme() {
    const next = dark ? "light" : "dark";
    setPreference(next);
    try {
      localStorage.setItem(themeKey, next);
    } catch {
      // The toggle still works for this visit when storage is unavailable.
    }
  }

  return (
    <BrowserRouter>
      <Suspense fallback={<p role="status" className="mx-auto max-w-4xl p-8">Loading Calibarate…</p>}>
        <Routes>
          <Route path="/" element={<Landing dark={dark} onToggleTheme={onToggleTheme} />} />
          <Route element={<AppShell dark={dark} onToggleTheme={onToggleTheme} />}>
            <Route path="/calculator" element={<Wizard />} />
            <Route path="/r/:id" element={<SharedReport />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
