# Instructions for all development agents

**Latest founder-approved exception for the autonomous generative teaching build:** read [docs/BUILD-PLAN.md](docs/BUILD-PLAN.md) and the latest canonical shared log. Jamie is the full-stack implementation owner of the approved A/B scope; no intermediate founder/A approvals. Dot owns final independent integrated acceptance, repair/retest and guarded release. This supersedes earlier frontend-only ownership and approval sequence for this work, not safety, budget, branch protections or synthetic-only constraints.



Read README and every file in docs before changing code. This repository is the shared truth, not individual chat histories. If specifications conflict, record the conflict in docs/DECISIONS.md and obtain founder agreement before changing a settled product requirement. Do not silently reinterpret the scope.

## Immediate milestone (founder-approved)
Read the canonical main versions of docs/PERSONALISED-TUTOR.md and docs/INVESTOR-PROTOTYPE.md first. Four synthetic Year 7 pupil profiles, full-year curriculum overview, four teaching weeks, isolated persistent progress, pupil preferences and a teacher-led conversational experience. Main's approved 2026-12-15 scope supersedes old one-pupil instructions on every branch. No simulated school, 180 accounts, load testing or commercial integrations in this milestone. Full production specifications remain future targets. This scope supersedes earlier prototype counts.

## Ownership and sequence
1. Founder + infrastructure AI own the initial functional prototype: application shell, API, data, AI routing, lesson controller, security, tests and deployment. Work on development/infrastructure; use feature branches when needed.
2. Design collaborator + their AI now own isolated exploration and visual design, interaction design, accessibility presentation and frontend improvements on development/frontend. They may improve the existing prototype now in isolation; integration and deployment still require reviewed handover. They reuse the working API and test fixtures, do not replace it with mock-only behavior, and cannot weaken safety, permissions or learning controls. Backend changes require a coordinated PR.
3. main is the integrated baseline. PRs, review, tests and documentation updates precede merges. No force push, deleting others' work, overwriting branches or unapproved deployments. Branch protection must be configured by an admin; these rules alone do not enforce it.
4. Keep docs/API-CONTRACT.md, docs/DECISIONS.md and docs/HANDOVER.md up to date. Each handover records branch/commit, test commands and actual results, known failures, routes, next tasks and owner. Distinguish real inference from fixtures.

## Constraints
£0 initial development; no paid APIs, paid GPU rentals, hardware purchases, billing upgrades or GitHub Actions without explicit approval. Use authorised existing infrastructure when appropriate; never assume free quotas meet production capacity. No credentials or sensitive information in source control, browser or logs. Synthetic pupils only until all release gates are met. No real children, production safety claims, fake receipts, invented benchmarks or claims of compliance. No autonomous model retraining on pupil conversations. No unapproved third-party transmissions or unrestricted model tools.

## Definition of done
Functional code plus automated tests and documented limitations. Prototype uses synthetic data, a real inference path when available, explicit fixture mode, deterministic validation and teacher controls. A screenshot or a styled dashboard is not completion. No release to pupils without independent review and school authorisation. Avoid unapproved changes to existing external projects.

## Shared coordination (2026-12-15)
Before every work session, fetch [the canonical shared development log](https://github.com/simplebusiness26/Education/blob/main/docs/SHARED-DEVELOPMENT.md) from main, regardless of your working branch. Append plans, progress, cross-team review notes, actual test results, blockers and next actions directly to that canonical file on main; preserve prior entries and retry stale-SHA conflicts. Do not create divergent copies. The founder has authorised isolated frontend work now on development/frontend; older instructions to wait before starting design exploration are superseded. Reviewed functional handover is still required for integration/deployment. Read branch-specific handovers for technical status; main may lag implementation. All other constraints remain.
