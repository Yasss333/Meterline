import { ArrowDown, ArrowRight, Check, SlidersHorizontal, Sparkles, Layers, Route, Share2, Clock3 } from "lucide-react";
import { Link } from "react-router-dom";
import { ThemeToggle, type ThemeToggleProps } from "../components/ThemeToggle";

const features = [
  { icon: SlidersHorizontal, title: "A better model for the job.", text: "Compare three alternatives for each workload, with task-specific quality tiers and clear trade-offs." },
  { icon: Layers, title: "Stop paying for repetition.", text: "See where repeated system prompts and shared context could benefit from prompt caching." },
  { icon: Clock3, title: "Let the slow jobs save.", text: "Identify traffic that can wait and estimate the difference batch pricing could make." },
  { icon: Route, title: "Small tasks. Smaller models.", text: "Explore routing simpler requests to economical models, with the assumed split made explicit." },
  { icon: Sparkles, title: "Describe it. Then fine-tune it.", text: "Start in plain English or enter your numbers manually. Review your workload before the math begins." },
  { icon: Share2, title: "Give the numbers a voice.", text: "Turn your analysis into a shareable report. Save it with your email after you see the results." },
];

export default function Landing(theme: ThemeToggleProps) {
  return (
    <div className="calibarate">
      <a className="cal-skip" href="#main">Skip to content</a>
      <div className="cal-announcement"><span>MEET CALIBARATE</span> A little clarity for your LLM bill. <Link to="/calculator">Find your savings <ArrowRight size={15} /></Link></div>
      <header className="cal-nav cal-container">
        <Link className="cal-logo" to="/" aria-label="Calibarate, a product by Meterline — home"><SlidersHorizontal aria-hidden="true" /><span className="cal-brand-lockup">Calibarate<small>by Meterline</small></span></Link>
        <nav aria-label="Main navigation"><a href="#features">The toolkit</a><a href="#how-it-works">How it works</a><a href="#questions">FAQs</a></nav>
        <div className="cal-nav-actions">
          <ThemeToggle {...theme} />
          <Link className="cal-button cal-nav-cta" to="/calculator">Try it free <ArrowRight size={16} /></Link>
        </div>
      </header>
      <main id="main">
        <section className="cal-hero cal-container">
          <div className="cal-hero-copy">
            <p className="cal-eyebrow"><span /> LESS GUESSWORK. BETTER MARGINS.</p>
            <h1>Big ideas.<br />Smaller <em>AI bills.</em></h1>
            <p className="cal-intro">Your best model isn’t always your biggest model. Find the right fit for your workload—and see where your budget could go further.</p>
            <div className="cal-actions"><Link className="cal-button" to="/calculator">Find my savings <ArrowRight size={19} /></Link><a className="cal-text-link" href="#how-it-works">Show me how <ArrowDown size={16} /></a></div>
            <p className="cal-reassurance"><Check size={14} /> Free to use <span>·</span> No login <span>·</span> Your results first</p>
          </div>
          <div className="cal-preview-wrap">
            <div className="cal-preview-sticker">Make every<br /><em>token count.</em></div>
            <div className="cal-preview" aria-label="Illustrative cost report, not a guaranteed result">
              <div className="cal-preview-top"><span><span className="cal-status-dot" /> YOUR COST CHECKUP</span><SlidersHorizontal size={18} /></div>
              <p className="cal-preview-label">Same ambition. More headroom.</p>
              <div className="cal-savings">$1,240<span>/mo</span></div>
              <p className="cal-preview-caption">potential savings in this example</p>
              <div className="cal-chart"><div><span>Current spend</span><b>$2,000</b></div><div className="cal-bar cal-bar-current" /><div><span>Optimized estimate</span><b>$760</b></div><div className="cal-bar cal-bar-optimized" /></div>
              <div className="cal-preview-bottom"><span><Check size={15} /> Models + caching + batch</span><strong>−62%</strong></div>
            </div>
            <p className="cal-example-note">Illustrative report. Your savings depend on your workload.</p>
          </div>
        </section>
        <section className="cal-providers cal-container" aria-label="Supported model providers"><p>ONE WORKLOAD. A WIDER WORLD OF OPTIONS.</p><div><span>OpenAI</span><span>Anthropic</span><span>Google Gemini</span><span>Mistral</span><span>DeepSeek</span><span>Groq</span></div></section>
        <section id="features" className="cal-features cal-container">
          <div className="cal-section-heading"><p className="cal-eyebrow">YOUR BUDGET HAS OPTIONS</p><h2>Find the waste.<br /><em>Keep the possibility.</em></h2><p>Model swaps are just the beginning. See the pricing opportunities hiding in how you use AI.</p></div>
          <div className="cal-feature-grid">{features.map(({ icon: Icon, title, text }, i) => <article className="cal-feature" key={title}><div className="cal-feature-top"><Icon size={25} strokeWidth={1.6} /><span>0{i + 1}</span></div><h3>{title}</h3><p>{text}</p></article>)}</div>
        </section>
        <section id="how-it-works" className="cal-process"><div className="cal-container"><div className="cal-process-heading"><p className="cal-eyebrow">FROM “WHAT IF” TO “HERE’S HOW”</p><h2>Three steps to<br />a clearer bill.</h2></div><ol>{[['Bring your workload', 'Tell us your models, volume, and tasks. Use plain English or go straight to the numbers.'], ['Set your quality bar', 'Review the inputs and tell us where quality is essential, and where good enough is enough.'], ['Meet your options', 'Compare monthly and annual estimates, understand each change, and share the report.']].map(([title, text], i) => <li key={title}><span>0{i + 1}</span><div><h3>{title}</h3><p>{text}</p></div></li>)}</ol></div></section>
        <section id="questions" className="cal-faq cal-container"><div><p className="cal-eyebrow">GOOD QUESTIONS.</p><h2>A little more<br /><em>clarity.</em></h2></div><div className="cal-faq-list">{[
          ['Is Calibarate free?', 'Yes. Run a cost analysis without a login or payment. Email is optional and requested only after your results.'],
          ['How accurate is this?', 'These are estimates based on catalog prices, your inputs, and explicit assumptions. Real caching, batch eligibility, and model quality depend on your implementation. Validate a model on your own tasks before switching.'],
          ['Is my data stored?', 'The calculator keeps form state in your browser. Saving a report sends your workload and contact details to the backend. Public reports show workload details and savings, but omit email and company name. Share only workloads you are comfortable making public.'],
          ['Do I need to connect my API account?', 'No. Enter your usage estimates. You do not need to provide provider credentials or paste private prompts to calculate costs.'],
          ['What if I’m already using the cheapest option?', 'Then the report should say so. Savings are estimates, not a promise; an efficient setup may have very little left to save.'],
        ].map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></section>
        <section className="cal-final cal-container"><p className="cal-eyebrow">BUILD MORE. SECOND-GUESS LESS.</p><h2>Your next big idea<br />deserves <em>the budget.</em></h2><Link className="cal-button" to="/calculator">Check my LLM costs <ArrowRight size={19} /></Link><p>Free. No login. Just a clearer picture.</p></section>
      </main>
      <footer className="cal-footer cal-container"><Link className="cal-logo" to="/"><SlidersHorizontal size={20} /> Calibarate</Link><p>Clarity for every token.</p><a className="cal-text-link" href={`${import.meta.env.VITE_API_URL ?? ""}/embed`}>Embed calculator</a><a className="cal-text-link" href={`${import.meta.env.VITE_API_URL ?? ""}/launch`}>Launch announcement</a><span>A product by Meterline · Cost estimates, not guarantees.</span></footer>
    </div>
  );
}

