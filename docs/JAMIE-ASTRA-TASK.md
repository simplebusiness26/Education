# Jamie's Astra — interactive teaching experience
**Status: founder authorised; ready to implement.** 15 December 2026.

## Latest founder direction — 03:02 UTC, 15 December 2026
**Priority: conversation-first child UI and evidence-led lesson progression.** Read [CONVERSATION-FIRST-UX.md](CONVERSATION-FIRST-UX.md) before continuing. This supersedes any earlier layout or feature priority that conflicts with a single uncluttered tutor conversation. Preserve completed work, but integrate demonstrations into the tutor's flow rather than expose them as a dashboard. The founder wants to speak naturally to the tutor, see one activity when appropriate, submit it clearly, receive feedback, prove understanding, move to the next concept, and receive a completion result. Coordinate any lesson-controller/API changes with founder-side engineering and Dot; do not duplicate concurrent branches.

## Next coordinated work package — adaptive pedagogical memory (15 December 2026)

The founder wants Future Mode to remember how an individual pupil learns each subject and topic, start subsequent lessons with those preferences, and adapt naturally when the pupil asks for another format or pace. This is the next requested work package; do not restart the application. Jamie owns the teaching experience and associated feature implementation; founder-side engineering retains authority over engine contracts, safety, quota, review and deployment.

### Required implementation
- Base an isolated feature branch on the latest verified **development/future-mode** implementation after coordinating with founder-side engineering. Do not base this work on stale Classic-only code. PR #9 and ongoing activation work must be preserved; do not merge or deploy independently.
- Add versioned, isolated, persistent pedagogical memory with pupil-wide defaults, subject-specific overrides and optional topic-level refinements. Store presentation, pacing and scaffolding preferences separately; merge only the fields explicitly changed. Precedence: current lesson request, topic preference, subject preference, general default. Distinguish a temporary request from an explicit remembered preference; clarify ambiguity conversationally, not with mandatory forms.
- Retrieve applicable preferences before the first generated teaching turn. E.g., maths defaults to diagrams; history defaults to short steps. A request for pictures in history must not overwrite maths or erase history's short-step pacing. Support natural-language changes, combined methods, explicit scope, correction and forgetting of preferences. Preserve existing pupil progress and migrate existing global preferences as defaults without inventing historical evidence.
- Record bounded structured teaching-method evidence, including guided vs independent attempts, assistance, difficulty, objective, and subsequent spaced retrieval. Keep self-reported preference separate from observed effectiveness. Avoid unsupported causal claims, small-sample overconfidence, rigid learning-style labels and SEND stereotypes. Use cautious evidence-informed recommendations; keep access accommodations available and pupil choice respected.
- Apply the teaching plan consistently to generation, the active interactive workspace, explanation and progression. Maintain curriculum accuracy, distinct independent assessment, safety screening, deterministic marking and appropriate human-supervised activities. Do not train model weights on pupil conversations or store unrestricted raw chat. No extra model calls solely for memory when deterministic logic suffices.
- Add a minimal child-friendly way to review/change learned preferences and allow a fresh start or correction of a subject setting. No extra dashboard or buttons in the core lesson flow unless needed. Keep Classic and Future records isolated; never leak between synthetic profiles or browser sessions.
- Tests: maths pictures/history short steps; switch history to pictures and retain short pacing; return to maths unchanged; topic override; temporary vs saved change; combined format and pace; same preference on new lesson/reload; pupil isolation; existing record migration; failed/unsafe teaching turn does not commit unintended changes; independent evidence and retention vs assisted performance; full existing regression and real mobile browser walkthrough. Explicitly label fixture evidence and hosted inference separately.
- Coordinate schema/API changes with founder-side engineering, submit reviewed PR against the agreed Future integration branch, update API-CONTRACT, decisions and technical handover, and append the canonical shared log. Dot independently verifies. Use the scoped release workflow with founder-side approval of the correct Future target; no ClipMine credentials or independent deployment. Strict £0 and synthetic adult-operated demo only.

### Recommended follow-on work (proposed priorities, coordinate scope before implementation)
1. Conversation-first Future UI: teacher-led explanations, one relevant task, natural requests for help, and coherent transitions; fewer buttons and no fake AI fallback.
2. Reusable safe interactive visual primitives for other curriculum objectives (timelines, maps, scientific diagrams, graphs, manipulatives), bounded schemas, accessible alternatives and deterministic assessment rather than generated executable code.
3. Evidence-led pacing, prerequisite/knowledge-gap diagnosis, alternative explanations after confusion, and spaced revision; reuse existing engine controls rather than build competing progression.
4. Natural voice UX using available approved speech paths, text/captions and accessible fallback; hosted speech capabilities remain subject to founder-side free entitlement and terms verification.
5. Simple synthetic learning record that explains what was taught, independently understood, needs revision, and which teaching adaptations were helpful; do not present speculative diagnoses or certainty about learning efficacy.

These follow-on items are recommendations rather than permission to change settled scope or activate paid/untested infrastructure.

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
