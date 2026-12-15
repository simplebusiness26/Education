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


## Implemented synthetic investor tutor API — v0.3.0
The four-profile tutor supplements the legacy prototype routes; production v1 remains proposed. GET /api/tutor/profiles returns four synthetic profiles, scores, diagnostic items and allowed preferences. GET /api/tutor/state uses X-Demo-Session (random 32-character hex browser identifier) and X-Demo-Profile (allowlisted profile ID) to return only the selected record, preferences, current lesson and progress. POST /api/tutor/start accepts lessonId and mode; POST /api/tutor/preferences accepts format/pace and current sessionId/revision when applicable; POST /api/tutor/message accepts bounded curriculum or preference text and sessionId/revision; POST /api/tutor/answer accepts index/choice and sessionId/revision; POST /api/tutor/human-help and /api/tutor/resume retain existing pause controls; POST /api/tutor/reset requires RESET PROFILE. Session and profile headers scope all tutor state/actions; profile catalogue is public, synthetic only. Legacy routes remain separate. Responses distinguish authored-fallback, authored-explanation, policy/assessment and checked model content; no unsupported free conversation or real pupil use. User preference changes never require a SEND label. See PR #3 and development/national-engine. Production authentication/authorization remains mandatory for real pupils.
