# Metrics

## North Star

Track monthly qualified report-to-call conversions. Count a conversion when someone submits a valid workload in the target audience, sees the resulting report, and books a call to discuss a viable optimization. Deduplicate by report and booking. This measures whether the report creates a useful sales conversation for Meterline, even if the same customer only runs an assessment once or twice a year.

## Three inputs

1. **Qualified visits by channel.** Track visits referred by founder outreach, community posts, and the proposed gateway channel. Qualification can be confirmed from optional role and spend information.
2. **Visit-to-report completion rate.** Measure the share of qualified visits that render a valid report. Segment by manual entry and AI intake to diagnose parsing and form friction.
3. **Report-to-booked-call rate.** Measure booked calls divided by qualified completed reports. Separate CTA clicks from verified bookings.

## First instrumentation and decision

Instrument `calculator_opened`, `intake_completed`, `report_viewed`, `call_cta_clicked`, and `call_booked`. Include a pseudonymous session or report ID, referral channel, and coarse spend band. Keep email and raw workload text out of analytics. Confirm bookings through a scheduling integration or a manual reconciliation while volume is low. Analytics and booking attribution are proposed work.

After 100 qualified report views, change direction if fewer than five generate bookings. Review conversations to distinguish weak recommendations from a weak call offer. If visits rarely create reports, address data entry and workload defaults before changing the call CTA.
