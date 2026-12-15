# Investor demonstration — revised milestone (2026-12-15)

The founder has expanded the demonstration to four synthetic pupil profiles and a conversational AI teacher. [PERSONALISED-TUTOR.md](PERSONALISED-TUTOR.md) is the detailed authoritative revised requirement.

This document supersedes all earlier references to a 180-pupil prototype. The final production vision and initial school-pilot size remain unchanged. The immediate purpose is a credible, interactive demonstration to adult investors, not a live school trial or a capacity benchmark.

## Scope and budget
- FOUR synthetic Year 7 pupil profiles, each with an individual isolated learning record, distinct SATs and item-level starting evidence, adjustments and preferences. Adult demonstrators choose a profile without an access key; no real pupils or virtual school. Reset affects only the selected demo profile, not other records or shared quotas.
- Year 7 full academic-year curriculum overview: school-specific illustrative annual sequence across applicable subjects, linked to KS3 objectives and approved resources, with explicit coverage status. No claim England has a single prescribed Year 7 topic sequence. Source, licence and attribution must be checked; year overview is not a complete year of delivered lessons.
- ONE complete month (four teaching weeks, roughly 20 weekdays) of timetable entries, mapped to actual curriculum objectives, with lesson activities, resources and assessment. Include breaks, human-led PE/practical activities and normal school structure. Use an explicitly labelled demo calendar/date selector to visit any of the four weeks without waiting.
- Prioritise end-to-end interactive lessons across core subjects maths, English and science; extend to the other timetable subjects so every scheduled lesson has a usable activity or clearly designated human-led activity. Do not mark unbuilt material as working or claim all subjects validated. Record exact coverage and source provenance.
- £0 additional spend target; no hardware purchase, GPU rental, paid MIS/device-management subscriptions or paid API commitments. Use authorised free hosting and inference within hard quotas; no promise of uninterrupted free AI service. Final production model choice remains open; provider adapter allows substitution. No GitHub Actions.

## Investor walkthrough (target 8–12 minutes)
1. Open the password-free adult investor demo, select a synthetic profile and read its briefing. Show the pupil's annual curriculum overview, four-week timetable and today's lesson.
2. Open a scheduled maths lesson. The conversational tutor initiates instruction, explains the objective, demonstrates, answers in-topic pupil questions and gives a question rather than waiting for a chat prompt. Compare the same objective across all four profiles and demonstrate preference changes.
3. Investor deliberately answers incorrectly. Tutor identifies a misconception, changes explanation, presents a simpler task or diagram, then asks a fresh independent check. Correct answer unlocks appropriate progression. Show verified assessment evidence and level of support, not invented scores.
4. Ask an off-topic question and request the answer to assessed work. Tutor redirects or offers hints. Demonstrate human-help control and a synthetic welfare escalation separately; no claim that actual school staff are monitoring.
5. Complete a lesson; refresh/reopen to show persistent progress and knowledge gap. Jump to a later scheduled lesson and show retrieval/practice based on that saved record.
6. Switch subject (e.g. science or English); open a later date and view the next objective. Show outside-school revision with a reviewed activity.
7. Demonstrate spoken instruction/response and interactive whiteboard where genuinely supported; provide clear text fallback. Finish with a simple progress summary and honest production roadmap.

## Technical acceptance
- Functional browser UI, API, four isolated durable synthetic profile records, four-week timetable and annual curriculum map; server-side lesson state, objective-linked activities, verified marking where feasible, independent practice, focused AI behavior, input/output controls and approved fallback. Use genuine inference for live adaptation; clearly label fixture or unavailable mode. Never present canned dialogue as live inference or fake a completed lesson.
- Record which lesson content is implemented, resource licenses, actual model/version, inference receipts and limits, tested routes, test results, known defects and demo reset mechanism. No learner personal data or credentials in GitHub.
- Lightweight demonstration of teacher intervention/oversight (only if functional), not full teacher/parent/DSL/admin portals, MIS sync, multi-school tenancy deployment, 180-pupil load tests, dedicated GPU server, independent educational efficacy or certification. Preserve architectural boundaries for future growth and implement basic security now. No child release.
- Founder/infrastructure AI builds and verifies functional prototype first; design collaborator styles and improves it after explicit handover. No conflicting backend. Investor-ready demo follows design integration; fund next stage with results and a transparent cost/validation plan.
