# National engine v0.2.0 — implementation and acceptance

This development branch extends the existing investor prototype without changing its deployed version. All work is synthetic-only and £0. No hardware, real children, new paid accounts, licence acceptance, or production release. Keep main and development/infrastructure stable.

| Priority | Software delivered | Remaining verification |
|---|---|---|
| GPT-OSS model switching | cloudflare.mjs uses actual model IDs and explicit free-plan/capability gates; v0.2.0 routes through existing core | Account entitlement, real provider response and live routed lesson with separate verifier and guard |
| Pupil memory | db/001_engine.sql, postgres.mjs, national.mjs; school-scoped transactions, revision checks, separate restricted referral outbox, retention evidence | Apply in isolated PostgreSQL environment, least-privilege roles and authentic roster-bound access, concurrent transactions, backups and retention |
| Whisper | bounded synthetic WAV fixture with decoding/scan port, transcription and confirmation | Live Whisper response and accuracy, secure media processing |
| Vision/handwriting | Llama 3.2 11B Vision with synthetic PNG fixture, explicit licence flag and scan port | Owner review of Meta licence/acceptable-use terms; OCR and diagram accuracy, secure media processing |
| Speech | Deepgram Aura-1 candidate reads server-approved response only, streamed audio bounded | Partner terms/eligibility and free-quota verification, playback and naturalness |
| Distributed processing | PostgreSQL daily shared reservations, per-school and pupil budgets, independent safety/teaching slots, server composition root | Real multi-process stress, measured units, capacity scheduling/queue and operational recovery; no automatic recovery of a crashed provider lease |
| Advanced assessment | exact fractions and numerical tolerance, multi-select, ordered items, rubric human-review boundary, spaced retrieval/prerequisites | Curriculum/content review, teacher marking workflow and UI for new response types, retention validation |

## Implementation contracts
- `orchestration/src/national.mjs` composes the core with PostgreSQL, cloud provider and assessment ports. Supply verified school identity, roster permission, reviewed curriculum and real timetable authorisation; not a public HTTP service. Separate state and resource pools to prevent deadlock. State transactions hold a pupil-scoped advisory lock across calls; measure lock latency and bound pool size before scaling. Budget reservations are committed separately before provider invocation and are not refunded on failed calls. Crash leaves an admission slot occupied until an authorised operator verifies provider termination. Do not interpret this as national high availability.
- `db/001_engine.sql` is an unapplied migration for an isolated database. Do not apply to existing project databases. Tables and schema revoke public access; production must provision separate service roles and enforce tenant authorization at the service boundary. Row-level database defense, key management, restricted safeguarding review and retention/deletion workflows are pending.
- `assessment.mjs` records pedagogical evidence separately from certified attainment; independent checks and due dates are policy heuristics, not proof of mastery. Rubrics return human-review without marking; free text should be handled by an authorized restricted review service, not included in general memory. The new core supports choice, numeric, fraction, multi-select and ordering with the configured marker. Current UI still only renders existing choice exercises. 
- `cloudflare.mjs` uses documented Workers AI request formats for GPT-OSS 20B/120B, Llama Guard, Whisper, Llama vision and Aura speech. The media service must receive trusted fixture, scanner, response approval and screen ports. No public recording/upload route. A local policy flag is not evidence of free eligibility; verify account plan and quota before each test. Provider timeout does not prove the provider stopped. Explicit license/terms review required; do not auto-agree.
- Public demo adapter uses the new cloud provider, assessment and retention logic in this branch. Existing Durable Object record remains; the national PostgreSQL adapter is separate and not attached to the public demo.

## Verification
39 new assertions + 131 prototype assertions + 47 prior core/resource assertions + one retention integration scenario passed using exact source in V8 with mocked providers/HTTP/storage and SQL query-contract fixtures. PostgreSQL migration not applied; no real model calls or browser tests verified. Test files committed; npm test command itself not run. National engine source is not production-ready.

## Model interface references (checked 2026-12-15)
- https://developers.cloudflare.com/workers-ai/models/gpt-oss-120b/
- https://developers.cloudflare.com/workers-ai/models/whisper-large-v3-turbo/
- https://developers.cloudflare.com/workers-ai/guides/tutorials/build-a-workers-ai-whisper-with-chunking/
- https://developers.cloudflare.com/workers-ai/models/llama-3.2-11b-vision-instruct/
- https://developers.cloudflare.com/workers-ai/models/aura-1/
- https://developers.cloudflare.com/workers-ai/platform/pricing/
- https://developers.cloudflare.com/changelog/post/2026-07-28-models-require-workers-paid/

## Next acceptance gates
Verify the current public v0.1.1 release. Obtain a sanitized free-plan and quota receipt; conduct bounded synthetic tests of both GPT-OSS models via existing direct bridge, then prove the full routing/verification chain in a staging environment. No paid upgrades. Test the PostgreSQL adapter with an isolated database, role-scoped access, backup/restore, concurrency and security. Verify speech/vision models and media safeguards before connecting any real input. Independently validate curricula, pedagogy and safeguarding before any school trial. No national capacity claims until representative load tests and approved infrastructure. No changes to other projects.
