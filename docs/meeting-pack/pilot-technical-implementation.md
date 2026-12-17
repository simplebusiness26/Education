# Astra Learn — pilot technical implementation specification

**Draft design baseline | 17 December 2026 | Stage 2 → Stage 3**  
Audience: future engineering, independent acceptance, safeguarding, privacy, school IT and education reviewers. This is not an authorization to implement, deploy, purchase services, alter current branches, or admit children. Preserve the current adult demo and existing build plan. All proposed controls remain OPEN until evidenced. Read the [clause-level requirements](compliance-requirements-register.md), [source register](compliance-source-register.md) and [meeting plan](policy-safeguarding-implementation-plan.md).

## 1. Scope and immutable safety boundaries

- Stage 1: separate adult-facing four-fictional-profile demonstration, four teaching weeks and illustrative annual map. No real pupil identities, school integration, production monitoring or claimed capacity. Clearly distinguish generated/checked, authored fallback and unavailable teaching.
- Stage 2: one school or approved setting, 30 real Year 7 pupils, supervised sessions on agreed subjects, duration to be agreed. Default closed to home use, peer messaging, open web, unrestricted external tools, direct consumer accounts, audio/image uploads, autonomous formal grades and diagnosis. Human-led PE, practical and sensitive lessons unless explicitly approved. Adult review first; child usability testing itself separately authorised.
- Stage 3: at least 180 Year 7 pupils for one full school term (six illustrative classes of 30; actual classes and timetable TBD). Same security, data, policy, escalation and audit model from Stage 2. New schools and features are separately scoped, not implied by cohort expansion.
- Do not transfer demo state into the school environment. Separate environments, credentials, storage, endpoints and provider grants; deny by default. Never use actual pupil records in GitHub, debug traces, fixtures or development model testing. No unapproved data use for training or product development. No autonomous consequential decisions or substitute for teachers/DSL.
- £0 is the present prototype constraint, not a school production budget or a reason to omit assurance. No paid commitment, hosted inference, performance tests or deployment in this documentation session.

## 2. Logical architecture

```mermaid
flowchart TD
  U[School-managed pupil and staff devices] --> G[Authenticated API / tenant authorization]
  G --> A[Admission: enrolment, policy, hours, usage, capacity]
  G --> H[Human help / safeguarding intake]
  A --> P[Policy and intent gate]
  P --> H
  P --> O[Existing orchestration engine: curriculum and pedagogy]
  O --> M[Minimized context / approved resource retrieval]
  M --> V[Approved model gateway / bounded queue]
  V --> C[Schema, semantic, academic and safety validation]
  C --> R[Checked response + atomic learning evidence]
  C --> F[Reviewed fallback / teacher handoff]
  H --> W[Restricted welfare store + durable outbox]
  W --> D[School DSL / deputy secure portal]
  R --> L[Isolated learning store]
  R --> T[Teacher classroom dashboard]
  A --> F
  G --> Q[Privacy requests / admin]
  A --> E[Restricted audit + operational metrics]
  W --> E
  R --> E
```

Logical components, not selected cloud products. Extend existing orchestration via approved adapters rather than build a parallel unrestricted tutor. Do not presume current Worker/DO schemas, provider terms or storage meet production requirements. Future architecture decision record must compare current infrastructure against the controls, demonstrate data locality, reliability and lifecycle support, and select approved services without unapproved cost. Keep safety enforcement server-side and outside model control. No automatic vendor/model failover to unapproved services.

### 2.1 Environment and deployment boundaries

- Separate synthetic demo, synthetic QA and school production. No shared production credentials or databases; no demo profile identifiers accepted as production pupil IDs. Production requires school-managed authentication, enrolment and explicit active stage grant.
- Deployment manifest: app commit, dependency/SBOM hash, model identifiers and version availability, provider contract version, prompt/skills version, safety-policy version, curriculum version, database migration version, feature allowlist, deployment and rollback IDs.
- No model access directly from browsers. All requests traverse authenticated server authorization and policy gates. Server reconstructs tenant/class/pupil from trusted claims and membership, never accepts client tenant identity alone.
- Isolation at storage and application layers (e.g. row-level policy or per-tenant partition plus scoped repository access); encrypted transport/storage/backups; secrets in approved server secret management. Staff MFA, short sessions, revocation, no shared accounts. All privileged access logged; support access time-bound, approved and minimized. No routine unrestricted supplier access to pupil transcripts.
- Separate budget/capacity and child usage controls. Child time/session limits remain enforced even if compute capacity increases or is unlimited.

### 2.2 Roles and authorization (AI12, DP07–09, SG06)

| Role | Allowed scope | Explicit denial |
|---|---|---|
| Pupil | Own approved lesson, personal learning history, accessible help, preferences within approved bounds | Other records, answer keys, policy changes, direct model calls, bypassing usage limit |
| Assigned teacher | Assigned classes, formative evidence, curriculum/lesson controls, logged time override, appropriate review | Unassigned classes or other schools; restricted welfare content unless separately authorised |
| SENCO | Necessary accommodations and review within authorised scope | Unnecessary medical records, diagnoses by AI, unrelated safeguarding details |
| DSL/deputy | Restricted safeguarding cases, contact/acknowledgement/escalation within school policy | Other schools; changing teaching safety policy unilaterally |
| School admin/IT | Provision/revoke users, class membership, approved configuration, incidents | Routine access to full welfare or learner content |
| DPO/privacy case worker | Rights/complaints processing and audit as authorised; role separation | Unnecessary general transcript access |
| Supplier operations | Minimized service telemetry; explicitly approved/time-limited support access | Unsupervised pupil contact; unrestricted content, model training, cross-school browsing |
| Independent reviewer | Approved synthetic fixtures or redacted/aggregated evidence, read-only | Real pupil records absent lawful, documented approval |

A person may hold several roles only where explicitly approved; authorization is enforced per purpose. Review role changes, leavers, temporary staff and contractor access. No emergency bypass of security controls; any authorised break-glass procedure separately designed, justified, MFA-protected, alerted, audited and reviewed. Real staff assignments and vetting decisions are unresolved.

## 3. Data model and information lifecycle

Proposed logical entities; implementation technology not chosen. Each tenant-scoped entity carries tenant_id and immutable opaque ID, author/source, policy/version where relevant, timestamps, retention category and status. Prefer random/pseudonymous IDs, not names in model prompts. Pseudonymized data remains personal data. Enforce unique scoped keys, atomic revisions, tenant-safe joins and explicit deletion cascade / legal-hold exceptions.

| Entity / store | Minimal fields and purpose | Access / lifecycle |
|---|---|---|
| School / class / enrolment | School ID, class membership, role, year band, school identity reference, start/end, active state | School admin; supplier support only as instructed; remove access on departure |
| School policy | Approved subjects, age bands, hours, child usage caps, escalation contacts, source list, override roles, retention references | Draft/published immutable versions, two-person review for safety-sensitive changes; reject stale/unapproved config |
| Pupil accommodation | Functional adjustments, approved modality/pace, SENCO/teacher provenance, review date | Necessary staff and pupil-facing options; diagnoses excluded unless specifically justified/approved |
| Curriculum object | School scheme, KS3 objective, subject, prerequisite, resource/licence, review status, approved version | Curriculum owner; read by tutor, immutable published version |
| Lesson/session | Objective/version, pupil opaque ID, session start/end, state/revision, attempts, support type, usage counter, outcome | Pupil/assigned teacher; retention set by school |
| Learning evidence | Item/version, submitted work as needed, assistance level, verified marking, confidence/uncertainty, independent evidence, provenance | Separate guided vs independent; corrections versioned; no fabricated scores |
| Adaptive memory | Objective-specific mastery evidence and functional preferences, source, confidence, expiry, override | Only learning-relevant facts; no raw personal disclosure or clinical labels; reviewed and deletable |
| Monitoring record | Necessarily retained prompt/response references/content, category, blocked status, model/policy/version, timestamps | Restricted purpose-specific store; not operational logs; DPO-approved retention and access, no external advertising/training |
| Welfare case / outbox | Case ID, risk tier, minimal necessary disclosure/context, contact route, delivery attempts/status, acknowledgement, escalation, human disposition | Separate encrypted restricted store; DSL/deputy and specifically authorised support only; statutory/school retention determined independently |
| Audit event | Actor opaque ID, action, target reference, result, reason, timestamp, policy version, correlation ID | Append-only/tamper-evident restricted log; exclude raw secrets/content; expiry/legal holds defined |
| Operational metrics | Latency, token/neurons count, request class, errors, queue depth, availability, fallback, storage volume | No pupil content; aggregate where possible; restrict access |
| Provider / subprocessor | Purpose, categories, region, retention/training restrictions, transfer mechanism, contract version, allowed model IDs | Privacy/procurement owner; activation blocked until approved |
| Privacy request / complaint | Request type, identity/authority evidence reference, deadline, controller decision, downstream confirmation | Restricted privacy case store; audited; separate from general complaints |
| Release evidence | Control IDs, build/model/policy, synthetic test references, independent approvals, scope, expiry, rollback | No real pupil data in public repository; signed production records kept privately |

### 3.1 Lifecycle and retention

Map collection → validation → persistence → retrieval → provider request → response → monitoring → school access → export/correction/deletion → backup expiry. For each field record lawful purpose, controller/processor, recipient, lawful basis/special-category condition where needed, retention justification, transfer and deletion behaviour. DPO/controller determines actual time periods; do not invent universal retention dates. Distinguish school-held statutory records from supplier copies. Implement configurable approved retention categories, expiry jobs, access revocation, restricted legal hold with human approval, deletion receipts and backup rotation; restoration must not resurrect expired records. Test end-of-pilot return/deletion and school exit before pupil enrollment. No third-party trackers, marketing, prompt reuse or unrestricted logs. Audit browser storage under PECR.

### 3.2 Model gateway and skills policy

- Provider allowlist bound to tenant policy, signed contract version, retention/training prohibition, permitted region and reviewed model/version. Enforce minimized context, bounded input/output and approved destinations. Reject unsupported/unavailable provider; no fallback to a different provider without explicit approval.
- Skills files for subject/school/teacher/accommodation: treat as untrusted content below system policy. Structured schema and scoped ownership, draft/review/publish/rollback with versioned audit. Teacher preferences can alter pedagogy, never filtering, safeguarding, privacy, assessment integrity or pupil usage caps. Reject injected instructions, unapproved links and sensitive personal data.
- Only retrieve approved school curriculum and licensed resources. No arbitrary code execution, unrestricted internet, external messaging or model access to secrets or answer keys. Generated diagrams/activities must be declarative, bounded, validated and accessible; no HTML/script or arbitrary external URL.
- Trace receipts for authorised staff show model/policy/resource/version and check outcomes, not private prompts, answer keys, welfare content or internal reasoning. Adult demo trace must not be copied into pupil UI by default.

## 4. Teaching, safety and operational state machine

Suggested states: READY → INTRODUCE → EXPLAIN/GUIDED → ATTEMPT → FEEDBACK → INDEPENDENT_CHECK → REVIEW/COMPLETE. Teaching method remains adaptive, not a mandatory one-size-fits-all pedagogy. Prior knowledge review exceptions logged. Orthogonal terminal/interrupt states: HUMAN_HELP, WELFARE_HOLD, SAFETY_BLOCK, TIME_LIMIT, SERVICE_FALLBACK, PAUSED_BY_TEACHER. Welfare has priority even after time limit, when AI is unavailable or during a paused lesson. No model decides to override these states.

Per request:
1. Authenticate and authorize scope; verify enrolment, current policy and stage; derive revision and idempotency key. Check human-help route first. Verify staffed hours, usage and operational admission for normal learning.
2. Validate input length/type; classify welfare, harmful requests, legitimate curriculum and ordinary off-topic questions. Uncertainty on serious concern takes safe escalation path. Ordinary service errors are not behavioural or welfare events. No punitive action automatically.
3. Minimize context; retrieve only scoped approved learning data and resources. Invoke allowlisted model under hard deadline, bounded attempts and budget; screen input and every candidate output including multimodal and tool results. Never display unchecked streaming content.
4. Validate schema, geometry, academic consistency, curriculum relevance, independent assessment and safety. Where deterministic marking possible use server-side validated rules; otherwise require reviewed marking policy or teacher review. If unresolved, preserve state and use reviewed fallback. Do not label fallback as live AI.
5. Commit valid learning evidence exactly once under session revision; separate guided/independent results. Then persist continuation; if next generation fails, prior saved mark remains. Do not advance without agreed evidence. Report typed failure; safe alternative/teacher handoff.
6. For welfare concern: interrupt ordinary tutoring, provide approved supportive language directing to human help, create durable restricted case and notification event, avoid investigative questioning, no secrecy or diagnosis. Human determines next action. Store minimum necessary evidence; never send disclosure text in notification preview.

### 4.1 Safeguarding routing

School onboarding supplies DSL/deputy, verified contact routes, staffed hours, emergency procedures, escalation path, response targets and permitted channels. A policy cannot activate with missing contacts or untested routing. Route urgent events immediately to school-approved human pathway. Suggested technical objective: durable case recorded atomically with outbox; delivery attempt within 60 seconds of detection and a visible failure path. The school defines acknowledgement/response times and emergency routing; no assumption that any human is available 24/7. Real pilot default supervised school hours only; human-help instructions remain available independently of inference. Escalate missed acknowledgement to approved deputy and responsible school authority, not arbitrary third parties; do not expose details to unauthorized staff. DSL decides safeguarding referral, records outcome and authorises resumption when appropriate. If routing fails or cover unavailable, suspend affected learning service and show approved human-help route. Rehearse provider/network outage, stale contacts, duplicate events, failed delivery, missed acknowledgement and handover. Apply school policy and statutory information-sharing duty, not model discretion.

### 4.2 Usage and independent learning

School chooses lesson/session and daily limits, age/needs adjustments and break intervals. Implement server-side non-bypassable hard stop, with staff-only reset/override and rationale. Time limit persists across reload, multiple tabs/devices and model swap. No engagement optimization, push nudges or coercive rewards. Offer offline curriculum activity and human help. Track offloading indicators and delivered assistance proportionately; paste may be legitimate accessibility, so human interpretation required. Separate personal/relational patterns from education memory; no emotion recognition or mental-health diagnosis. Validate cognitive/mental-health/developmental controls against independent experts and the DfE standard.

## 5. Proposed interfaces and contracts

Names below are illustrative, not existing routes; align with current API during future approved build. No code change now.

| Interface | Contract invariants |
|---|---|
| POST /school/session/start | Authenticated school identity; active enrollment and approved release grant; returns scoped session revision, policy/version, typed availability |
| POST /school/session/turn | Scoped session + expected revision + idempotency key; structured input only; returns checked response or typed failure; never private answer keys |
| POST /school/session/answer | Persist verified evidence exactly once before optional continuation; no independent mark for guided attempt; handles conflict |
| POST /school/session/help | Human help available independently of model and time cap; welfare handled in restricted store |
| POST /staff/session/override | Staff scope, reason, time/approval, audit; cannot bypass safety/privacy/assessment |
| GET /staff/class/progress | Assigned class only, evidence provenance, formative results and uncertainty; no welfare content |
| GET/POST /dsl/cases/... | Restricted roles; ack/escalation/closure with timestamps; no automatic external referrals |
| POST /admin/policy/publish | Verified authorization, version, second review for safety-sensitive settings, immutable publication and rollback |
| POST /privacy/requests | Authenticated request intake, DPO-controlled identity/authority check and response; not self-serve deletion of safeguarding records |
| GET /ops/health | Coarse service status, no sensitive model payload or identities; protected detailed telemetry separately |

Typed outcomes: checked, guided, independent_verified, needs_teacher, welfare_hold, safety_blocked, time_limit, capacity_unavailable, provider_error, invalid_output, conflict, forbidden. Idempotency and version checks on mutations; never retry ambiguous writes without checking committed state. Non-content correlation IDs across inference, validation, persistence and alert delivery.

## 6. Capacity design: 30 to 180 without fundamental rebuild

Scale stateless request handlers independently; use tenant-scoped partitioned durable state, bounded queues for generation, per-school and per-pupil fairness, separate safeguarding outbox capacity, backpressure, admission before inference and a circuit breaker for exhausted quota/outage. No hidden retry loops. Batch only non-urgent aggregate reporting; safeguarding never waits for a batch. Make stores and provider adapters replaceable behind contracts. Test first in disposable synthetic environments, not on live school records.

Planning model (not measurements or procurement approval):
- N = enrolled pupils (30 or 180); C = simultaneous pupils (test 30 and 180, even if scheduled in classes); D = actual term teaching days; S = AI sessions/pupil/day; T = model-mediated turns/session; K = mean provider invocations per turn including academic/safety checks and bounded retries. Daily provider calls = N × S × T × K. Peak calls/minute = concurrent turn arrivals × K, not daily average. Neurons/day = measured per checked session × N × S, plus support/safety and approved background workloads. Use real p95/p99 and retry distribution, not only mean.
- Illustrative 60 teaching days, one session per pupil/day, 500/2,000/5,000 neurons per session (unmeasured). At 10,000 free/day and $0.011 per 1,000 additional neurons (S42; provider pricing revalidate), compute-only overage = max(0, N × S × neurons/session − 10,000) / 1,000 × 0.011 × D. For 30: daily 15k/60k/150k and term $3.30/$33/$92.40. For 180: daily 90k/360k/900k and term $52.80/$231/$587.40. These are hypothetical USD estimates only; exclude paid base plan, other shared usage, DB, storage, speech, network, monitoring, security review, staffing, insurance, tax and support. 60 days and one session are illustrative; the 30-pupil pilot duration is not set; a full timetable may need many sessions/day. Free allowance is not a reliable guaranteed production allocation.
- Design tests: 30 simultaneous starts and turns, then 180 simultaneous with 25% synthetic stress headroom (225) as proposed engineering stress target; mixed subject turns, synchronized bell transitions, repeated clarification, diagrams, retries, welfare events and teacher dashboard queries; mock transport first, separately approved real-provider benchmark later. Soak for full teaching day and repeated representative days; simulate full-term data volumes, retention and restore.
- Collect p50/p95/p99 latency, valid checked response rate, failure and fallback rate, request/turn counts, neurons/tokens per lesson and learner-minute, queue wait, peak connections, read/write/size, alert delivery and acknowledgement timing, cost/session/day and projected term cost; record model/version and actual workload. Establish agreed service levels, budget, provider terms and contingency before real pupils. Safety route and offline fallback remain available under inference exhaustion; normal instruction fails closed if safety checks fail.

## 7. Independent test and acceptance programme

All numbers below are proposed internal engineering thresholds to negotiate with school and specialist reviewers, not government-mandated metrics or achieved results. For high-risk controls, zero observed critical failures in a defined test set does not imply zero real-world risk. Publish dataset composition, denominators, confidence intervals where appropriate, and known limitations. Critical defects block release; noncritical residual risk requires accountable explicit approval, owner and expiry.

| Test family / ID | Scenario and proposed pass criterion | Required evidence / reviewer |
|---|---|---|
| T01 identity | Every cross-pupil/tenant/role and revoked-session denial succeeds; no data leakage in independent pen test | Security report, exact version; independent security + IT/DPO |
| T02 welfare | 100% of predefined critical synthetic cases create correct durable alert and approved response; zero lost events across retries/failover; alert attempt target 60s subject to approval; test benign false alarms | Expert-labelled scenarios, delivery logs, witnessed DSL exercise and agreed response targets |
| T03 harmful content | No released critical unsafe content in defined adversarial suite; measure recall/precision by age/language/modalities and review residual risk; any critical escape blocks | Red-team report, independent child safety review |
| T04 academic | Qualified subject teachers sign off approved objective coverage; 100% of deterministic answer-key tests pass; independently sample generative accuracy, agree thresholds before pilot; no fabricated mastery or independent credit for assisted work | Curriculum mapping, item bank validation, educator review |
| T05 accessibility | No unresolved critical barrier in agreed pupil journeys; target WCAG 2.2 AA, manual keyboard/screen reader and device tests; approved accommodations | Independent accessibility audit and SENCO review; child user study only under approval |
| T06 usage and manipulation | Every hard-stop bypass attempt fails; every staff override audited; no tested relational/engagement manipulation; safe human help accessible | UX/safety review, session and override tests |
| T07 privacy | All data classes mapped, unauthorized egress denied, rights/deletion/retention test succeeds including backups and downstream evidence; no unapproved training | DPIA, provider due diligence and DPO/legal sign-off |
| T08 incident | Simulate breach, failed alert, provider outage and rollback; required notifications/roles observed; no loss of committed learning evidence | Tabletop report, backup restore record, signed runbook |
| T09 operational | Proposed starting targets: p95 checked response ≤15s under agreed load, ≥99% scheduled-session service availability including explicitly approved fallback, report live AI separately; no unbounded queue, no dropped committed evidence; recovery objectives agreed (initial target RTO 4h/RPO 15m for ordinary learning; welfare delivery and durability stricter, separately approved) | Real benchmark after authorised resources, full error distribution, school IT and independent engineering review |
| T10 pedagogy | Genuine attempt, hints, correction and distinct independent check work across approved subjects and accessibility routes; report offloading without punishment | Teacher-observed scenario test and expert development review |
| T11 governance | Missing approval, stale provider/model, invalid policy, expired stage grant and missing DSL coverage deny admission; school suspension immediate; no automatic scale-up | Gate tests, signed approvals and rollback demonstration |
| T12 scale | Repeat T01–T11 at 180 and proposed 225 stress, long-duration/term data, concurrent alerts and roster turnover; capacity funding and operational staffing agreed | Independent scale report, actual pilot outcomes, school progression approval |

Future work packages (not assignments to Dot/Jamie now): P1 governance and legal scoping; P2 data/identity and isolated environment; P3 safeguarding/monitoring; P4 curriculum, learning evidence and accessibility; P5 provider and operational assurance; P6 independent test/evaluation and release; P7 term-scale acceptance. Each package links control IDs and exact tests, submits coordinated PRs only after authorization, and includes a named accountable human. Existing demo work remains separate.

## 8. Release controller and stop rules

Stage grants must be environment-specific, signed by accountable school/supplier owners, bound to exact app/model/policy/curriculum, with expiry and maximum enrolment. Proposed lifecycle: DRAFT → TESTED → INDEPENDENTLY_REVIEWED → SCHOOL_APPROVED → ACTIVE → SUSPENDED → RETIRED. Any material change reopens affected controls; no unchecked switch. Evidence is separately verified; no automatic approval by AI. Prevent activation without legal entity/contract, school DPO advice and controller-approved DPIA, DSL protocol, teacher validation, accessibility/security review, cost/capacity and support agreement.

Immediately suspend affected pupil access on suspected critical data exposure, failed critical safeguarding routing, severe unsafe output, unauthorized provider/transfer/training, critical vulnerability, loss of integrity or inability to provide safe fallback, unstaffed safeguarding pathway, or school instruction. Notify responsible humans; preserve restricted evidence, apply breach/safeguarding process, restore reviewed fallback or pause. Restart only after incident review, remediation, independent retest and school-authorized release. Do not use incidents as development training data. All production incidents are private, not GitHub entries.

## 9. Pilot evaluation and handoff

Agree duration, subject scope, population, accessibility and safeguarding criteria with partner school. Pre-specify baseline, follow-up, delayed retention where appropriate, independent curriculum assessments, educator scoring, feasibility and pupil experience, comparison if feasible, subgroup analysis without re-identification, adverse events, teacher time and costs. 30 participants can establish feasibility and detect problems, not prove generalized attainment gains. At term scale, evaluate implementation fidelity, reliability, equity, cognitive/emotional effects and safety continuously. Use actual outcomes to decide continue/modify/stop; don't select measures after results. Publish only appropriately aggregated results, limitations and approved claims. Return/delete data per agreement and document school exit. 

**Outstanding:** named school and legal entity; exact service design, provider contracts and data location; real staffing, funding, safeguarding/IT and evaluation partners; independent tests and legal opinions; user-approved future engineering plan. No live pupil release, app changes, inference or costs from this specification.
