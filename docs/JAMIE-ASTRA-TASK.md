# Jamie's Astra — interactive teaching experience
**Status: founder authorised; ready to implement.** 15 December 2026.

## Latest founder direction — 03:02 UTC, 15 December 2026
**Priority: conversation-first child UI and evidence-led lesson progression.** Read [CONVERSATION-FIRST-UX.md](CONVERSATION-FIRST-UX.md) before continuing. This supersedes any earlier layout or feature priority that conflicts with a single uncluttered tutor conversation. Preserve completed work, but integrate demonstrations into the tutor's flow rather than expose them as a dashboard. The founder wants to speak naturally to the tutor, see one activity when appropriate, submit it clearly, receive feedback, prove understanding, move to the next concept, and receive a completion result. Coordinate any lesson-controller/API changes with founder-side engineering and Dot; do not duplicate concurrent branches.

## Objective
Transform the existing Astra Learn investor prototype into a genuinely interactive, one-to-one educational experience. The founder says the present experience still feels like an assignment platform. Adding more quizzes or standalone exercises is not the solution. The tutor and interactive workspace must operate together as one experience.

## Start here
- Repository: simplebusiness26/Education.
- Working implementation: development/national-engine. Fetch its latest head; do not use the stale main/frontend baseline for implementation.
- Read main's AGENTS.md, README.md and docs, particularly SHARED-DEVELOPMENT.md, PERSONALISED-TUTOR.md, MASTER-SPECIFICATION.md, API-CONTRACT.md and SAFEGUARDING.md. Read the implementation branch's HANDOVER.md.
- Inspect https://astra-learn-demo.ai-seo.workers.dev and /healthz; verify its actual revision. The v0.4.0 source release was submitted via ClipMine bridge 52d32c92bcbc6025d38a72ac8b501c532afe9568, but deployment has not yet been independently verified.
- Original inspiration: [Jamie's Pizza-3.html](https://github.com/simplebusiness26/Education/blob/4ec10521cdb843b57cf27e54dd18384418814974/demos/Pizza-3.html). Preserve it. PR #4 already integrated 56 authored activities across 14 subjects; do not merely add another exercise catalogue.
- Inspect prototype/public/app.js, index.html, style.css, prototype/src/personalised-tutor.js, activities.js, profiles.js, orchestration-adapter.js and orchestration/src. Review existing tests.
- Create an isolated feature branch from latest national-engine, e.g. development/jamie-interactive-teaching. Preserve development/frontend and other agents' branches. Record branch and plan in main:docs/SHARED-DEVELOPMENT.md.

## Required experience
1. Tutor initiates the lesson naturally and explains the objective.
2. Demonstrate the concept with the interactive workspace; tutor highlights or manipulates the relevant objects as it explains, one meaningful step at a time.
3. Pupil can manipulate objects, try hypotheses, experiment, ask questions, request another modality or pace, receive specific feedback based on their actual actions and try again.
4. The tutor interprets bounded structured activity events (not arbitrary executable content), offers targeted scaffolding and explains misconceptions. Do not just say correct/incorrect or place a separate chat panel above static tasks.
5. Tutor asks the pupil to reason, then progresses to distinct independent assessment and a summary. Do not falsely mark spoken or unverified free-text reasoning, award independent credit for hints, or force advancement by click count.
6. Make the lesson feel coherent from the first instruction to completion; the next activity is contextual, rather than a page of disconnected buttons and homework cards.
7. Provide appropriately designed interaction per topic across the existing curriculum. Prioritise a convincing fractions lesson as the reference implementation, then apply the reusable lesson-flow architecture to all 56 topics and 100 timetable periods. PE remains teacher-supervised.
8. Mobile and tablet first: touch and keyboard accessible controls, reduced clutter, clear focus and state, appropriate text/spacing, optional audio with captions/text. Preserve alternatives for people who cannot drag or hear.

## Personalisation and engineering
- Preserve Oliver, Amelia, Jacob and Sophie, distinct synthetic SATs/diagnostics, preferences and per-browser/profile isolated learning records. Every pupil can change modality, pacing and support midlesson. Adapt to evidence rather than fixed learning-style labels or SEND stereotypes. Same objective and suitable challenge.
- Keep the existing engine and API functional. Use reviewed bounded structured lesson/interaction events and deterministic verification; coordinate backend changes via PR and document API contract. No mock-only replacement of the real app, no credentials in source, no uncontrolled model-generated HTML/JS or unrestricted tools.
- Preserve Dot's repairs, quotas, welfare pause and separate guided/independent assessment evidence. Use existing browser-local speech where available. Live model inference remains disabled until free-plan entitlement, model terms and safety gates are verified. Clearly label authored teaching, not genuine AI conversation.
- Strict £0 additional budget, no paid services, GitHub Actions, hardware purchases, real pupil data, license acceptance or real school deployment. Jamie's Astra development allowance is not hosted inference capacity.

## Acceptance tests
- Compare all four pupils taking the same fractions lesson. Show instruction → interactive demonstration → pupil action → targeted correction → another attempt → distinct independent check.
- Switch presentation and pace midlesson, retain activity state and pupil progress, resume after refresh, switch profiles without leaking state.
- Test correct/incorrect/invalid activity events, feedback, independent assessment integrity, welfare pause, existing API regression and all timetable routes. Exercise actual browser on mobile viewport and keyboard, not just source or mocked tests. Record exact tests passed/failed, screenshots where available, and remaining limitations. Do not claim untested browser behavior.
- Submit a PR against development/national-engine with exact commit, diff, test evidence and clear instructions. Do not overwrite production or collaborator work. Coordinate integration and independent checks with Dot.

## Deployment
Use the existing authenticated ClipMine Cloudflare direct bridge only. See [Jamie deployment workflow](JAMIE-DEPLOYMENT.md). Do not request or copy account-wide credentials, access tokens or secrets. A committed PR is not proof of a live release. Verify exact /healthz revision, four profiles, interactive lesson and no paid activation after release. Document the final outcome in the canonical shared log and technical handover.

## Deliverable
A working integrated prototype, not another concept document. The investor should feel they are being taught by an intelligent private tutor. Implement as far as existing authorised access permits; record blockers and precise next actions rather than inventing success.
