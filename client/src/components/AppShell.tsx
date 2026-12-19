import { ArrowLeft, SlidersHorizontal } from "lucide-react";
import { Link, Outlet } from "react-router-dom";

export default function AppShell() {
  return (
    <div className="calibarate cal-app">
      <a className="cal-skip" href="#calculator-main">Skip to content</a>
      <header className="cal-nav cal-container">
        <Link className="cal-logo" to="/" aria-label="Calibarate, a product by Meterline — home">
          <SlidersHorizontal aria-hidden="true" /><span className="cal-brand-lockup">calibarate<small>by Meterline</small></span>
        </Link>
        <Link className="cal-text-link" to="/"><ArrowLeft size={15} /> Back to home</Link>
      </header>
      <main id="calculator-main"><Outlet /></main>
      <footer className="cal-footer cal-container">
        <Link className="cal-logo" to="/">calibarate</Link>
        <p>Clarity for every token.</p>
        <span>A product by Meterline · Savings are estimates.</span>
      </footer>
    </div>
  );
}

