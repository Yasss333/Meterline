# Customer conversations

## Conversation 1 — Amit Vishwakarma

I spoke with Amit, a senior backend engineer with a Java and Spring Boot background, for about 10 minutes. He tried the basic calculation, multiple workloads, and the plain-English input. All three worked in the examples he tested. His feedback helped me see where a technically correct result could still give someone the wrong impression.

A few lines from his written feedback:

- “The basic calculation, multi-workload flow, and text parsing worked in the examples tested.”
- “handle zero usage without generating recommendations”
- “retain cents consistently”
- “avoid describing a workload as efficient solely because its absolute savings are small”

What stuck with me was his point about small savings. Saving $8 might sound minor, but it’s a big difference if the original bill was $10. I changed the wording to give people enough context to decide if switching is worth the effort. I also stopped showing model suggestions for zero-usage workloads, kept cents visible, and made it clearer what a public report shares and how the routing estimate works. Amit also suggested getting an ML engineer’s perspective on model quality. [Feedback fixes](https://github.com/Yasss333/Meterline/commit/36fc716)

## Conversation 2 — Ganesh Parab

I chatted on WhatsApp with Ganesh, an ML engineer at Quantiphi who went to the same college as me. He asked me to ground Calibarate in two numbers businesses already use: token usage and cost. He also asked how an AWS or GCP user would bring their own data into the app. The cloud logging part took me a while to understand because I hadn’t worked with those exports before.

A few lines from his message:

- “try to ground to real world metrics.”
- “go for very generic thing like cost and token usage”
- “look into incorporating GCP or AWS logs and how your application can be onboarded there”

His feedback made me think about what happens before someone sees a savings estimate. If they already have an export and a bill, it should be easy to put both to use. I wrote an AWS and GCP export guide, added a sample CSV, and let users enter their billed spend so they can compare it with the estimate. I tested that with the sample file. I still need to try it with a real account export. [Cloud usage changes](https://github.com/Yasss333/Meterline/commit/93df86d)

## Feedback 3 — Via Pratap Ambrale

Pratap forwarded my message to a friend, and that’s how I got this feedback. The point was that a cheaper option on the results page could feel like a green light to switch. The calculator can estimate savings, but the person reading the report still needs to know how to check whether the model works on their own data.

I changed the label to **Candidate to test** and added estimated savings and a quality check for each task. For invoice extraction, for example, the report suggests running both setups on the same labeled invoices and comparing field accuracy and invalid outputs. If the calculation keeps the current model, the report says **Keep current model**. [Results changes](https://github.com/Yasss333/Meterline/commit/7eab070)
