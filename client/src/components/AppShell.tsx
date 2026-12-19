import { ArrowLeft, SlidersHorizontal } from "lucide-react";
import { Link, Outlet } from "react-router-dom";
import { ThemeToggle, type ThemeToggleProps } from "./ThemeToggle";

export default function AppShell(theme: ThemeToggleProps) {
  return (
    <div className="calibarate cal-app">
      <a className="cal-skip" href="#calculator-main">Skip to content</a>
      <header className="cal-nav cal-container">
        <Link className="cal-logo" to="/" aria-label="Calibarate, a product by Meterline — home">
          <SlidersHorizontal aria-hidden="true" /><span className="cal-brand-lockup">Calibarate<small>by Meterline</small></span>
        </Link>
        <div className="cal-nav-actions">
          <Link className="cal-text-link" to="/" aria-label="Back to home"><ArrowLeft size={15} aria-hidden="true" /> <span>Back to home</span></Link>
          <ThemeToggle {...theme} />
        </div>
      </header>
      <main id="calculator-main"><Outlet /></main>
      <footer className="cal-footer cal-container">
        <Link className="cal-logo" to="/">Calibarate</Link>
        <p>Clarity for every token.</p>
        <span>A product by Meterline · Savings are estimates.</span>
      </footer>
    </div>
  );
}

