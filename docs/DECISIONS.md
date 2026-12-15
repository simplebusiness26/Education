# Decision register

Agreed direction from founder discussion: Year 7 first, eventual initial school pilot of 180 pupils, one new cohort annually; England; personalised curriculum and timetable-driven education; school-controlled professional AI, human oversight, 24/7 access with school policy and safeguarding; shared self-hosted models rather than one model/GPU per child; founder/infrastructure AI builds prototype first, collaborator designs working product afterwards; one shared repo; initial development £0; no real pupils in prototype.

2026-12-14 — APPROVED by founder: immediate prototype reduced to one fictional Year 7 pupil for adult investors, full-year curriculum overview and four weeks of detailed timetable-linked learning. No 180-pupil virtual school at this stage. See INVESTOR-PROTOTYPE.md. Supersedes previous prototype scope only, not long-term product vision or release gates. Founder develops functional demo first; collaborator designs after handover.

Proposed choices to evaluate: GPT-OSS 20B + 120B and safeguard models, Whisper, private TTS and vision; 80/20 routing; four RTX PRO 6000 Blackwell GPUs as benchmark target; stack in architecture; Oak/Wonde and existing device management/filtering; UK regional hosting; pricing/funding and certification targets. Not fixed procurement commitments or proven best models. Independent evidence may change choices with recorded rationale.

Clarifications: original diagram is a concept, not proof of a school-ready or certified system. Human-like avatar and optional webcam are not required; avoid anthropomorphic dependency and surveillance. Always-on service does not mean full GPU fleet or live staff 24/7. Initial £1.15m upper estimate includes development, not annual recurring cost. Four GPUs cannot be guaranteed for 180 before test. School-hours rental estimates cannot support 24/7 assumptions without adjustment.

New decisions: record date, author, status (proposed/approved/superseded), alternatives, rationale, affected files and tests; obtain agreement for product scope, spend, safety and role-boundary changes.

## 2026-12-15 · Jamie teaching PR, pending review
Reuse the actual workspace for a read-only example and a separate pupil attempt. Keep demonstration and reflection navigation in the UI. Only verified answers affect marks. Unsubmitted controls use tab session storage scoped to synthetic session, profile, lesson/mode and activity. Existing server evidence remains authoritative. Keep legacy question behaviour for old callers. Add original transfer items to the personalised path only. No live inference or new service.

## 2026-12-15 · Conversation-first pupil experience
The integrated review includes the picture branch at 0010d81c3c92caf21555491c4f9483d9c75ccaf8. Avoid applying its app.js separately over the chat. Follow the approved reference on main. Use a compact transcript with read-only earlier turns and a single live task. Hide coaching during independent checks. Keep existing thread bounds, profile isolation and teacher-led PE. Preserve old sessions with evidence instead of inferring new progress. Store flow paths alongside the existing profile bundle, with no destructive migration. Authored readiness never earns a mark. Limited item banks end in explicit review when necessary. No new inference, deployment permission, external requests or school-use claim.
