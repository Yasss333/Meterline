# Meterline assignment rulebook

## Purpose and authority

This file records requirements from `Web Dev Assignment 2026 Credex.pdf` for the Round 1 LLM Cost Optimizer assignment. Meterline is a fictional company. Build a free, useful, launchable cost optimizer that also generates qualified leads for Meterline.

These are assignment acceptance criteria, not authorization to contact people, spend money, publish changes, or submit the assignment. Follow the user's current instructions. Preserve existing work and inspect the working tree before editing. Do not fabricate evidence to satisfy this checklist.

## Scoring: 100 points

| Dimension | Points / percentage | Evidence expected |
| --- | --- | --- |
| Entrepreneurial thinking | 25 / 25% | GTM, unit economics, real customer conversations, landing copy, meaningful metrics |
| Engineering skills | 15 / 15% | Git hygiene, green CI, 8+ tests, working deployment, accessibility |
| Thinking | 15 / 15% | Architecture reasoning, specific retrospective, meaningful trade-offs |
| Programming skills | 15 / 15% | Readable typed code, sensible abstractions, reliable main flow |
| AI judgment | 10 / 10% | Validated intake, fallback, bounded cost, deterministic math |
| Cost engine quality | 10 / 10% | Defensible calculations and recommendations, sourced prices |
| Discipline and effort | 10 / 10% | Six dated log entries, commits on 5+ days, six polished MVP features |

## Timeline and process

- Six-day take-home. Deadline is release date + 6 days at 11:59 PM IST. Confirm the actual release date from the user; do not infer it from repository creation.
- Late submissions are not reviewed.
- Make meaningful commits on at least five distinct calendar days within the six-day window. Never backdate commits or invent work history.
- Conventional Commit prefixes are preferred: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.
- Maintain one honest build-log entry for every day, including days off with zero hours and a reason.
- The brief says candidates should resolve ambiguity through reasonable documented assumptions rather than questions to the company during the week. This does not prohibit clarifying the user's instructions.
- AI coding tools are allowed and expected; disclose actual use and mistakes caught in `RETRO.md`.

## Required user journey

Cold visitor -> workload description or manual form -> review extracted fields -> instant cost report -> optional email capture -> saved report and public share URL. No login. Ask for email only after showing results. Naming the app is part of the assignment.

## Six required MVP features

### 1. Workload input

- Support multiple workload lines and persist form state across reloads.
- Support current models during submission week from OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and at least one hosted open-weight option such as Llama on Groq or Together.
- Include flagship, mid-tier, and smallest models within each provider. Document reasonable assumptions where provider lineups do not map neatly to these labels.
- Each line collects provider/model, monthly requests, average input/output tokens, task type, quality requirement, repeated-prefix share of input, and share of requests that can wait up to 24 hours.
- Tasks: chat, classification/extraction, summarisation, code generation, RAG/Q&A, agentic/multi-step.
- Quality choices: must stay frontier; good enough is fine; cheapest that works.

### 2. Plain-English intake

- Use an LLM to extract structured workload lines. Validate structured/JSON output against a code schema.
- Show fields for review and editing before calculating costs; visibly mark inferred values.
- On timeout, failure, or invalid output, explain the issue and fall back to manual entry. The app must work with AI disabled.
- Record full prompts and schema in `PROMPTS.md`.
- This is the only mandatory LLM use. Calculations and recommendations must be deterministic code.

### 3. Cost engine

- Compute current monthly cost using published token prices.
- Compare cheaper models whose task-specific quality tier meets requirements.
- Calculate prompt caching using actual provider pricing, batch savings on eligible traffic, and routing savings using an explicitly justified easy/hard split.
- Show committed-capacity savings using the assignment's assumed flat 20% discount off list price; label it as an assumption.
- Explain the order of savings operations and prevent double-counting. Do not add caching savings for a replaced model to savings calculated on its replacement.
- Source every engine price to an official pricing page with a checked date in `PRICING_SOURCES.md`.
- Document quality tiers per task in `MODEL_TIERS.md`, with a benchmark, leaderboard, or provider documentation link for every placement and explicit judgment notes.
- Do not assume pricing combinations or eligibility without evidence; document limitations.

### 4. Results

- Clearly show current monthly spend, optimized monthly spend, and annual savings.
- Give per-line current model/cost, recommended change, savings, and a one-sentence reason.
- Compare the top three model options per line, including price, quality tier, and trade-off.
- Chart contributions from downgrade, caching, batching, and routing.
- Above $1,000/month savings, prominently offer Meterline and a call.
- Below $50/month savings or for an efficient setup, say so honestly and offer price-drop signup. Never manufacture savings.
- Make the page polished enough to screenshot and share.

### 5. Leads, storage, email, and abuse protection

- Capture email with optional company, role, and monthly spend band.
- Store leads in a real backend/database; browser-only storage is insufficient.
- Send a transactional email containing the report link.
- Protect both lead and LLM endpoints with per-IP rate limits and maximum input lengths.
- Enforce a hard daily LLM spend cap: visitors must not be able to incur more than $5/day on the key. Document limits and cap-exhaustion behavior.

### 6. Public reports

- Give every report a unique public URL.
- Strip email and company name from public data; display models, volumes, and savings.
- Generate a dynamic Open Graph image containing savings and provide Twitter/X card tags.

## Technical constraints

- Allowed frontend choices include React, Next.js, Vue, Svelte, SolidJS, and vanilla. Justify the chosen stack.
- TypeScript is strongly preferred; explain plain JavaScript if used.
- No website builders or prebuilt dashboard templates. Tailwind, shadcn/ui, MUI, Mantine, and headless primitives are allowed.
- Deployed mobile Lighthouse minimums: Performance 85, Accessibility 90, Best Practices 90.
- Keep secrets out of Git and client bundles. Call LLMs only through server/serverless endpoints.
- No private dependencies or closed-source libraries, per the brief.
- Verify current prices and model evidence during submission week; do not rely on remembered prices.

## Submission and required files

Submit one Google Form response with a public GitHub URL and a reachable live deployment. Missing required items or incorrect required filenames/formats can cause automatic rejection. Required Markdown documents belong at repository root; CI belongs at the path below.

| File | Required content |
| --- | --- |
| `README.md` | 2–3 sentence product/audience description; 3+ screenshots; demo video link; install/local/deploy instructions and environment variables; deployed link; Decisions section with five justified trade-offs |
| `ARCHITECTURE.md` | Mermaid/ASCII diagram; intake-to-report data flow; stack rationale; bounded LLM cost/latency; changes for 10,000 reports/day |
| `BUILD_LOG.md` | Six daily entries in the exact format below; honest hours and progress matching Git history |
| `RETRO.md` | All five brief questions, 150–400 words each: hardest bug/investigation; reversed decision; prompt evolution with breaking input; actual AI tooling use including a caught error; ratings 1–10 for discipline, code quality, design sense, problem-solving, product thinking with reasons |
| `TESTS.md` | Every automated test's filename, coverage, and run command; at least eight tests, at least five engine tests including no-double-counting, and at least two LLM validation tests |
| `.github/workflows/ci.yml` | Run lint, type-check, and tests on every push to main; latest commit must have green checks |
| `PRICING_SOURCES.md` | Every engine price with official URL and checked date; include cache write/read pricing where applicable |
| `MODEL_TIERS.md` | Task-specific tiers, source for each placement, judgment/uncertainty notes |
| `PROMPTS.md` | Full prompts/output schema, rationale, unsuccessful iterations |
| `GTM.md` | 300–700 words: exact role/company-stage target; triggering need/search; specific communities; first 100 users in 30 days without paid budget; Meterline-specific channel; week-one targets |
| `UNIT_ECONOMICS.md` | 300–700 words: customer value, margin/contract assumptions, CAC per GTM channel, report-to-call-to-customer conversions, math for $1M ARR in 18 months |
| `CUSTOMER_CONVERSATIONS.md` | Three real 10–15 minute conversations, 150–300 words each: name/initials, role, company stage, approximate monthly API spend, 3+ direct quotes, surprise, product change |
| `LANDING_COPY.md` | Headline <=10 words; subheadline <=25 words; primary CTA; social proof (mocking allowed only if labeled); five FAQs including data storage and accuracy |
| `METRICS.md` | 200–500 words: North Star, three input metrics, first instrumentation, pivot threshold; metrics appropriate to an infrequently used lead-generation tool, not DAU |

Exact daily log template:

```markdown
## Day 1 — YYYY-MM-DD
**Hours worked:** X
**Shipped today:** ...
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...
```

Pricing entry pattern:

```markdown
## Anthropic
- <model>: input $X / output $Y per 1M tokens — <official URL> — checked YYYY-MM-DD
- Prompt caching: write $X / read $Y per 1M tokens — <official URL> — checked YYYY-MM-DD
```

## Honesty and verification

- Customer conversations must be real; invented interviews are an instant rejection. Do not invent people, direct quotes, spending, or feedback. These people already pay for LLM APIs; they do not need to pay for this free app.
- Mark unfinished documents and integrations honestly. Never claim a deployment, email delivery, test pass, interview, benchmark, or security limit was verified without evidence.
- Keep mock social proof explicitly labeled. Keep assumptions distinct from measured facts.
- Validate the end-to-end flow, calculation edge cases and interacting savings, AI fallback, public-report privacy, email behavior, and abuse limits before claiming completion.
- Preserve unrelated user changes. Do not stage or publish files merely because they exist.

## Bonuses: only after the MVP works end to end

Optional: tightly capped live model spot-check; OpenAI/Anthropic usage CSV import; price-change alerts; embeddable script widget; launch blog post or X thread. Do not prioritize these over required features, real conversations, or submission documents.

## Subsequent hiring stages

The brief describes a smaller Round 2 build of about 2–3 days for shortlisted candidates, followed by code walkthrough interviews. It gives differing Round 2 notification timings in different sections (within three working days versus within six days of the Round 1 deadline); do not promise a single confirmed notification date.
