# Shared API contract — v0.1 proposal

This is a proposed production interface, not an implemented API. The immediate prototype is the one-pupil, four-week investor demonstration in [INVESTOR-PROTOTYPE.md](INVESTOR-PROTOTYPE.md). The 180-pupil school simulation, capacity testing and full school portals are deferred to the next funded stage. Implement only the endpoints required for the investor walkthrough now; document deferred routes. Infrastructure team owns versioned schema; frontend uses a typed client and contract fixtures. Publish OpenAPI and JSON schemas in repository before integration; coordinate breaking changes. All requests authenticated except health, identity initiation and explicitly documented public endpoints; tenant/school/pupil scope derived server-side, never trusted from client. Opaque IDs, UTC ISO timestamps and explicit timezone display. Use least privilege, request IDs, structured errors and idempotency for writes. No raw model endpoints or secrets in frontend.

| Method and route | Purpose |
|---|---|
| GET /api/v1/me | Current user, roles, allowed capabilities |
| GET /api/v1/timetable?date=YYYY-MM-DD | Authorised timetable |
| GET /api/v1/learning-profile | Own scoped skills/evidence summary |
| POST /api/v1/lessons/sessions | Open teacher/timetable-authorised lesson or revision session |
| GET /api/v1/lessons/sessions/{id} | Current state, objective, activities and permissions |
| POST /api/v1/lessons/sessions/{id}/responses | Submit text, approved drawing reference or answer |
| POST /api/v1/lessons/sessions/{id}/help | Request human teacher assistance |
| POST /api/v1/lessons/sessions/{id}/complete | End session, server calculates status |
| POST /api/v1/media | Authorised limited media upload, scan and retention controls |
| GET /api/v1/teacher/classes/{id} | Authorised roster and educational progress |
| POST /api/v1/teacher/classes/{id}/controls | Pause/resume/assign/end with audit |
| GET /api/v1/teacher/interventions | Educational assistance queue |
| GET /api/v1/reports | Role-filtered progress reports |
| GET /api/v1/safeguarding/concerns | DSL-only restricted queue |
| POST /api/v1/safeguarding/concerns/{id}/acknowledge | DSL acknowledgement |
| GET /healthz | Minimal service health, no sensitive info |

Response envelope: data, request_id, schema_version. Errors: code, safe_message, request_id, retryable. Standard 401/403/404/409/422/429/503. Example lesson: session_id, objective_id, objective_title, subject, mode (lesson/revision), state (ready/active/paused/awaiting_teacher/completed/offline), allowed_actions, activity, progress, accessibility, teacher_help_available. Activity types: approved_text, multiple_choice, numeric, short_answer, whiteboard, approved_resource, offline_instruction. Include source references and assessment rubric identifiers where appropriate. Response may contain approved explanation, next activity, feedback, progress update and status; no internal reasoning or safety classifier details to pupil. Audio only for approved output; speech recognition optional. Sensitive disclosures handled by separate policy path and restricted data access; do not expose safeguarding flags to unauthorised roles.

Prototype contract tests: correct four-week timetable; same fictional pupil receives different activities in reset/replayed answer paths; answer validation and persisted evidence; duplicate write idempotent; authorised demo oversight controls (if exposed) enforce state; unauthorised access denied; inappropriate output withheld; out-of-hours revision allowed by policy; unavailable model -> reviewed fallback. Frontend shows loading/error/offline and accessible controls. Fixture mode explicitly labelled and never presented as actual AI.

## Interactive teaching proposal · 15 December 2026
Existing tutor start/state and guided responses add optional activity.firstStep (sequence item ID) or activity.firstGroup (group ID for the first sort item). These model one operation, never the full key. No new endpoint or write format. POST /api/tutor/activity still verifies the active guided session, revision and bounded payload before returning authored feedback. PE uses /api/tutor/human-activity for planning only. Personalised single-item topics gain an opaque transfer question ID. Clients must return the current index unchanged. The legacy API is unchanged.

## Conversation flow v1 · proposed in Jamie’s conversation PR
POST /api/tutor/start accepts flowVersion: 1 alongside lessonId and mode. Older lessons and API callers work as before until enrolled. Once enrolled, the server preserves the flow even when a client omits the flag. An existing answered session keeps its current engine item, attempts and stage with a single legacy goal. PE stays on human-activity with no physical attainment score.

The lesson response adds flow.version, topic, goals, goal (zero based), passed (independent goals only), phase, example (public illustrative activity), diagram, review (retry count) and legacy. Tutor turns may include diagram as a zero-based goal number. GET /api/tutor/state includes progress.goals with lessonId, passed, total and review. Revision keys are separate. Browser drafts are not evidence.

- intro → message signalling readiness → practice (activity), pair (fraction bar) or apply (final engine question).
- A verified practice or pair response enters reflect. Readiness moves to check. Reflection itself is unmarked.
- POST /api/tutor/goal accepts sessionId, revision, index and one choice from the public item during pair or check only. Wrong check or scaffolding consumes the check and returns to practice. A passed check records evidence and advances. Two consumed items without success lead to review.
- apply and independent use the existing answer endpoint. The engine owns final assessment and exhaustion. Completion needs independent success. No guided question is offered as a new independent check after hints.
- Paused, awaiting-help and completed engine states take precedence. Existing stale revision, profile, welfare and request validation apply. Message intents are bounded and authored. Only canonical labels are retained for natural-language pupil requests. No provider or credential changes.

## Future teaching and intervention extension v1 · 15 December 2026

For review in the Future stack only. All existing paths and Classic state remain. The demo uses a random browser capability in X-Demo-Session (32 lower-case hex characters) and X-Demo-Profile (oliver, amelia, jacob or sophie). Never put these in a URL or log. The four synthetic records share no lesson data. This capability is not a school identity.

- GET /api/future/status adds practice descriptors for percentages, graphs and science-graphs. These optional IDs are accepted by Future start only. No changes to the 100-period catalogue. The provider, reviewed generation, UTC day and free capacity gates still apply.
- GET /api/future/state and lesson responses add plan, settings, prior, cue, suggestion, workspace and dueAt when applicable. A non-null workspace hides the generated question until guided work finishes. Send requests to /api/future/help for preference changes. For example, “Remember short steps in history”, “Pictures just for now”, “Remember that” or “Reset this topic”. Preferences and attempts belong to the existing future-v1 scoped bundle under learning.version 1. Legacy preferences become defaults on first use. No evidence is inferred by migration.
- POST /api/future/workspace takes {sessionId,revision,action}. The action has activityId and exactly one of count (0–4), order (permutation of item IDs), placements (item to group), values (bounded integer controls), or value (numeric string for a retrieval question). The server determines the activity, topic and marking rules. Client marks and executable content are not accepted. Only the shared engine can complete a lesson.
- GET /api/future/teacher requires the same scope and X-Demo-View teacher-v1. It returns a single fictional pupil's report, version, revision, available note strings, objectives, bounded attempts, adjustments, reviews and audit. No unrestricted messages, keys, answer keys or restricted outbox. The portal requests all four using this browser's capability. Records remain inspectable when generation is disabled.
- POST to that same endpoint requires a matching Origin, JSON up to 512 characters and exactly {action,target,revision,reason}. Select a reason from the returned allowlist. For a review ID use acknowledge, resolve, dismiss or note. For an observed objective use assign, ignore-link or restore-link. For an attempt ID use dispute or restore. For the current lesson use pause, resume or review. Refresh after changes. The revision rejects stale writes. Corrections do not erase original marks. Welfare pauses cannot be resumed here.
- Scope failures return 403, invalid or stale transitions generally return 409, disabled Future teaching returns 503. This is strictly a synthetic demo surface. Never use a demo header to authorise a production action.
