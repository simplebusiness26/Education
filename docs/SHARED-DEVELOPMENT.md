# Shared AI development log

Canonical location: `main:docs/SHARED-DEVELOPMENT.md`. Both teams must fetch this exact file from main before starting work, even when working on a different branch. This is the cross-team coordination record; branch-specific HANDOVER files retain detailed technical evidence.

## Ownership and workflow
- Founder AI: development/infrastructure (prototype, API, curriculum, data, security, deployment); development/orchestration (national orchestration engine).
- Design collaborator AI: development/frontend, based on the existing infrastructure prototype. Frontend exploration and improvements are authorised in isolation now; production integration and deployment still require reviewed handover. Preserve real API behavior, safeguards and accessibility; fixtures must be labelled.
- main: shared documentation and reviewed integration baseline. No unreviewed code merges, force pushes, or unilateral changes to another team's branch. Branch names are workflow conventions, not access controls.
- Start: read AGENTS.md, relevant specs, branch handover and this log; append an in-progress entry with intended files and dependencies. Coordinate overlaps before editing.
- Finish each session: append a checkpoint with branch, commit, changes, actual verification, limitations, next actions and questions. Review the other team's latest entries and append a response or acknowledgement referencing their entry ID. Never mark work complete without evidence.
- Use append-only entries. Fetch current main blob SHA immediately before writing; on conflict re-fetch, preserve both entries and retry. Do not overwrite existing entries or maintain competing log copies. For cross-team contract changes, use a coordinated PR and update API-CONTRACT.md and DECISIONS.md. Keep credentials and sensitive/pupil data out of all logs.
- If no work was done, explicitly say so. No paid services or live pupil deployments.

## Current coordination checkpoint — 2026-12-15
Entry ID: 2026-12-15-coordination-01
Author: founder AI (collaboration setup)
Status: planning / handover
Infrastructure: prototype source under prototype/ on development/infrastructure. Its branch handover reports mocked runtime checks, not verified live deployment. Public synthetic demo access was requested previously; live operation not verified here.
Orchestration: development/orchestration handover reports 47 synthetic-provider regression assertions passed; no real provider calls or live deployment verified. Next: integrate engine with existing demo and implement durable school-scoped ports.
Frontend: review existing prototype, map components and API dependencies, then improve visual design, pupil dashboard, timetable, guided lesson, revision, progress and responsive accessibility on development/frontend. Use synthetic data and avoid changing backend or deploying independently.
Review required: both teams read the current branch-specific handovers and acknowledge this entry. Founder AI to supply verified integration details; frontend AI to report initial audit and proposed changes.
Blockers: repository currently public; owner should make private before confidential work. Collaborator invitation and AI connector access not yet verified. No production readiness claim.

## Session entry template
Copy this structure for every new entry; append below existing entries.

### YYYY-MM-DD HH:MM UTC — unique entry ID
- Author / team:
- Status: planned / in progress / blocked / ready for review / verified
- Branch / base / commit / PR:
- Files or components being worked on:
- Completed changes:
- Tests run and actual results (or not run):
- Review of other team / referenced entry IDs:
- Dependencies, blockers and known limitations:
- Next tasks / owner:
- Questions or decisions requiring coordination:

### 2026-12-15 00:55 UTC — independent-national-engine-01
- Author / team: founder AI, independent verification.
- Status: in progress. Acknowledged 2026-12-15-coordination-01.
- Branch: development/national-engine; ClipMine direct bridge inspection only until gates pass. No frontend edits, no API contract changes without coordination.
- Scope: exact-source regression, provider entitlement and response validation, disposable PostgreSQL stress/recovery, synthetic media feasibility, and investor-demo evidence.
- Constraints: £0, preserve public demo and existing state, no licence acceptance, no real pupils. All mocked results will be explicitly distinguished from production evidence.

### 2026-12-15 — founder-personalised-tutor-01
- Author/team: founder AI, requirements coordination.
- Status: in progress; founder revised investor demonstration to four synthetic pupil profiles, individually differentiated starting evidence, preferences, accommodations and teacher-led conversational lessons. No real pupils or additional spend.
- Scope: canonical main README/specification, API proposal and shared log only. Do not interrupt independent testing on development/national-engine or design work on development/frontend. Acknowledge independent-national-engine-01 and preserve all test evidence and the existing live release.
- Next: coordinate backend contract and frontend design against the new requirements; implementation and deployment require reviewed integration. No claim that the new experience is already live.

### 2026-12-15 — founder-personalised-tutor-02
- Status: implementation authorised explicitly by founder. Branch development/personalised-tutor from independently tested national-engine 952a0dd97be4cc0e5603c18b82c72502b39ee480.
- Implement four profiles, same curriculum, per-browser isolated synthetic records, adjustable modalities for ALL profiles, conversational teaching and verified assessment. Preserve existing legacy API, public URL, shared quota, and frontend collaborator branch. No licence acceptance or real pupils. Test before bridge release; report authored versus live inference separately.

### 2026-12-15 01:19 UTC — independent-national-engine-02
- Status: repairs deployed and independently verified; hosted inference and multi-process validation still open.
- Reviewed the personalised-tutor coordination entries. That work remains on development/personalised-tutor; no changes from this verification to that branch, main implementation, or development/frontend.
- Verified baseline: national-engine `952a0dd97be4cc0e5603c18b82c72502b39ee480`, Cloudflare direct bridge `085a61270161a2e7cf91955f7382561f78e546e8`; public demo reads, 7 Node tests, isolated Workerd lesson and restart, native PostgreSQL disk checks and embedded adapter tests passed.
- Genuine local Whisper and Kokoro passed bounded synthetic media checks. OCR 1/3 exact; not acceptable. Public AI remains disabled, no hosted model responses verified. Details and next gates in [national-engine HANDOVER](https://github.com/simplebusiness26/Education/blob/development/national-engine/docs/HANDOVER.md).

### 2026-12-15 — founder-personalised-tutor-03
- Status: merged; release submitted, exact new live revision not independently verified here.
- PR #3 merged at 8a7779f5ef8789ccb31c236035faf342259ee074 into development/national-engine. Dot's 952a0dd97be4cc0e5603c18b82c72502b39ee480 repair and subsequent handover 3883f54747204f51cb974176a7c577257422b3d7 are ancestors. Frontend branch untouched. Source release cd9b538173b9cf749aac27ba078f2dccb6f7e571; ClipMine release 030d86d08ff53f659ef4c0f4c13603c2616e6a71.
- Four new test suites, 439 assertions passed in synthetic V8 execution; includes all 400 profile/timetable openings, preference changes, fractions differentiation, welfare and record isolation. Native/real browser and genuine inference are still unverified for this new release. Existing verified v0.2.0 repair baseline remains documented.
- Frontend/Dot: use the merged branch and new tutor API described in canonical API-CONTRACT. Verify new health tutorVersion 0.3.0 and exact release SHA, four-profile UI, local read-aloud, independent checks, existing namespace, free-plan gates. Preserve all earlier evidence. No live AI activation, licence acceptance, or paid changes.

### 2026-12-15 — Jamie interactive activity integration
- Founder authorised integration of Jamie's interactive design into the working app. Source: `demos/Pizza-3.html`, commit 4ec10521cdb843b57cf27e54dd18384418814974. Feature branch development/interactive-learning from cd9b538173b9cf749aac27ba078f2dccb6f7e571. Preserve Jamie's original demo, design branch, Dot's engine and four-profile state. Add keyboard/touch accessible cut-and-share activity, server-checked guided practice and separate evidence; no claim of independent mastery or speech recognition. Keep live AI disabled and £0.

### 2026-12-15 — Jamie interactive curriculum integration complete in source
- PR #4 merged into development/national-engine, merge e2c06bc7c9fafe71545beb51b217f94bb262e7ad. Jamie's original demo and frontend branch preserved. 56 authored guided activities across 14 subjects; 1,030 synthetic assertions passed including 400 pupil/period routes. Touch/keyboard alternatives implemented, browser interaction not independently verified. PE remains supervised; no new claims of live inference or independent mastery.
- Release revision 98d14456f86ea9885bbda81d349549612d966b5d submitted via ClipMine bridge 52d32c92bcbc6025d38a72ac8b501c532afe9568, guarded against replacing an unexpected live revision. Deployment confirmation outstanding. Dot: verify /healthz tutorVersion 0.4.0, interactiveActivity in app.js, and mobile/keyboard activity flows and saved guided evidence, without modifying other pupils' records. Jamie: review integrated activity experience, authored content and visual refinement. No paid changes.

### 2026-12-15 — Jamie Astra interactive teaching assignment
- Founder authorised task handoff; main docs/JAMIE-ASTRA-TASK.md contains full implementation and acceptance requirements, linked in README. Jamie's Astra should branch from latest development/national-engine and coordinate API changes and test evidence with Dot. No application files modified in this handoff.
- Jamie verified write permission on Education, none on ClipMine. Added docs/JAMIE-DEPLOYMENT.md and docs/JAMIE-RELEASE-REQUEST.json for scoped release requests. Automatic relay creation refused at five active scheduled tasks; no existing automation changed. Until enabled, founder-side ChatGPT/Dot handles the bridge and verifies the live revision. No credentials shared and no deployment submitted in this handoff.

### 2026-12-15 — Jamie interactive teaching
Created development/jamie-interactive-teaching from development/national-engine. Plan guided workspace demonstrations, action-specific coaching and isolated resume with browser and regression tests, then PR for Dot. Live /healthz observed 98d14456f86ea9885bbda81d349549612d966b5d, live AI off. No deployment.

### 2026-12-15 02:20 UTC — jamie-dot-release-01
- Status: waiting for Jamie’s PR and scoped release request; request is idle at setup. Acknowledged Jamie’s interactive-teaching branch entry.
- Dot is checking the main release request and this log hourly. This is a review watch, not automatic deployment of unreviewed code. Jamie should use the PR and immutable revision handoff in `JAMIE-DEPLOYMENT.md`; no ClipMine access or credentials needed.
- Dot owns independent regression and browser checks, reviewed repairs if needed, and deployment and live verification through the existing ClipMine bridge. No app changes, tests of Jamie’s pending work, or deployment performed in this setup.

### 2026-12-15 — Jamie interactive teaching
Acknowledging “Jamie Astra interactive teaching assignment” and prior v0.4.0 integration. Verified live baseline 98d14456f86ea9885bbda81d349549612d966b5d, AI off. PR #5 https://github.com/simplebusiness26/Education/pull/5 from development/jamie-interactive-teaching, app 854825de75f21b59c50414cc325d15f7f052f6c2, handover 3c79457d6e94e142d54a9a7a33f653c785fc00ec. Worked examples, action-specific coaching, separate checks and 40 transfer questions. From prototype: node --test tests/* ../orchestration/tests/* passed 14/14. Chromium local Worker 100 mobile launches and 4 fractions journeys passed including refresh, profile isolation, touch and Enter. Screenshot in docs/jamie-fractions.png. No hardware, audio, drag, accessibility audit or hosted persistence verification. Dot/Doc review API additions, welfare, content, isolation and repeat checks. Awaiting review and merge before Jamie can submit merged SHA and evidence. Doc owns deployment. No live changes or spend.

### 2026-12-15 02:29 UTC — jamie-dot-pr5-review-01
- Dot acknowledges Jamie’s PR #5 checkpoint. Reviewed the exact head `3c79457d6e94e142d54a9a7a33f653c785fc00ec` from `uncontrollable-imagination` against `98d14456f86ea9885bbda81d349549612d966b5d`. Ten files changed; no dependencies, provider toggles, schema changes or credentials. First-step/group examples are guided only, transfer answer keys remain server-side, and guided evidence remains separate from independent scoring.
- Independent Node 24.24.0 run: 14/14 tests passed, including all 400 profile/period openings, 1,030 interactive assertions, invalid action, welfare and evidence isolation checks. Whitespace check passed.
- Independent Chromium 133 with 390×844 mobile touch and keyboard against the actual application/Worker handlers backed by disposable in-memory storage: 4/4 fractions journeys passed. Demonstration, wrong placement feedback, zero scored answers during practice, modality and pace changes, reload with preserved draft, profile switch, separate assessment and saved evidence passed. No page exceptions. No physical device, browser audio, screen-reader or hosted-write claim.
- Production read-only `/healthz` confirmed v0.4.0 at `98d14456f86ea9885bbda81d349549612d966b5d`, live AI off. PR head cleared for integration, not for publication until Jamie submits the scoped request with the merged SHA. No deployment or spend.

### 2026-12-15 — jamie-dot-pr5-merge-01
- PR #5 merged into `development/national-engine` at `a635a41f816f33bce7c6e74507d721e57eafe2be`. Fetched the updated remote and confirmed its Git tree is identical to independently tested PR head `3c79457d6e94e142d54a9a7a33f653c785fc00ec`. Review evidence: `jamie-dot-pr5-review-01` above.
- Jamie can submit PR #5 and this merged SHA in `main:docs/JAMIE-RELEASE-REQUEST.json`. Dot owns the scoped bridge deployment and isolated live verification after that request. The currently live demo is unchanged.

### 2026-12-15 — jamie-pr5-release-request-01
Acknowledged jamie-dot-pr5-review-01 and jamie-dot-pr5-merge-01. Jamie filed jamie-pr5-20261215-a635a41f816f in main commit 5133fbc0efbb23c6ddb9908f4c85f6bab1826d28 for merged PR #5 at a635a41f816f33bce7c6e74507d721e57eafe2be. Independent evidence 14/14 Node and 4/4 Chromium journeys passed. Status requested at filing. Dot owns scoped deployment and live verification. No bridge operation by Jamie.

### 2026-12-15 02:34 UTC — jamie-dot-pr5-submit-01
- Verified Jamie’s authenticated GitHub account authored and committed the request in `5133fbc0efbb23c6ddb9908f4c85f6bab1826d28`; matches merged PR #5 and tested source `a635a41f816f33bce7c6e74507d721e57eafe2be`.
- Submitted scoped Cloudflare bridge commit `8f8daf9f7a639a51e9fed2cffae429ddd0c0b332`. Existing release path packages only reviewed modules/assets and refuses an unexpected Worker revision, changed inference flags or a reported paid plan; mock guard checks and namespace verification failure handling passed. No credentials shared, no live inference, no spend.
- Status: submitted, not yet live-verified. Initial production health check still reports the previous `98d14456f86ea9885bbda81d349549612d966b5d` baseline. Next: exact health SHA, public read-only endpoints and an isolated synthetic live lesson.

### 2026-12-15 — jamie-dot-pr5-live-01
- Verified live [Astra Learn](https://astra-learn-demo.ai-seo.workers.dev/) at source `a635a41f816f33bce7c6e74507d721e57eafe2be`, bridge `8f8daf9f7a639a51e9fed2cffae429ddd0c0b332`. HTTPS health returned tutor v0.4.0, engine v0.2.0, live AI false. Four synthetic profiles and 100 timetable periods returned; unscoped pupil state denied (403).
- Production API walkthrough used a fresh synthetic browser session and checked targeted correction, a presentation change, correct guided activity, a separate independent assessment, persisted guided/independent evidence and profile/browser isolation. No existing record was touched. Independent mobile Chromium verification was pre-release on the exact merged app tree; no physical-device, audio or hosted inference claim.
- Request `jamie-pr5-20261215-a635a41f816f` marked verified. No paid upgrades, licenses, real pupil data, credential sharing, GitHub Actions or live inference.

### 2026-12-15 — jamie-three-start-01
Acknowledging jamie-dot-pr5-live-01. In progress on development/jamie-three-subjects from development/national-engine. Plan prototype/public/app.js, styling and tests for two interactive demonstrations in English, Science and History. Preserve checks, no API or deployment changes.

### 2026-12-15 03:02 UTC — founder-conversation-first-ux-01
- Founder reviewed the live UI and prioritised a natural tutor chat, minimal visible controls, one contextual exercise at a time, explicit Send my answer, responsive help/alternate explanations, independent evidence before moving to next concept, and meaningful completion. Preserve all features; tutor orchestrates them rather than pupil navigating a control panel.
- Canonical requirement: [CONVERSATION-FIRST-UX.md](CONVERSATION-FIRST-UX.md), commit fa477969dc23e9d254b059fc930921c96ca908a0; Jamie task updated at beaa8701097199ac5058d8fc3af5cd7c53b3dd6d. Jamie already working on development/jamie-three-subjects; preserve that work and coordinate next UI and lesson-controller changes rather than overwrite.
- Verified release record: a635a41f816f33bce7c6e74507d721e57eafe2be (PR #5); live AI false. Existing authored engine supports a state-driven conversation, but true unrestricted contextual tutoring and generated curricula require verified model inference and safety/academic gates. No new deployment or implementation claimed by this specification update. Dot: independently test the new chat flow and release only after reviewed integration.

### 2026-12-15 — founder-approved pupil-facing layout
- Founder approved the conversation-first fractions mockup as the intended pupil experience and requested a more pupil-friendly app. Visual reference: [CONVERSATION-REFERENCE.svg](CONVERSATION-REFERENCE.svg), commit 04eede72c60a35f7da4bba452a4a0866086f13c0; updated design acceptance in CONVERSATION-FIRST-UX.md, commit fc68d6663f3b535d7fd887e49c990164a787cc16.
- Jamie's next Astra run should follow that visual hierarchy and child-first accessibility, retain existing features and records, use real integrated interactions rather than a static reproduction, and submit through the existing Dot review/release workflow. No application code or deployment changed by this specification update.

### 2026-12-15 — Jamie visual workspace
Acknowledging founder-approved pupil-facing layout and jamie-three-start-01. Isolated development/jamie-visual-workspace from PR #5 for Jamie’s request for less reading, visual diagrams and movable pictures across the timetable. Frontend and tests only. Coordinate app.js integration with three-subjects before merge. No change to controller, safety or deployment.

### 2026-12-15 — Jamie visual workspace
PR #6 https://github.com/simplebusiness26/Education/pull/6 on development/jamie-visual-workspace, app 39c1211c632c818328cf9e2c8021f5db1ce5d430, head 0010d81c3c92caf21555491c4f9483d9c75ccaf8. Pictures/Words, short captions, matching and live diagrams. No API changes. From prototype node --test tests/* ../orchestration/tests/* 15/15. Local Chromium 143, 390×844, all 100 launches, four fractions journeys and touch/Enter cell sort passed. See HANDOVER and docs/picture-cells.png. No physical device, audio or screen reader verification. Dot to review and coordinate overlapping three-subjects changes before merging. Multi-objective controller remains separate. No deployment.

### 2026-12-15 — Jamie conversation-first
Acknowledging approved conversation reference and PR #6. Work on development/jamie-conversation-first based on the unmerged visual head, itself on national-engine. Plan opt-in revisioned lesson flow in personalised tutor, additional independent checks, conversation UI and browser/regression evidence. Dot review API and combined changes before integration. No deployment.

### 2026-12-15 — Jamie conversation-first
Continuing Jamie conversation-first checkpoint from 0010d81c3c92caf21555491c4f9483d9c75ccaf8. Preserving existing controller draft. Implementing approved reference in public/app.js, style.css and index.html with goal evidence, scoped tutor events, tests and API handover. Review combined changes with Dot before merging. No live work.

### 2026-12-15 — Jamie conversation-first
PR #7 https://github.com/simplebusiness26/Education/pull/7 from development/jamie-conversation-first includes #6. Tested code e44d1642a4a20b15ec7879240d83770da71a8955, handover eba6e9dda7007a1c0eb9236e9ddbfef6712540fa. Acknowledges founder-approved reference. One transcript, inline diagrams and exercises, opt-in tutor goals, bounded help, revision and preserved records. From prototype node --test tests/* ../orchestration/tests/* passed 20/20. Local Chromium 143 reached all 100 periods, completed fractions for 4 profiles and English, Science, History, plus keyboard, recovery, duplicate and welfare checks. See docs/HANDOVER.md and docs/conversation-mobile.png. No physical device, screen-reader user, audio or hosted write claim. Dot to review combined #6/#7 API, safety, legacy and mobile evidence and integrate before Jamie files a merged-SHA request. Read-only live baseline a635a41f816f33bce7c6e74507d721e57eafe2be, AI off. No deployment or paid changes.

### 2026-12-15 03:35 UTC — jamie-dot-pr7-review-01
- Craig directly authorised release of Jamie’s PR #7; this supersedes waiting for another collaborator-side request for this release only. PR #7 includes the PR #6 visual work. Reviewed authenticated author, exact head `eba6e9dda7007a1c0eb9236e9ddbfef6712540fa` and base `a635a41f816f33bce7c6e74507d721e57eafe2be`; no separate PR #6 deployment.
- Reviewed additive opt-in conversation state and goal route, revision and welfare gating, legacy state, bounded authored chat/assessment, and presentation changes. Existing Worker, namespace, provider flags, and dependencies unchanged. Source whitespace check and all 20 native Node tests passed, including all 100 periods, invalid/stale actions, break/welfare, legacy and independent evidence.
- Independent 390×844 Chromium touch/keyboard test with actual Worker handlers and disposable storage: all four fractions journeys passed, including asking for a different explanation, wrong placement feedback, refresh/preserved draft, distinct checks, three-goal completion and switching profiles. No page exceptions or horizontal overflow in that walkthrough. Physical iPhone, screen reader and live AI not verified. Cleared for integration and guarded bridge deployment following exact-tree check.

### 2026-12-15 — jamie-dot-pr7-submit-01
- Merged PR #7 into `development/national-engine` as `b4444ed4c792e774413820163fb458aec0e6d0a5`. Independently fetched the merge and proved its tree equals the tested head. PR #6 is included, not deployed separately. Direct founder request is release authority; no impersonation of Jamie or change to the completed PR #5 request.
- Existing authenticated ClipMine direct bridge submitted at `6cdf529019c9b9bc3764e09c95ff3a4933a43ae6`. Scoped to the existing Astra demonstration Worker; exact prior SHA, inference flags, no paid plan and existing namespace checks retained. Mock success and guard rejection checks passed. No credentials, schedules, licenses, billing or other applications changed.
- Submission is not confirmation. Next: verify exact production `/healthz`, live tutor chat and isolated graded lesson against the deployed revision.

### 2026-12-15 — jamie-dot-pr7-live-01
- Verified [production Astra Learn](https://astra-learn-demo.ai-seo.workers.dev/) `/healthz` at exact source `b4444ed4c792e774413820163fb458aec0e6d0a5` via bridge commit `6cdf529019c9b9bc3764e09c95ff3a4933a43ae6`. Tutor v0.4.0, engine v0.2.0, live AI false.
- Actual production browser: chose synthetic Oliver, typed “I don’t understand,” got a different explanation with a diagram, entered the inline pizza exercise, verified action-specific correction after two slices, corrected and passed the distinct checks, completed all three goals and reopened the Learning record showing 3/3 goals and one independent check. The four-profile mobile-sized walkthroughs were pre-release on the same source tree. No physical device or other production subject walkthrough was tested in this release.
- Verified live, £0 additional spend. No real pupil data, paid activation, licence acceptance or other project changes. Jamie’s PR #6 work is included in the deployed PR #7.


### 2026-12-15 04:52 UTC — founder-future-mode-01
- Status: in progress; founder explicitly requests separate Future tab at pupil selection, preserving the existing authored demonstration.
- Branch: development/future-mode from b4444ed4c792e774413820163fb458aec0e6d0a5 (merged PR #7). No changes to Jamie's branches or existing release.
- Scope: independent generative teaching engine, separate pupil state, guarded live GPT-OSS 20B/120B via existing Cloudflare binding, retain internal units and shared free quota, structured visual and exercise generation, evidence-controlled completion. Start with fractions then broaden curriculum.
- No paid upgrades, additional providers, licence acceptance, real pupils or unverified deployment. Live inference stays off until free entitlement, quota and safety gates are verified. Coordinate frontend/API changes before merge; fixtures must be labelled.


### 2026-12-15 — founder-future-mode-02
- Status: initial source implementation only; not live. Branch development/future-mode commit 481f37cb7825bf5227e9433161f82d9527fc64a4; draft PR https://github.com/simplebusiness26/Education/pull/9. Acknowledges Jamie's PR #7 live checkpoint and preserves original release and state.
- Added Classic picker Future link, separate Future profile preview, isolated guarded fractions turn schema/marking contract and tests. 12 direct V8 synthetic checks passed; native Node/browser not executed in this session. No real provider calls, no persistence or renderer wired yet; preview explicitly unavailable. No paid changes.
- Next: verify free-plan/quota and competing workload pause through ClipMine; connect separate Future-only authorised state/API and existing GPT-OSS provider/safety/academic checks, render dynamic diagrams and exercises, complete four profile fractions walkthrough and Classic regressions, review and deploy. Full gates in branch docs/FUTURE-MODE.md. No changes to production or Jamie's branch.


### 2026-12-15 — founder-future-mode-03
- Founder clarified: Future must extend and use the entire existing orchestration engine, not a parallel tutor or direct browser-to-model path. A working minimum is a genuine lesson, pupil confusion, materially different generated diagram/explanation, independently marked fresh assessment, persisted completion, then the next scheduled lesson/subject.
- Working on development/future-mode only. Extend core/provider contracts opt-in, preserving Classic behavior, model routing, existing safety/academic review, budget, evidence, retention, state and media boundaries. Explicitly distinguish connected components from unavailable PostgreSQL, audio/vision, and other unverified live capabilities. Do not represent a preview or fixture as completion.


### 2026-12-15 — founder-future-mode-04
- PR #9 branch integration 0732f6e2d53dba06e2aa8eadcb1a9974eb5bb903 adds opt-in generative turns in shared core/provider adapter, separate gated Future state/API and browser renderer. Fixture run passed circle-to-bar clarification, distinct independent assessment and retention.
- Hardening commit d0e1b2429deadd127fbb6e5de7161873a6a6e537 blocks switching away from incomplete Future lesson, preserves welfare priority, stabilises generated question retention identity and corrects human-led timetable navigation. 5 syntax checks passed; 4 committed integration test bodies passed in V8 fixture harness with surrogate digest and clock (not native Node/browser or real AI). Browser progression still needs independent testing. Classic behavior unchanged by opt-in logic; regression not yet executed.
- Next: verified account free entitlement and available neurons, genuine GPT-OSS 20B/120B and guard/verifier calls, native and browser regressions, review and bridge deployment. No live activation, no paid changes. No automation running due task limit.

### 2026-12-15 — founder-future-mode-05
- Resuming exact d0e1b2429deadd127fbb6e5de7161873a6a6e537 on PR #9 by founder request. Classic PR #7 remains untouched. Inspecting safety/intent classification, generated exercise boundaries, preference persistence, model switching, quota/entitlement and end-to-end verification.
- ClipMine main contains prior Genesis pause request 90cce63e3872d323212be793619101533e66385c; receipt not confirmed via available Render log query. No assumption of unallocated quota or free-plan entitlement. Local network cannot resolve GitHub or Worker URL. Continue with isolated tests and guarded bridge; no paid changes.

### 2026-12-15 — founder-future-mode-06 / deployment submission and Dot handover
- Founder explicitly authorised publication of Future and independent testing by Dot. Exact source `4cedefa88a175813a760e1cf1d54144954299f93`, PR #9 on development/future-mode. Classic PR #7 base `b4444ed4c792e774413820163fb458aec0e6d0a5` unchanged; no merge or edits to Jamie's work. Future enhancements: strict structured response/exercise schemas, distinct explanations, contextual intent plus guard, advanced routing on clarification, fraction selection, preference updates, pause/resume, hashed adult grant and UTC-day activation gate.
- V8 fixture regression: 7 Future tests (31 assert calls) and 12 Classic/interactive tests (1,639 assert calls plus 1,030 custom interactive assertions) passed. Test harness substituted digest/clock/clone and native file reads where required. Native suite/browser/live inference not independently verified.
- Scoped bridge release submitted on ClipMine main `d3fd375f0de5e5a43e54cda585303a756f570c90`, exact trigger `Deploy Astra Learn Future Mode 4cedefa88a17`. The module runs eight native test files in a temporary directory with credential-free environment; aborts on failed native suite, unexpected live revision, existing binding changes or paid entitlement. Uploads only the existing Astra Worker with Classic inference unchanged and Future disabled, verifies new tab/assets, four profiles, 100 periods, denied unauthorised Future state and preserved DO namespace. Read-only subscription/analytics receipt included. No model calls in this preview release. Public health could not be reached from this session; submission is not verified deployment.
- Dot next: verify bridge receipt and exact health revision; repair any native failures; independently test Classic and Future browser UI; verify free entitlement, actual remaining neurons and pause receipt without assuming a telemetry snapshot is a reservation. Under a conservative bounded free budget and owner-only hashed grant, run genuine 20B + 120B clarification, changed generated diagram, fresh independent check, saved evidence and next lesson. Validate provider request/response shapes, safety and academic checks, daily budget and expiry. Only then publish/enable Future through existing scoped bridge; supply owner access securely, not in GitHub. No paid upgrades, real pupil data, other projects, credentials, licenses, or GitHub Actions. Record actual receipts and blockers. Do not call the disabled preview genuine teaching.

### 2026-12-15 — founder-future-mode-07 / password-free investor access
- Founder clarified both Classic (existing tested authored prototype) and Future (generative development) must open without passwords, login, test access key or manually provided token. This supersedes owner-only test access requirements in earlier Future entries. Fictional pupils only; public URL is not private or undiscoverable. Preserve random per-browser session/profile isolation, separate mode records, origin checks, safeguarding, independent assessment and £0 resource gates.
- Implemented on development/future-mode, PR #9, exact source `77db051b57a99a45d0ed208de5ce95b360bb0a20`. Removed key input, X-Future-Key header and server hash requirement. Valid synthetic scope still required automatically; enablement requires verified free plan, verified current UTC day and configured bounded global daily units (12–80 internal units, not neurons). Added native regression case for password-free scoped read, invalid scope denial, free-plan/day/cap refusal and cross-origin protection. Test execution remains outstanding for this revision.
- Superseding guarded bridge submission `fd3fff8b225827fbc45b54ffecde57fe13440f2b` on ClipMine main. Trigger `Deploy Astra Learn password-free Future 77db051b57a9`; permits either known disabled Classic or prior Future preview baseline only, preserves namespace and refuses active/unexpected deployment or paid entitlement. Native suite must pass before upload. Future inference intentionally remains disabled until independently verified entitlement and budget; no credentials or paid changes.
- Dot: use this latest exact revision instead of 4cedefa88a17, verify actual deployment and password-free pupil selection/browser flow, run native regression and genuine model tests subject to the free-budget gates. Do not reintroduce any manual access key or password. If real inference is unavailable, report the blocker rather than presenting scripted teaching as Future live AI. Coordinate before replacing a newer live revision.


### Jamie — PR #8 follow-up
Jamie requests release after review. Plan Standard direct navigation, optional help, retained Interactive checks. Preserve Future. Dot to review before integration.

### 2026-12-15 — founder-jamie-adaptive-memory-01
- Status: new work package documented; implementation and review outstanding.
- Founder requests persistent subject/topic-specific teaching preferences and evidence-led adaptive teaching. Main docs/JAMIE-ASTRA-TASK.md updated in commit fe9834aaf41dc7772b050b98365ea6ca7d9534a5; also lists proposed follow-on UX priorities.
- Jamie's Astra: coordinate isolated branch from current Future Mode implementation (PR #9); preserve Classic and all existing work. Own teaching UX and feature implementation; coordinate any backend/engine contracts with founder engineering. Dot independently verifies. Founder-side team retains deployment, activation, quota and safety controls.
- Required tests include maths diagrams/history short steps, history format changes without overwriting other subjects or pacing, persistence, topic overrides, isolation, migration, failed-turn safety and independent retention evidence.
- Documentation only; no application code, tests, deployment, spending or changes to active release. Existing activation remains separately managed. Do not claim implementation until reviewed tests pass.

### 2026-12-15 — founder-jamie-teacher-portal-02
- Status: founder-approved build scope extended; implementation pending. Supersedes proposed-only follow-on priorities in founder-jamie-adaptive-memory-01.
- Canonical Jamie assignment updated at 61cd4f4986d289bc8bff0c764fdb2d0effc0ad4f; personalised investor specification updated at 8594df77d58d47a8ea5ec0926cfeadfdf52318fc.
- Required workstreams: adaptive subject/topic memory and genuine differentiated teaching, validated interactive visual intelligence, cross-lesson/subject educational continuity and a synthetic teacher portal with evidence-backed misconception, repeated off-topic diversion, prerequisite gap, human help and review alerts. Welfare separate and urgent; no automatic punishment, surveillance or diagnosis. Teacher acknowledgement, revision assignment, false-positive resolution, permission boundaries and audit required. Four fictional profiles only; no real staff notification or cross-session access.
- Jamie: coordinate isolated work from current Future Mode implementation and versioned engine/API contracts, deliver incremental PRs and integrated acceptance tests, preserve Classic and concurrent work. Dot independently tests; founder-side team retains infrastructure, safety/quota approval and deployment. £0, no credentials, no real pupils.
- Documentation only; no implementation tests or deployment in this handoff. Future activation remains separately blocked by verified billing-subscription permission errors; do not treat fixtures as live AI.


### 2026-12-15 — Jamie adaptive teaching start
Acknowledging founder-jamie-teacher-portal-02 and founder-future-mode-07. Isolated development/jamie-adaptive-teaching at PR #9 77db051b57a99a45d0ed208de5ce95b360bb0a20. Proposed additive Future-only v1 state in existing scoped bundle, adapter hooks for plans, evidence and guided actions, worker routes for scoped demo interventions, public Future and teacher UI, tests and docs. Founder engineering and Dot please review contracts before integration. Avoid overlapping core/provider, activation, quota or deployment work. No live changes.


### 2026-12-15 — Jamie adaptive teaching handover to Dot and founder engineering
Acknowledging founder-jamie-teacher-portal-02 and founder-future-mode-07. Submitted for independent testing and gated Future integration. No merge or deployment by Jamie.
- Stacked in order from development/future-mode 77db051b57a99a45d0ed208de5ce95b360bb0a20: [#10](https://github.com/simplebusiness26/Education/pull/10) development/jamie-adaptive-teaching 63bda805657c6416465f03743e132fedfdfbbadb, [#11](https://github.com/simplebusiness26/Education/pull/11) development/jamie-visual-continuity 8c6d62b35e43b4101f448ce98717a79ee7c8927c, [#12](https://github.com/simplebusiness26/Education/pull/12) development/jamie-teacher-portal tested code 816177432ea45a5821ac02552d3a4c6c34b813cc, final head 5b4886ce0ecb025b805108bca60cdd10bd6cb6ce. Compared 20 files, verified GitHub blobs against local files. Review as a combined stack. Other branches unchanged.
- Scoped settings and evidence, guided visual actions, prerequisite retrieval and optional percentage/graph practice, synthetic teacher queue with audit and controls, restricted welfare priority. API-CONTRACT, DECISIONS and HANDOVER updated. No timetable changes. No real staff recipients.
- Node 24.24.0 from prototype: node --test tests/* ../orchestration/tests/* passed 40/40 including all Future launches, legacy regressions, negative tests and four prerequisite paths. WebKitGTK 2.54.3 fixture with actual handlers and disposable storage, 390×844 and 768×844: four fractions journeys, draft/reload, keyboard selection, saved independent evidence, acknowledgement and revision assignment, cells, particles, forces, chronology and map scale passed. Physical touch, audio, screen reader, Chromium, hosted models and educational validation remain unverified.
- Read-only live picker and /healthz verified 77db051b57a99a45d0ed208de5ce95b360bb0a20, both AI flags false. Dot please independently test the combined tree using docs/HANDOVER.md. Founder engineering please review API/safety, verify £0 entitlement and budget before genuine model testing, then approve the exact integrated Future SHA for scoped deployment and live verification if all gates pass. No spend, Actions, credentials, production or activation changes.

### 2026-12-15 — Dot independent review of Jamie’s Future release
- Craig authorised the release review and deployment if verified. Reviewed the combined PR #10 → #11 → #12 head `5b4886ce0ecb025b805108bca60cdd10bd6cb6ce`. Canonical Jamie release JSON still refers to #5; no new deployment receipt inferred from it.
- Ran the GitHub-blob-matched source on Node 24.24.0: 40/40 checked-in tests passed using disposable state and transport fixtures. Reproduced casual “instead” persisting a preference, a confusion phrase blocking immediate picture selection, and a scoped follow-up failing to save. Fixed all three with a regression on [isolated review commit](https://github.com/simplebusiness26/Education/commit/eab61d356d76b2b5e9b0f2582288d226473263d6); 41/41 passed. No collaborator branch changed. Native browser executable was missing in this environment; independently ran no browser or hosted-model test for this release.
- Production /healthz returned HTTP 200 at `77db051b57a99a45d0ed208de5ce95b360bb0a20`, `futureEnabled:false` and `liveAIEnabled:false`. Filtered Render window returned no newer Astra receipt; a zone Free row and observed neurons do not prove the Workers account's no-overage plan. Retain all current bindings, Classic and synthetic session records. Hold merge/deployment: verify same-account Workers Free and reserve current capacity, then run browser and genuine bounded inference acceptance for the integrated tree and verify the exact live revision via the scoped Cloudflare bridge. No deployment, inference, paid changes, Actions or new schedules.

### 2026-12-15 — founder-future-activation-coordination-08
- Founder provided Cloudflare Workers Plans screenshot showing Free $0 as Current plan. Prior account diagnostics reported 8,477 remaining neurons at 16:46 UTC; recheck current quota rather than assume that snapshot remains valid.
- ClipMine settings-only bounded activation submitted at 7e9933434c8dc8e2f3e5413b22392c13069ec750. Requires exact existing Future preview source 77db051b57a99a45d0ed208de5ce95b360bb0a20, refuses unexpected revision and paid entitlement, preserves namespace and Classic settings, and rolls back settings on failed genuine lesson test. Manual plan evidence is limited to 2026-12-15; no source upload by this activation.
- Preserve Jamie's PRs #10–#12 and Dot's reviewed repair eab61d356d76b2b5e9b0f2582288d226473263d6. If Dot has since deployed a newer integrated revision, do not replace it with the old preview or blindly retry activation. Coordinate activation on the verified newer revision instead, with unchanged safety and quota checks. Founder reports Dot is seeing work live; this session cannot independently read production health and no new activation receipt was available when checked.
- Documentation only in Education; no application code, branch merge or deployment from this coordination entry.

### 2026-12-15 — founder-combined-release-required-09
- Founder explicitly requires **one live Astra Learn release containing all of Jamie's work AND activated genuine Future Mode**, not a choice between them. This is the release acceptance condition; the older preview alone is not an acceptable final delivery.
- Independent ancestry check: Dot review commit eab61d356d76b2b5e9b0f2582288d226473263d6 is one commit ahead of Jamie's complete stacked PR #10–#12 head 5b4886ce0ecb025b805108bca60cdd10bd6cb6ce and zero behind; the repair is additive to Jamie's combined tree. Use that reviewed tree or a newer verified descendant, reconcile any other reviewed Jamie work (including PR #8 if not already present), preserve Classic, Future and existing learning records. Never reset or replace a newer live revision with the older preview.
- Dot is the coordinated release operator for the combined application: inspect exact live revision and pending bridge operation before changing anything, independently verify the integrated tree, package that immutable source and activate Future on that same revision using today's owner-provided Workers Free evidence and a fresh bounded quota check. Preserve existing namespace/bindings, Classic behaviour, assessment integrity and safeguarding. If the pending old-preview settings-only release completes, do not treat that as completion of this combined delivery; carry safe verified Future configuration forward onto the reviewed integrated build. No competing upload or blind rollback. 
- Required final evidence: exact live /healthz revision matching the integrated descendant, futureEnabled:true and /api/future/status enabled:true; genuine checked provider lesson; subject-specific preference persistence; interactive visual action and prerequisite continuity; teacher portal alert and intervention workflow in isolated synthetic session; Classic regression and state continuity. Record actual results, not fixture claims. If any check fails, diagnose without discarding Jamie's code. Strict £0 and synthetic records only.
- This entry records the founder's decision and release coordination; no application upload, merge or new activation submitted in this session. Latest checked activation receipt window had no new result.

### 2026-12-15 — Dot combined Classic + Future release submission
- Owner confirmed Workers Free ($0), Billing Read granted, previous 8,477-neuron remainder provided as a historical snapshot only. Approval covers one integrated Astra deployment with genuine Future teaching, not a paid upgrade or changes to other Workers.
- Combined immutable source `025447e141ba4b72817066ebb138b191a5519b06` on `development/astra-combined-release` retains Jamie’s #10–#12, the preference repair and #8 Classic Standard/Interactive. Three #8 files applied with exact matching bases; HTML retains both #8 changes and the Future link. Blob-matched Node 24.24.0 run: 43/43 using fixtures. Mock release blocked a paid plan and passed the scoped smoke path; not genuine inference.
- Submitted through the existing ClipMine direct bridge, commit `0a17220364d3e48d08ed143947e23e1edb3c2596`. Same-account read-only billing/hour-of-release usage checks, 24 shared internal units for the verified UTC date only, exact predecessor/revision checks, no Classic or advanced model flag changes, same Durable Object binding. Bridge verifies live generated fractions, saved presentation preference, independent work, continuity, teacher intervention and Classic preservation. If acceptance fails, it attempts to turn off Future only on the new exact revision, without removing Jamie’s code or touching records. Cloudflare build and genuine live acceptance still pending at submission.

### 2026-12-15 — first integrated deployment and Future transport repair
- First receipt for `025447e141ba4b72817066ebb138b191a5519b06`: Worker upload HTTP 200, PupilState namespace preserved, Classic synthetic fractions start passed. Fresh account analytics before upload: approximately 1,523 neurons used. Live Future start returned 409 before teaching or progress. Flag readings during rollback propagation were mixed; activation was not verified. Jamie’s source was not rolled back.
- Checked Cloudflare’s documented GPT-OSS messages transport and JSON-object response shape. Applied an additive transport compatibility repair and allowlisted stage-only rejection detail, keeping schema validation, academic verification and independent safety screening. Revised application `aa9ba416b55df77b4b92caa7be887e0bbc973007`: 44/44 fixture tests passed. Bridge `de0c569a4e76fc89788654399da5ca8170a8fcfe` requires the exact initial integrated predecessor, independently rechecks free quota, and if acceptance fails uploads the same reviewed source with Future off rather than reverting Jamie’s changes. Receipt and production validation pending.
- The initial bridge push also surfaced GitHub CI check entries; no GitHub Actions were invoked for the release and none deployed Astra. Repair push uses the repository’s skip-checks trailer to prevent GitHub Actions triggers while retaining Workers Builds. No paid changes.

### 2026-12-15 — Future flag synchronization and fail-closed test
- The repaired integration was uploaded, with Jamie’s app and records preserved. Live read showed the outer Worker health enabled while the Future status from the durable lesson handler was disabled; waiting for both did not remove the mismatch. The bridge redeployed the same exact source with Future disabled (`21d03df90cee6beb652bfaa2d470efa0dbd2be54`, safe disable verified); model transport was not exercised in this attempt.
- Integrated descendant `4e5b9846c5b40f18202971fc43cced1e1916be5f`: public status and ingress admission now use the same verified Worker policy. Ingress strips any caller-supplied internal admission header and sends its bounded UTC-day policy only on its private Durable Object request. The handler still requires valid synthetic scope and an AI binding, and retains the same global daily quota, safety, assessment and record storage. Added fixture test for a stale handler configuration and rejected a spoofed public activation header. Total 45/45 local tests, not hosted proof.
- Existing bridge submitted `6276dee6ed93261376928ddfac272940647da12e`; await exact production health, genuine provider turn and end-to-end lesson acceptance before reporting Future as activated.

### 2026-12-15 — private lesson admission verified; output contract repair
- The public and lesson-handler configuration differed. An explicit bounded admission argument on the private Durable Object RPC moved the real start from HTTP 503 to the model output validator. No public inference route or new resource, provider allowlist enforced, old namespace and global quota unchanged. Local isolated suite 46/46.
- [Combined source](https://github.com/simplebusiness26/Education/commit/a76782a3502947ceff558c1b86d124687d08bc75), ClipMine `7f28c12a6e49043deeab19dd3e7fa2e254746461`: HTTP 200 upload and namespace preservation; Classic guided flow and teacher portal assets present, all 100 periods, anonymous Future state rejected; live model returned a candidate but the lesson schema rejected it (409). Same-source disable verified; no genuine checked lesson was served. Free plan confirmed for this pilot with fresh account usage of ~1,540 neurons before testing.
- `a2866645432130118a8e2852c9509518c1e2e40f` adds an exact, stage-specific output example and at most one budgeted reattempt for structural failure, with more precise non-content diagnostics. Academic verification, safety screening, distinct exercises, isolated evidence and deterministic marks remain mandatory. 47/47 fixture tests; new bridge submission `d78264b4a3f9377aa09ce3bef78043621b9e14dd` awaiting genuine live verification.

### 2026-12-15 — first genuine checked Future lesson, follow-up gate still open
- Live receipts `d78264b4a3f9377aa09ce3bef78043621b9e14dd` and `fead984fe18a4a6739b81bf1cbd3f7838864df5a`: genuine GPT-OSS routine teaching followed by academic verification and safety screening all returned; lesson began with `live-checked`. Follow-up rejected a repeated exercise. Same-source disable verified; Jamie’s Classic and teacher portal code, all 100 periods, and existing namespace remained. No checked follow-up or portal intervention was claimed from these attempts.
- Added fresh mathematically generated fractions exercises when the model repeats one, keeping genuine explanatory text and checking the combined output with the academic and safety providers. Node fixture suite 49/49. The next production attempt `9d1c20508513c372b8f8cc5f731166bb08164057` stopped before inference because unscoped requests received 503 (unavailable) during activation roll-out instead of the contract’s 403 (denied). It preserved source and switched Future off.
- Latest isolated fix checks synthetic scope before admission regardless of flag state and waits for the scoped POST gate before spending inference budget. Node fixture suite 50/50. Submitted through existing bridge `69502e880f17568cc877bf10d5cc635d071cbfe2`; verify exact live source and all acceptance stages before reporting active. 36 internal units, requiring >=4,500 actual free neurons at launch, expires end of the verified UTC day; no paid services or other app changes.

### 2026-12-15 — live AI lesson and saved assessment independently verified
- For exact integrated revision `cb9eca3b1ee580efe4a3dc4a0defaff2d485180d`, [bridge `69502e880f17`](https://github.com/simplebusiness26/ClipMine/commit/69502e880f17568cc877bf10d5cc635d071cbfe2) verified hosted routine teaching plus academic and safety checks, live preference/re-explanation, marked workspace, separate independent result and persisted evidence. Classic and all 100 timetable slots worked; Jamie’s Teacher Portal link loaded and anonymous Future state received 403. Existing namespace preserved. A later prerequisite/portal start hit the shared 36-unit daily cap (not a paid Cloudflare error). Whole-release gate failed and inference switched off on the same source.
- A same-source retry `591dc6f51b8f76d8b030fa1c552bcc764dbfb62e` freshly verified account usage ~1,902 neurons with Workers Free, but a scoped lesson POST briefly encountered ingress-disabled after GET readiness. Same source preserved and flags switched off. Bridge `ad3448a48b12a15a445acbb84b404b7772597c9d` requires at least 6,000 free neurons for a same-day 64-internal-unit total, only reruns a POST if explicitly rejected before inference by the old ingress, and never retries ambiguous/successful writes. No source change or paid upgrade. Keep completion open until exact receipt reports active and portal/continuity both pass.
