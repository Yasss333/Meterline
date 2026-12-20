# Build log

Hours below are approximate, based on my own record. Day 1 work is recorded retrospectively on Day 2; these dates describe when I worked, not when commits were created.

## Day 1 — 2026-12-15
**Hours worked:** 2
**Shipped today:** Created the public GitHub repository and connected it to the local project folder. Most of the session went into understanding the assignment and planning the product rather than writing application code. I started researching existing products and how they approach LLM cost optimization, and worked through what this assignment actually expects me to build.
**Learned:** The product needs to do more than compare token prices. It needs to turn a team's workload into understandable recommendations, explain the savings, and give users enough evidence to trust them. The customer conversations, business documents, and development process also count toward the assessment.
**Stuck on:** Narrowing the scope into something I can build in the available time. I also needed to clarify the customer conversation requirement: I need to speak with people who already pay for LLM APIs, rather than find people to pay for my tool. My market research is still preliminary; I have not yet written up a verified competitor comparison.
**Tomorrow:** Settle the initial stack and structure, start the input and results layout, and connect the frontend to a deterministic calculation API.

## Day 2 — 2026-12-16
**Hours worked:** 4
**Shipped today:** Started working around 7:30 PM and spent roughly four hours on the product. Settled on a TypeScript workspace with a React/Vite frontend, an Express backend, and shared validation and calculation code. With AI coding assistance from Devin and Codex, put together the initial landing/input page, workload forms, results layout, and backend routes. Added the assignment rulebook in AGENTS.md. The current implementation includes model data, the savings engine, intake integration code, and report storage/email/sharing scaffolding. Codex corrected a configuration import, removed an unavailable unused SDK import, and handled missing report IDs in the share routes so the preview could build. Named the product Calibarate and built a dedicated landing page using the supplied cream, deep teal, coral, and blue reference palette. Added a bold hero, a clearly labeled illustrative savings report, six feature highlights, provider names, a three-step explanation, FAQs, and calls to action that open the existing calculator at /calculator. Updated the page title and kept the landing page at /.
**Learned:** Getting code generated is only the starting point. I still need to check the assumptions behind the numbers and test the actual flow. A temporary copy of today's source built successfully, its 16 shared engine/schema tests passed, and the API returned a sample cost calculation. The landing-page frontend build also passed, and browser inspection confirmed that the page renders and its primary CTA opens the calculator. Responsive CSS is included, but a full mobile accessibility and Lighthouse audit is still outstanding. These checks confirm a working starting point, not that the prices, recommendations, or complete product are ready for submission.
**Stuck on:** Dependency installation repeatedly hit Windows file locks in the OneDrive project folder, and one attempt also hit an esbuild binary mismatch. The local preview was eventually started from a temporary copy outside OneDrive. Database persistence, AI intake, and transactional email still need configured credentials and end-to-end verification. The source project and preview are separate, so later edits need to be synchronized before retesting.
**Tomorrow:** Review the generated implementation against the six required features, verify pricing and quality-tier sources, and test the main user journey in the browser. Check CI and the remaining integrations, and arrange the three real customer conversations so the next changes can respond to actual feedback.

## Day 3 — 2026-12-17
**Hours worked:** 1.5
**Shipped today:** Nothing shipped. My last examination took priority; I used the remaining time for research and refining the product idea and cost-calculator mathematics.
**Learned:** I worked through how model prices and savings assumptions should fit together, and how to explain a credible estimate rather than simply showing the biggest discount.
**Stuck on:** Documentation, ideation, and deciding how to structure the calculation math. I did not have time to finish implementation after the exam.
**Tomorrow:** Resume implementation, validate the savings math and continue the application and documentation.

## Day 4 — 2026-12-18

**Hours worked:** 6

**Shipped today:** Started working around 6:30 PM and continued past midnight. Completed a substantial portion of the project today, working on both the technical implementation and business strategy.

- Integrated Neon PostgreSQL and added tests for report persistence and privacy.
- Worked through Resend email delivery issues, added Gmail-based alternatives and improved email error handling.
- Fixed public report URLs, Vercel routing and Open Graph preview assets.
- Wrote and refined `GTM.md`, `METRICS.md` and `UNIT_ECONOMICS.md`, covering customer acquisition, conversion funnels, success metrics and revenue projections.
- Worked on the remaining assignment documentation, including architecture, pricing sources, model quality tiers and prompt documentation.
- Improved the deterministic cost engine's caching, batch pricing and long-context calculations.
- Unified the application UI and implemented a contrasting dark mode, currently in a pull request.
- Passed automated tests, lint, type checking and build checks for the dark-mode changes.

**Learned:** Today helped me understand that building a working product involves much more than implementing its core functionality. Deployment, transactional email, database persistence, public sharing and business viability each introduce their own challenges. I also learned how important it is to keep GTM assumptions, acquisition costs and revenue projections consistent with one another.

**Stuck on:** I spent considerable time troubleshooting Resend email delivery and sender configuration. I explored Gmail as an alternative and improved how the application handles delivery failures. Making report links publicly accessible was another major challenge, involving deployment routes, incorrect URLs and social preview assets. Some model pricing and benchmark data still require independent verification.

**Tomorrow:** Complete the remaining assignment requirements, conduct customer conversations, verify pricing and benchmark data, test the entire deployed user journey, finalize documentation, and prepare screenshots and the demo video.

## Day 5 — 2026-12-19
**Hours worked:** 10
**Shipped today:** I started around 8 a.m. and worked on the project through the day. I refined the cost engine, separated the Meterline offer from self-serve savings, and tested the calculator with a 720-row usage CSV and a large Claude support workload. I worked on the deployed AI intake and its fallback order, improved mobile Lighthouse scores, added audit screenshots to the README, and made it easier to request a Meterline call. I created and published the launch video on X and LinkedIn. I also messaged people who already use LLM APIs and am waiting for their replies.
**Learned:** Testing with a larger usage file helped me check the full flow. It also made me think more carefully about how the report explains the difference between self-serve savings and the hypothetical Meterline offer.
**Stuck on:** I spent most of my debugging time refining `engine.ts`, making intake reliable across LLM providers, and getting the changes working on Render and Vercel. It took several attempts to separate provider failures from schema validation errors.
**Tomorrow:** Follow up on interview replies, gather feedback on the live calculator, and use it to decide what to improve before submission. Review the completed retrospective against the assignment.

## Day 6 — 2026-12-20
**Hours worked:** Not recorded yet.
**Shipped today:** Recorded my first product review with Amit Vishwakarma, a senior backend engineer, after a roughly 10-minute call. I used his feedback to stop recommending models for zero-usage workloads, keep cents in results, improve the small-savings message, and clarify what public reports expose and how routing estimates work. The production build and 44 automated tests passed, and I pushed the fixes. I recorded his feedback in [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md). I also added an [AWS and GCP usage-export guide](CLOUD_USAGE_IMPORT.md), a synthetic CSV for onboarding, and a private billed-spend comparison. I uploaded the sample through the browser: it produced two model lines and a $37.39 list-price estimate beside the $42.17 example bill. The billed amount persisted after refresh. Validation used synthetic usage; real cloud-account exports still need verification. I used Pratap Ambrale’s feedback to label model switches as candidates to test, show their estimated model-switch savings separately, and add a practical quality check for each task on calculator results and shared reports. The calculation engine stayed the same.
**Learned:** People can read a small dollar saving as a sign that their setup is efficient. Showing the percentage alongside the dollar amount and explaining the effort of switching helps them make a better decision.
**Stuck on:** I still need to confirm Amit’s company stage and whether he manages paid LLM API usage. His feedback also pointed to the need for an AI/ML practitioner’s view on the model-quality assumptions.
**Tomorrow:** Follow up on the remaining conversations and use the feedback to prioritize the next changes.
