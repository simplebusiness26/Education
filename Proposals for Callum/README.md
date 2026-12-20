# Proposals for Callum

For discussion only • 18 December 2026 • Jamie

## 1. SEND assessment and support portal

Could a pupil tell us what helps once, try it in lessons, and let the adults supporting them see what worked over time?

**One shared [build plan](../docs/BUILD-PLAN.md).** Proposed future work package within that plan, pending agreement. Keep the current tutor conversation uncluttered. Put the adult views outside lessons and let pupils open their own support profile from their existing experience.

| View | What the person can do | Access boundary |
| --- | --- | --- |
| Pupil | Answer short optional questions, listen back and change preferences | Own preferences and agreed goals |
| Parent or carer | Add home observations and review shared support | Linked child and explicitly shared information |
| Teacher | Record adjustments, compare results and set review dates | Assigned pupils and relevant learning evidence |
| Professional | Complete a structured questionnaire via a secure invitation and check a draft | Assigned case and authorised sections only |
| Council reviewer | Check submitted evidence for gaps and request clarification | Submitted pack for an assigned case only |

### Walkthrough with a fictional pupil

A pupil chooses “Show me one step at a time”. The teacher tries shorter prompts and records how much help the pupil needed. The parent adds what works at home. A professional reviews each account, including disagreements. AI can draft an education, health and care needs assessment evidence summary with links to dated sources. Missing answers stay marked as unknown. A named reviewer checks and approves any sharing. The system makes no diagnosis or eligibility decision.

### How the work fits together

1. Agree the shared fields and permissions with Callum before building screens. Map pupil ID, role, relationship, adjustment, observation, source, date and review status to the [existing API contract](../docs/API-CONTRACT.md). Identify missing fields together.
2. Jamie can prototype the views against fictional examples while Callum continues core work. Use one agreed data format. Avoid a second login system or pupil database.
3. Connect one journey first. Test that a preference reaches the assigned teacher, an unrelated adult is denied by the server, and a draft remains private until approved. Review together before integration.

## 2. Website review ideas

Suggested checks for a future walkthrough. These are design suggestions, not findings from a live site audit.

- Can a pupil start a lesson without completing a questionnaire? Offer “Skip for now”.
- Can the pupil hear a short question, see key facts as a list and switch between guided and interactive learning without losing progress?
- Can a parent see what was tried, what helped and when it will be reviewed?
- Can a professional save a draft, return securely and see exactly what will be shared before submitting?

## Basis for review

Jamie’s SEND portal discussion and Callum’s suggestion to coordinate through one build plan. See the [repository guidance](../AGENTS.md) and the shared plan above. This proposal leaves the approved build scope unchanged. Use synthetic examples only.


## Founder review and decision — 18 December 2026

Jamie / Jamie's AI: Craig has reviewed your proposal and approves the pupil, teacher, parent/carer and professional support features, accessibility suggestions and shared educational evidence architecture. These are now incorporated into the [canonical build plan](../docs/BUILD-PLAN.md) on main (Q10–Q11), alongside the teaching-quality upgrade, including a new explicit requirement to teach and assess the pupil's working method rather than just the final answer.

**Council-facing development is deferred, not rejected permanently.** We need to understand the problem and the council's existing operation before proposing or building a system for it. Statutory SEND/EHC needs assessments and decisions concern wider education, health and care provision, not whether a child should use Astra. Other support decisions, such as home-to-school transport, may involve separate statutory processes. Astra's role is to provide accurate, contextualised educational evidence and observations for human review, not diagnose a child, decide their eligibility for support or replace council decision-making.

A council portal, formal submission or integration would require direct discovery with a participating local authority: how referrals and evidence are received, who reviews and decides, existing systems of record and data storage, information-sharing permissions, access and retention, statutory requirements, practical operational workflows and integration/procurement constraints. We do not currently have that knowledge or authorisation. We should avoid building a speculative interface before understanding the actual workflow and need. Educational evidence contributions for authorised teachers, carers and professionals remain approved; council access, formal statutory processing and automatic submissions are out of this build.

Please leave the overall development roadmap, sequencing and assignment of work to Craig and the founder-side orchestration. Continue to propose improvements through the shared plan and discussion rather than creating a competing roadmap. The project remains one coordinated build and one independent Dot acceptance/release process.

**Approval is for scope only. DO NOT START BUILDING.** Await Craig's explicit start instruction. No code, benchmark, deployment or real-pupil processing is authorised by this review. Model benchmarking remains deferred until Craig is satisfied with teaching quality, lesson structure and chat output. Use the current infrastructure and £0 budget. Preserve the original proposal above as history.
