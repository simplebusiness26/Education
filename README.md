# Astra Learn — Education

**[Open the Astra Learn investor prototype](https://astra-learn-demo.ai-seo.workers.dev)**

Password-free synthetic demonstration for adults. The merged four-profile interactive prototype (PR #5, v0.4.0) was independently verified live by Dot; see [release verification](docs/JAMIE-RELEASE-REQUEST.json). Live model inference remains disabled pending free-quota verification.

Shared product and engineering source of truth. England, Year 7 first, expanding one cohort annually through Year 11. Working name: Astra Learn.

**Mission:** one-to-one, curriculum-aligned, adaptive AI instruction for each pupil, within a school-controlled environment and under qualified human oversight. Available all day, including weekends and holidays, with school-authorised lesson and revision modes.

**Delivery order:** founder/infrastructure AI builds a functional synthetic-data prototype first. Design collaborator and their AI redesign the working frontend after an explicit handover. Both use this repository; do not independently invent incompatible backends or product requirements.

## Jamie — active development task
**[Current priority: conversation-first pupil UI](docs/CONVERSATION-FIRST-UX.md)** · [Interactive teaching implementation brief](docs/JAMIE-ASTRA-TASK.md) · [Deployment workflow](docs/JAMIE-DEPLOYMENT.md) · [Release request](docs/JAMIE-RELEASE-REQUEST.json)

## Product experience
Astra Learn is a curriculum-led conversational AI tutor, not an online homework assignment system. It teaches first, explains concepts through text, speech, diagrams and guided activities where supported, answers educational questions, checks understanding and changes its approach according to each pupil's prior knowledge, individual accessibility adjustments, presentation preferences and actual learning evidence. It preserves academic challenge and common curriculum objectives, with qualified teacher oversight. It uses shared models and independent pupil memory; no separate model per child or fixed learning-style categories.

## Immediate milestone
Four synthetic Year 7 pupil profiles for adult investor demonstrations: Oliver (no identified additional support needs), Amelia (dyslexia), Jacob (ADHD) and Sophie (autism). Each has distinct illustrative KS2 SATs scores, item-level academic evidence, preferences, adjustments and isolated learning records. Select a profile without an access key, read its educational briefing, then enter the same curriculum and four-week timetable through a conversational tutor that adapts its explanations and tasks. The full annual curriculum map remains. No virtual school, 180-pupil simulation or dedicated hardware now. [Personalised tutor specification](docs/PERSONALISED-TUTOR.md) defines the revised experience; [investor prototype scope](docs/INVESTOR-PROTOTYPE.md) defines the wider constraints.

## Read before working
- [AGENTS.md](AGENTS.md): mandatory collaboration instructions.
- [Four-pupil personalised tutor](docs/PERSONALISED-TUTOR.md): required comparative profiles, teaching interaction and acceptance tests.
- [Investor prototype](docs/INVESTOR-PROTOTYPE.md): approved immediate scope and walkthrough.
- [Product specification](docs/MASTER-SPECIFICATION.md): agreed end-state, pupil experience and requirements.
- [Architecture](docs/ARCHITECTURE.md): models, infrastructure and why.
- [API contract](docs/API-CONTRACT.md): proposed versioned integration boundary.
- [Safety and assurance](docs/SAFEGUARDING.md): non-negotiable release gates.
- [Roadmap and economics](docs/ROADMAP.md): prototype, rollout, capacity and planning assumptions.
- [Design handover](docs/DESIGN-HANDOVER.md): ownership, interface requirements and handoff.
- [Current status](docs/HANDOVER.md): work completed and outstanding.
- [Decision register](docs/DECISIONS.md): agreed decisions versus hypotheses.

## Status
The investor prototype and national orchestration software are implemented on development branches. See the [latest technical handover](https://github.com/simplebusiness26/Education/blob/development/national-engine/docs/HANDOVER.md) for verified results and outstanding work. No production school deployment, validated educational efficacy, certification or real pupil access is implied. Initial development budget: £0; no paid service, GPU purchase, billing upgrade or public live-child deployment without explicit approval.

Repository is public at initialization: do not commit credentials, personal information, pupil data, confidential commercial material, or sensitive incident logs. Make private before proprietary implementation or sensitive operational work.
