# Current handover — one-pupil investor demonstration

## National engine v0.2.0 — development priorities checkpoint (2026-12-15)
Founder asked to act on all seven saved priorities. New branch development/national-engine extends integrated v0.1.1; no changes to existing live demo, infrastructure branch or design work. See [national development checkpoint](NATIONAL-ENGINE.md).

- GPT-OSS 20B/120B Cloudflare model adapters, gated by verified free-plan and capability policy; real model switching still unverified.
- PostgreSQL schema and transactional school/pupil-scoped state, durable counters and restricted referral outbox; schema/adapter committed, not applied to a real database.
- Whisper audio, Llama vision and Aura speech adapters with bounded synthetic fixtures, consent/authorization hooks, format scanning, safety screens and server-approved response lookup. No public microphone/camera upload; no model licence silently accepted.
- Distributed admission slots and atomic global/school/pupil reservations; actual multi-replica database tests, measured costs and recovery procedures outstanding.
- Exact rational/numeric, multi-select and sequence assessment, human review rubric boundary, spaced-retrieval evidence and prerequisites; integrated assessment/retention into demo adapter in this development branch. No independent educational validation.

Verification: 39 new extension assertions, 131 previous prototype assertions and 47 previous engine/resource assertions passed in a V8 harness with simulated HTTP/storage/model responses and PostgreSQL query fixtures; one additional integrated retention scenario passed. 218 checks in total (including regression assertions and one scenario). No live model or database test, no national capacity claims. £0 additional spend. Real infrastructure and independent approval remain necessary. Branch not merged or deployed. Repository public, no confidential or real pupil data.

## Prototype integration checkpoint — 2026-12-15
The existing public investor demo now routes its lesson commands through orchestration core v0.1.1 in this branch. Existing UI/timetable preserved; 100 periods open (96 interactive, four human-led PE); individual lesson state archived/restored; previous synthetic answer counters migrated conservatively; old state retained. Shared daily quota persists across reset; live inference requires explicit free-plan verification and advanced-model activation is separate. No raw public help messages forwarded to models. Welfare cannot be bypassed by the ordinary resume control. A single-question objective pauses without independent completion rather than inventing evidence. 131 integration assertions across four suites and all 47 core/resource regression checks passed in a V8 harness with mock HTTP/storage/providers; not a live browser, actual Cloudflare runtime, or real inference test. Further national development priorities deferred by founder; no hardware or paid spend. Deployment verification remains outstanding.

## National orchestration software checkpoint
New standalone package on development/orchestration; existing investor demo/infrastructure branch unchanged. See [ORCHESTRATION.md](ORCHESTRATION.md) and [engine guide](../orchestration/README.md). Final regression: 47 assertions passed against the checked-in modules in a V8 harness with synthetic providers and reference memory stores, including after explicit live-activation and admission integration. No real provider calls, cloud deployment, hardware or spend. Next: wire the existing demo to the engine and test end to end, build durable school-scoped ports and validate model services. No production release.

## Public demonstration update
Founder requested removal of the access key. The current release uses direct public entry, no login, a separate shared synthetic learning record (previous private state preserved), the existing shared daily AI cap and a cross-origin write check. Anyone with the URL can alter/reset the public record. No personal data or real children. Nine mock-runtime checks passed; live deployment is not verified. ClipMine direct-release trigger commit: e3907e58ceee6e2632bc0ca975fc9e01dfea334b. Older access-key setup instructions below are superseded for this public demo.

## Status
Initial implementation is committed under `prototype/` on `development/infrastructure`. This is the first investor-demo iteration, not a deployed or investor-ready system. No real pupils, hardware purchases or paid services. Founder/infrastructure team owns end-to-end validation before the design collaborator starts.

## Implemented
- One adult-operated pupil account, access-key-protected API, durable state, 20 school days / 100 periods, 14 subject areas and annual curriculum overview.
- 56 introductory weekly topics, with PE marked human-led; mathematics variants, basic English/science checks, deterministic marking, guided and independent checks, prior evidence and revision.
- Working source for GPT-OSS 20B generated hints, separate academic review and Llama Guard safety classification, explicit fallback and 12-call daily cap. Live inference is disabled by default pending hard £0 plan confirmation.
- Basic focus/academic integrity rules, demonstration-only welfare pause and local-device read-aloud where available.
- Browser UI, Worker configuration, automated Node test file and deployment runbook.

## Verification and limitations
19 checks passed using exact repository source in a V8 harness with mocked storage, HTTP and AI. Not a live Worker, real model call, browser rendering or production safety test. Node test file added; npm test was not run because repository cloning/network was unavailable. No Oak resource import, no full month of hour-long content, no full speech recognition/handwriting or independent educational validation. The annual curriculum is an illustrative KS3 sequence; the first month is introductory material. Source-only, no live URL.

## Next actions
1. Make repo private and invite collaborator; no sensitive source or real data in public repo.
2. Deploy using authenticated Cloudflare bridge, root `prototype`, unique secret `DEMO_ACCESS_KEY`; see [prototype README](../prototype/README.md). No bridge tool available in this session. Confirm hard £0 plan and remaining free quota before enabling live AI.
3. Verify real inference and fail-closed fallback, persistent records and browser flow on desktop/mobile. Expand lesson content and demonstration depth as needed. No claims of school-readiness.
4. Only then hand off working prototype to collaborator for visual design and investor presentation.

## Previous project context
# Current handover — 2026-12-14

Status: documentation baseline established; no application, deployment, school trial, hardware purchase, real pupil data or completed validation. Repository initially public. Founder/infrastructure agent goes first; design collaborator waits for explicit working prototype handover.

Founder-approved revised scope: [INVESTOR-PROTOTYPE.md](INVESTOR-PROTOTYPE.md). One fictional Year 7 pupil, full-year curriculum map, four-week timetable and linked activities; genuine tutoring, adaptation, persistent progress and core safety. The 180-pupil simulation and full school dashboards are deferred.

Next infrastructure tasks: use development/infrastructure, initialise app and tests, choose authorised free hosting and inference, seed one fictional profile, map annual curriculum and four teaching weeks, build lesson controller, real inference adapter, marking, persistence, policy gates, revision and basic accessible UI. Verify walkthrough; hand off to design collaborator. No paid spend. No code or deployment completed by this documentation update.

Next founder tasks: set repository private before proprietary/sensitive work, invite collaborator via GitHub settings, agree branch review rules; ensure collaborator AI reads README, AGENTS and docs before work. No sensitive data or secrets on public repo. Document branch/commit and actual test results at each checkpoint.

Design collaborator: read and align now; do not build a competing backend or redesign before functional handover. Report concerns through issues/decision register.
