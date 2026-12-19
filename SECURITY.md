# Abuse protection

- Fixed UTC hourly IP limits: intake 10, comparisons 2, report submissions 5. Render proxy trust must match the actual ingress topology.
- Three report submission attempts per normalized recipient per UTC day; a honeypot rejects nonempty website fields. This is not email ownership verification.
- Input: intake 4,000 characters, comparison 1,500, email 254, company/role 120, JSON 256 KB. Output: intake 2,000 tokens, comparison 512 per model.
- Global limit: 100 outbound LLM attempts per UTC day, including retries and each comparison model. Atomic Neon counters survive restarts. Production fails closed if storage is unavailable; local development can use memory.
- Application spend policy: $0/day, using existing OpenRouter zero-price routing constraints. Configure and verify a dedicated key-level daily credit cap in OpenRouter separately; the repository cannot prove the dashboard setting. Never enable paid fallback.
- At limits: HTTP 429 for IP/recipient limits, manual intake fallback or unavailable comparison for global quota. Toasts explain limits; manual entry, CSV and deterministic calculation remain available. Storage failures return 503 or manual fallback.
- Deploy database migration before serving traffic. Verify proxy IP handling, concurrent requests, UTC rollover, provider cap and frontend build before production sign-off. Counter retention cleanup is operational follow-up.
