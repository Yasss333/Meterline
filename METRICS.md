# Metrics — Calibrate (Meterline)

Calibrate is a cost-audit tool that engineering teams may use quarterly, following an invoice spike, or before an infrastructure decision. Success depends on identifying meaningful savings and generating qualified business opportunities for Meterline.

## 1. North Star Metric

**Weekly Qualified Savings Identified (WQSI)** counts unique completed reports each week that identify over **$1,000 in estimated monthly savings** and capture a verified business email.

This measures how often Calibrate finds a substantial savings opportunity for a team that Meterline can reach. Those teams may benefit from Meterline’s routing gateway and committed-capacity offerings.

## 2. Three Input Metrics

| Metric | Calculation | Target |
| --- | --- | ---: |
| Report Completion Rate | Completed reports ÷ unique visitors | 20% |
| Email Capture Rate | Emails captured ÷ completed reports | 20% |
| Report Sharing Rate | Reports shared ÷ completed reports | 15% |

These metrics measure onboarding friction, perceived report value, and organic distribution. Count each visitor’s first completed report once and each shared report once.

## 3. What We Would Instrument First

Track the following events throughout the customer journey.

- `page_view`
- `intake_submitted` — AI or manual
- `intake_fallback_triggered`
- `report_generated`
- `email_submitted`
- `share_link_copied`
- `shared_report_viewed`
- `call_cta_clicked`
- `call_booked`

Segment reports by estimated monthly savings below $50, from $50 through $1,000, and above $1,000. Count a report as shared when another visitor opens the link. Confirm bookings through the scheduling system.

Use Google Analytics 4, PostHog, or Vercel Analytics to monitor acquisition and conversion. Keep raw prompts, customer email addresses, confidential workloads, and sensitive infrastructure details out of analytics. Business email verification and analytics instrumentation are planned capabilities.

## 4. First 30-Day Success Targets

| Metric | Target |
| --- | ---: |
| Unique visitors | 500 |
| Completed reports | 100 |
| Emails captured | 20 |
| Reports shared | 15 |
| Booked calls | 8 |
| Expected paying customers | 2 |

## 5. What Would Make Us Change Direction

After 300 completed reports, we would reassess the strategy if any of these conditions hold.

- Email capture falls below 5%, against our 20% target.
- Fewer than two qualified sales calls originate from reports showing over $1,000 in estimated monthly savings.
- Fewer than 10% of completed reports identify savings exceeding $1,000 per month.

We would investigate audience quality, recommendation accuracy, privacy concerns, and trust in the calculations. Depending on the findings, we would prioritize targeted founder outreach, privacy-focused campaigns, usage-export imports, or personalized infrastructure audits.
