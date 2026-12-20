# Import AWS and GCP usage into Calibarate

Pick one completed billing month. Filter usage and billed spend to the same models, accounts or projects, dates, and currency. Attach a CSV of aggregate usage, review the imported lines, then optionally enter actual billed spend in USD beside the workload inputs.

## AWS Bedrock

1. In CloudWatch, open the **AWS/Bedrock** metrics for the region and model IDs you used. For the month, use **Sum** for `Invocations`, `InputTokenCount`, and `OutputTokenCount`. Combine regions only when they represent distinct usage. Invocation counts include accepted requests that later failed, so label the scope if you use them. [AWS runtime metrics](https://docs.aws.amazon.com/bedrock/latest/userguide/monitoring-runtime-metrics.html)
2. Export or transcribe the totals by model into the CSV columns below. Map a Bedrock model ID to an exact Calibarate catalog ID only if it represents the same model. For the bill, use your AWS billing export filtered to the same Bedrock scope and month. [AWS billing exports](https://docs.aws.amazon.com/cur/latest/userguide/cur-user-guide.html)

## GCP Gemini

1. Use inference metadata already collected for your project. Aggregate requests, input tokens, and output tokens by model over the same month. Check that the data covers the full period. Leave partial or sampled telemetry labeled as such. [Inference metadata logging](https://docs.cloud.google.com/gemini/platform/models/capabilities/inference-metadata-logging)
2. Use Cloud Billing export to BigQuery for billed cost. Filter to the same project, service or SKU scope, and month. Choose a consistent treatment of credits and avoid including unrelated charges. [Cloud Billing export](https://docs.cloud.google.com/billing/docs/how-to/export-data-bigquery)

## CSV format and bill comparison

| Column | Value |
| --- | --- |
| `model_id` | Exact model ID from the [Calibarate catalog](PRICING_SOURCES.md). Leave unsupported models out and disclose any excluded usage. |
| `request_count` | Request count for this row |
| `total_input_tokens` | Total input tokens across those requests |
| `total_output_tokens` | Total output tokens across those requests |

Use whole numbers without thousands separators. Multiple rows for the same model are combined. The importer computes request-weighted token averages, rounded to whole tokens. Start with [this synthetic CSV](client/public/samples/cloud-usage.csv), which uses Calibarate IDs and illustrative cloud source labels. It should produce two model lines with 2,000 and 5,000 requests.

In the [calculator](https://meterline-plum.vercel.app/calculator), select **Attach CSV**, then **Import CSV**. Review the task type, quality, and eligibility assumptions before selecting **See my savings**. The optional **Actual monthly spend in USD** is entered separately. It is shown beside the estimated list-price spend, stays in your browser, and is excluded from public reports. Savings calculations use the list-price estimate. Cloud rates, credits, and other billing items can make the bill differ.

CSV parsing runs in the browser. Export aggregate counts only and keep raw prompts, responses, and cloud credentials out of the file.
