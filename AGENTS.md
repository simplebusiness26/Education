# Instructions for all development agents

Read README and every file in docs before changing code. This repository is the shared truth, not individual chat histories. If specifications conflict, record the conflict in docs/DECISIONS.md and obtain founder agreement before changing a settled product requirement. Do not silently reinterpret the scope.

## Immediate milestone (founder-approved)
Read docs/INVESTOR-PROTOTYPE.md first for the current build scope. One fictional pupil, full Year 7 curriculum overview, four teaching weeks, genuine interactive instruction and persistent progress. No simulated school, 180 accounts, load testing or commercial integrations in this milestone. Full production specifications remain future targets. This scope supersedes earlier prototype counts.

## Ownership and sequence
1. Founder + infrastructure AI own the initial functional prototype: application shell, API, data, AI routing, lesson controller, security, tests and deployment. Work on development/infrastructure; use feature branches when needed.
2. Only after explicit prototype handover, design collaborator + their AI own visual design, interaction design, accessibility presentation and frontend improvements on development/frontend. They reuse the working API and test fixtures, do not replace it with mock-only behavior, and cannot weaken safety, permissions or learning controls. Backend changes require a coordinated PR.
3. main is the integrated baseline. PRs, review, tests and documentation updates precede merges. No force push, deleting others' work, overwriting branches or unapproved deployments. Branch protection must be configured by an admin; these rules alone do not enforce it.
4. Keep docs/API-CONTRACT.md, docs/DECISIONS.md and docs/HANDOVER.md up to date. Each handover records branch/commit, test commands and actual results, known failures, routes, next tasks and owner. Distinguish real inference from fixtures.

## Constraints
£0 initial development; no paid APIs, paid GPU rentals, hardware purchases, billing upgrades or GitHub Actions without explicit approval. Use authorised existing infrastructure when appropriate; never assume free quotas meet production capacity. No credentials or sensitive information in source control, browser or logs. Synthetic pupils only until all release gates are met. No real children, production safety claims, fake receipts, invented benchmarks or claims of compliance. No autonomous model retraining on pupil conversations. No unapproved third-party transmissions or unrestricted model tools.

## Definition of done
Functional code plus automated tests and documented limitations. Prototype uses synthetic data, a real inference path when available, explicit fixture mode, deterministic validation and teacher controls. A screenshot or a styled dashboard is not completion. No release to pupils without independent review and school authorisation. Avoid unapproved changes to existing external projects.
