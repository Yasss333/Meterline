import ThemeToggle from "./ThemeToggle";
import { ArrowLeft, SlidersHorizontal } from "lucide-react";
import { Link, Outlet } from "react-router-dom";

export default function AppShell() {
  return (
    <div className="calibarate cal-app">
      <a className="cal-skip" href="#calculator-main">Skip to content</a>
      <header className="cal-nav cal-container">
        <Link className="cal-logo" to="/" aria-label="Calibarate home">
          <SlidersHorizontal aria-hidden="true" /> calibarate
        </Link>
        <div className="cal-nav-actions"><Link className="cal-text-link" to="/"><ArrowLeft size={15} /> Back to home</Link><ThemeToggle /></div>
      </header>
      <main id="calculator-main"><Outlet /></main>
      <footer className="cal-footer cal-container">
        <Link className="cal-logo" to="/">calibarate</Link>
        <p>Clarity for every token.</p>
        <span>A Meterline project · Savings are estimates.</span>
      </footer>
    </div>
  );
}
