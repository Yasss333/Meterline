# Customer conversations

The assignment calls for three 10–15 minute conversations with people who pay for LLM APIs. This log records the feedback received and flags qualification details that still need confirmation.

## Conversation 1 — Amit Vishwakarma

**Role:** Senior Backend Engineer with a Java and Spring Boot background. His LinkedIn profile also lists Vivekanand Education Society's Institute of Technology.
**Format:** Approximately 10-minute call, as reported by the builder. The excerpts below come from Amit’s written feedback.
**Company stage and monthly LLM API spend:** Unconfirmed. Whether Amit personally manages or pays for LLM API usage still needs confirmation.

Amit reviewed Calibarate from a backend and product perspective. He tried the basic calculation, the multi-workload flow, and plain-English parsing. He said those flows worked in the examples he tested. His feedback focused on what a user might wrongly infer from a technically correct result.

- “The basic calculation, multi-workload flow, and text parsing worked in the examples tested.”
- “handle zero usage without generating recommendations”
- “retain cents consistently”
- “avoid describing a workload as efficient solely because its absolute savings are small”

**Most surprising finding:** A small dollar saving can be a large share of a small bill. Calling the setup efficient based on dollars alone can mislead the reader.

**Product changes:** Zero-usage lines now skip recommendations. Cost displays retain cents, low-savings wording explains the trade-off, the save form explains what becomes public, and reports spell out routing assumptions. Amit also suggested seeking an AI/ML practitioner’s input on model-quality assumptions. [Feedback fixes](https://github.com/Yasss333/Meterline/commit/36fc716)

[LinkedIn profile excerpt showing Amit’s name and role](docs/customer-feedback/amit-vishwakarma-profile.png)

## Conversation 2 — Ganesh Pratap

**Role:** AI/ML engineer at Quantiphi, as reported by the builder. Ganesh is a college alumnus of the builder.

**Format:** WhatsApp discussion. Interview duration, company stage, monthly LLM API spend, and paid-usage eligibility still need confirmation.

Ganesh asked me to ground Calibarate in the metrics a business already has. He pointed to measured token usage and billed cost as practical starting points, and asked how a team using AWS or Google Cloud could bring those figures into the app. I initially thought about cloud integrations as direct account connections. His feedback helped me see that an export and upload workflow was enough to test whether the data actually makes the report more useful.

Excerpts from the written feedback provided:

- “try to ground to real world metrics.”
- “go for very generic thing like cost and token usage”
- “look into incorporating GCP or AWS logs and how your application can be onboarded there”

**Most surprising finding:** A user may already know what they paid and still need help understanding the usage behind it. Showing their bill separately from the estimate makes the comparison easier to trust.

**Product change:** I added an AWS and GCP export guide, a downloadable synthetic usage CSV, and an optional billed-spend field that stays in the user's browser. I verified the sample upload and comparison locally. A real account export still needs verification. [Cloud usage changes](https://github.com/Yasss333/Meterline/commit/93df86d)

## Conversation 3 — Pratap Ambrale

**Feedback summary:** As relayed by the builder, Pratap flagged that a lower-cost model can read like a production recommendation even when its quality is based on a catalog tier. The user needs a way to see what is estimated and what to check on their own workload.

**Product change:** The calculator and shared reports now show a model switch as **Candidate to test**, with estimated model-switch savings and a quality check for the task. For example, an extraction workload suggests testing both setups on the same labeled examples and comparing field accuracy and invalid outputs. When the current model remains the lowest-cost option in the estimate, the report says **Keep current model**. The cost engine is unchanged.

**Interview details to confirm:** Role, company stage, monthly LLM API spend, conversation length, and direct quotes.
