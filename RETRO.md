# Retrospective

## 1. What was the hardest bug, and how did I investigate it?

The hardest bug was getting plain-English intake to work on Render. I could open the calculator and enter a workload, but it fell back to manual entry. At first I suspected a key or configuration problem. I had been trying more than one provider, so I wanted to see whether the deployed backend was taking the path I expected. I added a few console logs to see which provider configuration it was using and followed a test request through the Render logs.

The useful clue was that Groq responded and then failed validation. In the same run, OpenRouter timed out and the free Llama endpoint returned a 404. Seeing the failures separately gave me something specific to fix. I switched the Groq request to strict structured output and replaced the unavailable Llama fallback with a price-capped endpoint. On the next deployed check, Groq parsed both a single workload and a two-model workload, and the calculator accepted both. I learned to trace one request through the backend before changing keys, prompts, and deployment settings at the same time.

## 2. What decision did I reverse, and why?

I originally applied Meterline’s 20% committed-capacity discount after all the self-serve changes. I was moving quickly and treated it as the next step in the calculation. At the time, adding it after model selection, caching, batching, and routing seemed like a natural way to present it. When I went back through the assignment, I realized it specified a discount off list price. I also realized that putting it after optimization made it harder for someone reading the report to tell which savings they could get on their own.

I revised the calculation in the working copy to show the two scenarios separately. The Claude workload helped me see the difference. The original bill is $3,200 per month. The self-serve path estimates $844.80 per month, while the hypothetical Meterline offer applies $640 off list price, for an estimated $2,560 per month. The two prices answer different questions. Showing both gives the user enough context to compare their options and decide whether they want a conversation with Meterline.

## 3. How did my intake prompt evolve, and what input broke an earlier version?

The earlier version asked the model to return JSON with workload lines, a summary, and notes about anything it inferred. I tested it with: “We run 50000 GPT-4o mini customer support chats monthly, each with 1000 input tokens and 200 output tokens. No caching and all chats are real time. Good enough quality is fine.” Render logged a schema validation error after Groq responded. The original response body was never captured, so I can point to the input and the logged error but can’t identify the exact field that failed.

I switched the Groq request to strict structured output and made the supported catalog IDs part of the response schema. I kept server-side validation and the editable review step. On the rerun, the form showed 50,000 requests per month, 1,000 input tokens, and 200 output tokens. It also flagged the model substitution because GPT-4o mini wasn’t in the catalog. That test taught me to check two things separately: whether the output fits the schema and whether the assumptions are easy for the user to spot and correct.

## 4. How did I use AI tools, and what mistake did I catch?

I used Devin and Codex to help build the frontend and backend, work through deployment issues, and review changes to the calculator. The tools made it easier to get a first version running and gave me a starting point when I was stuck. I still had to check whether the code answered the question the assignment was asking. A formula can run and pass tests while using the wrong assumption.

One example was the 20% Meterline discount. The implementation applied 20% to the optimized spend, and the tests checked that same formula. When I reviewed the result against the brief, I realized the tests were proving the calculation was consistent with the implementation. The requirement was to use list price. A simple regression check is the Claude workload with a $3,200 list-price bill and $844.80 in self-serve optimized spend. The Meterline discount should be $640, and the self-serve result should stay at $844.80. That gives me two numbers I can check independently. I learned to write down the business rule before asking an AI tool to turn it into code or tests.

## 5. How would I rate myself out of 10?

- **Discipline — 8.5/10.** I kept coming back to the project, refining my understanding of the brief and making substantial updates as I learned. I could have recorded decisions and test evidence closer to when they happened, especially during long debugging sessions.
- **Code quality — 9/10.** I reviewed the generated code and checked how changes affected the intake, calculation, and report flows. I’m especially happy that the cost engine is deterministic and that I can test its assumptions independently of the AI provider.
- **Design sense — 9/10.** I wanted the site to feel polished and easy to scan. I carried the same visual style through the landing page and reports, made the savings clear, and created a launch video to show the experience.
- **Problem-solving — 9/10.** Debugging the deployment pushed me to follow the logs and test the actual live flow. Separating provider errors from validation errors made it easier to find the right fix.
- **Product thinking — 10/10.** I spent time researching the problem and existing products before building. I kept the calculator free, showed results before asking for email, and reached out to people who already pay for LLM APIs. Their replies will help me decide what to improve next.
