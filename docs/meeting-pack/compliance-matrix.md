# Astra Learn — Compliance matrix and implementation roadmap

> **Updated meeting-pack status (17 December 2026):** This earlier research document is retained for context. For implementation and current requirements, use the [school-facing plan](policy-safeguarding-implementation-plan.md), [clause-level register](compliance-requirements-register.md), [technical specification](pilot-technical-implementation.md) and [primary source register](compliance-source-register.md). Original citation IDs were replaced by relevant official sources; exact original URLs were not recoverable from the export. No assurance or child-release approval has been obtained.


> Research dated 17 December 2026. Draft assurance and implementation guidance, not legal advice, certification, or authorisation for real-pupil use. Derived from the supplied Deep Research report; sources were not independently rechecked in this transcription. The original non-portable citation identifiers have been replaced with relevant primary-source links from the new source register; they are topical replacements, not recovered exact original citation URLs. The detailed register records the verification level, and the new implementation plan supersedes this earlier research summary on scope and current requirements. No application changes authorised by this document.

## Traceable compliance matrix

| Requirement | Status/type | Supplier responsibility | School responsibility | Evidence required before 30-pupil pilot | Stage 2 release blocker? |
|---|---|---|---|---|---|
| KCSIE 2026 safeguarding | **Statutory guidance**, effective 1 Sep 2026 | Enable safe operation, escalation and records; contractually support school processes | Governing body/proprietor, DSL and staff implement safeguarding duties and policy | School safeguarding approval; DSL workflow test; staff procedure; escalation exercise | **Yes**. [Source](https://www.gov.uk/government/publications/keeping-children-safe-in-education--2) |
| DfE GenAI product safety | **Non-statutory DfE product standard**, updated 19 Jan 2026 | Primary product assurance owner | Purchaser evaluates whether product is suitable | Completed clause-by-clause conformity assessment, evidence links, residual-risk log | **Yes as internal pilot gate**, though not law. [Source](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards), [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards) |
| Filtering/content safety | DfE safety + filtering/monitoring guidance | Age/SEND-sensitive input/output controls, jailbreak defence, contextual moderation | Ensure school-wide filtering/monitoring remains appropriate | Adversarial test set; blocked-content metrics; false-positive review; fallback | **Yes**. [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards), [Source](https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/filtering-and-monitoring-core-standard) |
| Safeguarding alerts | DfE GenAI expectation | Configure DSL contacts, alert routing, logging and reporting | Supply/verify contacts and response process | End-to-end synthetic safeguarding drill and acknowledgement evidence | **Yes**. [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards) |
| Independent thinking | DfE GenAI expectation | Progressive disclosure, attempt-first, cognitive-offloading controls | Define pedagogical exceptions and teacher override | Scenario tests showing hint → attempt → explanation progression | **Yes for learner-facing AI**. [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards) |
| Emotional dependence | DfE GenAI expectation | No personhood/friendship design; usage limits; engagement monitoring | Review usage and respond to concerning patterns | UX audit; hard-limit test; override audit; safeguarding specialist review | **Yes**. [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards) |
| UK GDPR / DPA as amended | **Law** | Meet processor/controller obligations as applicable | Meet controller obligations as applicable | Data-flow map, role assessment, ROPA support, contracts, privacy documentation | **Yes**. [S69](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/09/ico-welcomes-transition-to-new-information-commission-and-marks-new-chapter-with-manchester-head-office-opening), [S13](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/accountability-and-governance/contracts-and-liabilities-between-controllers-and-processors-multi/what-needs-to-be-included-in-the-contract/) |
| DPIA | **Legal requirement where high-risk criteria apply** | Supply technical, risk and subprocessor evidence; own DPIA if controller | Controller owns/approves school DPIA | Signed DPIA; DPO advice; no unresolved unmitigated high risk | **Yes**. [S67](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/accountability-and-governance/guide-to-accountability-and-governance/data-protection-impact-assessments/) |
| SEND/health data | UK GDPR Art. 9 + DPA conditions where applicable | Minimise, secure and process only as instructed | Select lawful basis/Art. 9 condition with DPO | Data classification; lawful-basis record; APD where required | **Yes** if processed. [S12](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/a-guide-to-lawful-basis/special-category-data/) |
| Children's Code | **Statutory code where provider/service in scope; otherwise strong good practice** | Determine scope based on actual service/purposes | Schools themselves outside Code for education processing | Documented scope opinion and child-centred design assessment | **Yes to resolving applicability**, not necessarily to formal Code applicability. [Source](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/introduction-to-the-childrens-code/), [Source](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/the-children-s-code-and-education-technologies-edtech/) |
| International transfers | **Law** | Declare locations/subprocessors and safeguards | Controller approves lawful arrangements | Transfer register; adequacy/safeguard evidence; TRA where required | **Yes**. [S14](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/) |
| Model training | Data protection + DfE IP/safety expectations | Default **off** for pupil data; disclose provider terms | Approve any exceptional purpose after legal review | Contract/provider evidence that pupil prompts/content are not used for unauthorised training | **Yes**. [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards), [S11](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/the-children-s-code-and-education-technologies-edtech/) |
| Data retention/deletion | UK GDPR principles | Enforce configured retention and deletion across backups/subprocessors | Specify justified retention schedule | Tested deletion; backup expiry evidence; retention matrix | **Yes**. [S51](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/) |
| Pupil/parent rights | UK GDPR | Assist controller; export/correct/delete where applicable | Receive and decide rights requests | Rights-request runbook and synthetic exercise | **Yes**. [S51](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/), [S13](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/accountability-and-governance/contracts-and-liabilities-between-controllers-and-processors-multi/what-needs-to-be-included-in-the-contract/) |
| Equality / accessibility | **Law + DfE guidance** | Accessible design, bias tests, reasonable technical accommodation | Equality/PSED and reasonable-adjustment decisions as applicable | Accessibility audit; SEND/SENCO review; representative testing | **Yes** for material barriers. [S16](https://www.legislation.gov.uk/ukpga/2010/15/contents), [S34](https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps) |
| KS3 curriculum | **Statutory for maintained schools; different academy duty** | Map product content to school-approved curriculum | Curriculum leaders approve sequence/resources | Curriculum traceability matrix and qualified teacher validation | **Yes**. [Source](https://www.gov.uk/government/publications/national-curriculum-in-england-secondary-curriculum), [S20](https://www.legislation.gov.uk/ukpga/2026/21/section/54) |
| Cyber security | DfE recommended standards supporting safeguarding; underlying security duties also arise elsewhere | Secure platform, RBAC, MFA staff/admin, patching, monitoring, recovery | School secures devices/accounts/network and assesses supplier | Pen test, dependency scan, account/tenant isolation test, incident/failover drill | **Yes**. [Source](https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/cyber-security-core-standard), [S38](https://cyber-security-hub.education.gov.uk/third-party-suppliers) |
| Procurement | **Procurement law/policies depending buyer and value** | Provide due-diligence pack and transparent pricing | School/trust/LA runs appropriate process | Supplier pack; terms; costs; procurement route confirmed | **Before paid/contracted deployment**. [S36](https://www.gov.uk/guidance/buying-procedures-and-procurement-law-for-schools), [S37](https://www.gov.uk/government/publications/academy-trust-handbook/academy-trust-handbook-2026-effective-from-1-october-2026) |
| Online Safety Act | **Law if service in scope; exemptions may apply** | Obtain scope determination; meet duties if applicable | Evaluate school deployment context | Written scope assessment against final product features | **Yes to scope determination**. [S60](https://www.legislation.gov.uk/ukpga/2023/50/contents), [Source](https://www.ofcom.org.uk/os-toolkit/regulation-checker/regulation-checker) |
| Copyright | **Law + DfE guidance** | Resource provenance and no unauthorised reuse/training | Ensure school has rights to supplied materials | Licence/provenance register; provider terms; takedown process | **Yes for unlicensed content**. [S65](https://www.gov.uk/government/publications/generative-artificial-intelligence-in-education/generative-artificial-intelligence-ai-in-education), [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards) |
| Cyber Essentials / Plus | **Voluntary assurance generally; may be procurement expectation** | Consider certification and evidence controls | Buyer decides assurance requirement | Certification if required, or equivalent evidence pending it | Not universally, but buyer may require it. [S38](https://cyber-security-hub.education.gov.uk/third-party-suppliers), [S63](https://www.ncsc.gov.uk/cyberessentials/overview) |
| ISO/IEC 27001 / 42001 | **Voluntary certification** | Long-term assurance target | Buyer may value/request evidence | Gap assessment; certification roadmap if commercially justified | No universal legal blocker. [S45](https://www.iso.org/standard/27001), [S46](https://www.iso.org/standard/42001) |
| DfE AI/EdTech certification | **Proposed future scheme only**, consultation opened 10 Nov 2026 | Monitor development | No current certification to require | Record policy watch | **No current gate; never claim attained.** [Source](https://www.gov.uk/government/consultations/introducing-an-edtech-and-ai-product-safety-certification-scheme) |

## Stage-gated implementation roadmap

### Stage 1 — adult demonstration

The existing prototype remains synthetic-only. Four fictional pupil profiles may demonstrate differentiated explanations, saved progress, a four-week timetable and the illustrative Year 7 curriculum overview. It may demonstrate a **synthetic** safeguarding scenario, but it must not imply that real school staff are monitoring it. It should clearly label live inference versus deterministic or unavailable fallback behaviour, and should not claim 180-pupil capacity, efficacy or production safety. These constraints already appear in the repository specification. [Source](https://github.com/simplebusiness26/Education/blob/main/docs/INVESTOR-PROTOTYPE.md)

**Exit condition:** a stable adult demonstration, documented known defects, model/version identification, synthetic test evidence and no misleading claims. Stage 1 completion does **not** authorise Stage 2.

### Pre-pilot assurance gate

Before 30 real pupils are enrolled, create and approve the following evidence pack:

1. school-specific pilot protocol and intended educational use;
2. safeguarding risk assessment and DSL workflow;
3. DPIA and data-flow map;
4. controller/processor and Article 28 position;
5. subprocessor/international-transfer register;
6. child and parent privacy notices;
7. retention/deletion schedule;
8. model/provider training and retention evidence;
9. curriculum mapping and qualified-teacher validation;
10. SEND/accessibility assessment with SENCO involvement;
11. DfE AI-safety conformity matrix;
12. cyber-threat model, penetration/tenant-isolation tests and incident plan;
13. model regression and rollback procedure;
14. tested deterministic educational fallback;
15. staff training and acceptable-use material;
16. outcome/evaluation protocol;
17. capacity and cost benchmark;
18. signed school leadership, DSL and DPO approvals.

This is the point at which external safeguarding, privacy and security specialists should provide independent review; the existing repository already makes independent review a precondition of child release. [Source](https://github.com/simplebusiness26/Education/blob/main/docs/SAFEGUARDING.md)

### Stage 2 — 30-pupil supervised pilot

The 30-pupil pilot should initially be **bounded, supervised and reversible**. Duration and school type should remain open until a partner school is identified; those decisions affect curriculum mapping, procurement, safeguarding governance and evaluation design. The school should control pupil selection, educational objectives and parental/pupil communication.

Astra Learn should operate within an approved set of curriculum objectives, models, tools and resource sources. No unrestricted live web, peer-to-peer messaging, autonomous external actions or silent model switching should be introduced during the pilot without renewed assessment.

Every production release should have a versioned safety record containing application version, model/model-provider version, prompt/policy version, safety-test result, academic-regression result, accessibility result and rollback target. DfE explicitly expects new product or model versions to be safety-tested before release. [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards)

**Stage 2 stop rules** should include any unresolved cross-tenant data exposure; material safeguarding alert failure; repeated generation of severe harmful content beyond the agreed threshold; unauthorised pupil-data training or transfer; inability to invoke fallback during provider failure; unresolved critical security vulnerability; inability to honour a lawful deletion/rights request; sustained capacity failure that materially disrupts learning; or a decision by the school DSL/headteacher/DPO that continuing presents unacceptable risk. A stop should place the system into a reviewed fallback or suspend pupil access rather than improvising safety controls in production.

### Stage 3 — at least 180 Year 7 pupils for one school term

The 180+ pupil term deployment should require a formal **progression decision**, not automatic scale-up. The school/trust and supplier should review Stage 2 against predefined thresholds for safeguarding, reliability, accessibility, data protection, teacher workload, pupil experience, educational accuracy, infrastructure cost and evidence of learning.

Architecture should scale horizontally without weakening safety: tenant isolation, least-privilege access, separate pupil records, configurable school policy, per-school DSL routing, per-pupil usage limits, audit logs, provider circuit breakers, rate and budget limits, queue/backpressure control, deterministic fallback and central incident monitoring should all already exist at 30 pupils.

The term evaluation should distinguish **feasibility evidence** from **effectiveness claims**. DfE’s 2026 work on the EdTech Evidence Board emphasises transparent independent evaluation, and its EdTech Testbed programme is expressly designed to generate stronger evidence in real educational settings. A 30-pupil pilot can establish usability, feasibility and signals of benefit; it should not be treated as definitive proof that the product improves attainment. [S66](https://www.gov.uk/government/publications/edtech-evidence-board-pilot-findings-from-phases-1-and-2), [S41](https://www.gov.uk/government/publications/edtech-testbed-programme)

## Capacity, cost, evaluation and stop rules

The present Cloudflare free quota should be treated as a **development constraint, not the proposed school operating model**. Cloudflare currently provides 10,000 neurons per day free; Free-plan operations fail once that allocation is exhausted. Paid Workers AI currently charges $0.011 per additional 1,000 neurons, with a Workers Paid plan required for usage above the free allocation and some model classes. Text-generation rate limits vary by model and billing route, and Cloudflare documents possible out-of-capacity errors. [Source](https://developers.cloudflare.com/workers-ai/platform/pricing/), [S43](https://developers.cloudflare.com/workers-ai/platform/limits/), [S44](https://developers.cloudflare.com/workers-ai/platform/errors/)

No legitimate **measured** 30- or 180-pupil cost can be stated yet because no controlled synthetic benchmark for the proposed pilot workload has been supplied in this research, and the user expressly requested that no inference be run or costs incurred. The correct engineering requirement is therefore to measure neurons, latency, failure rate and fallback frequency with synthetic data before Stage 2.

For planning only, the following envelope demonstrates why real measurements matter. It assumes **one AI session per pupil per teaching day, 60 teaching days for the term, and three deliberately illustrative consumption levels of 500, 2,000 or 5,000 neurons per pupil-session**. These are not claims about Astra Learn’s actual consumption. Calculations use Cloudflare’s current $0.011/1,000-neuron overage after the 10,000-neuron daily allowance and exclude the paid-plan base charge, storage, databases, speech, embeddings, observability, third-party services, VAT/taxes and engineering/support labour. [Source](https://developers.cloudflare.com/workers-ai/platform/pricing/)

| Cohort | Illustrative neurons per pupil-session | Daily neurons | Illustrative inference overage for 60 days |
|---|---:|---:|---:|
| 30 pupils | 500 | 15,000 | about **$3.30** |
| 30 pupils | 2,000 | 60,000 | about **$33.00** |
| 30 pupils | 5,000 | 150,000 | about **$92.40** |
| 180 pupils | 500 | 90,000 | about **$52.80** |
| 180 pupils | 2,000 | 360,000 | about **$231.00** |
| 180 pupils | 5,000 | 900,000 | about **$587.40** |

Those figures illustrate only compute pricing; they should **not** be used as a quote or business model. A realistic benchmark must replay representative synthetic lessons across subjects, including retries, safety classifiers, context history, summarisation, diagrams, speech if used, safeguarding checks and peak concurrent usage.

The benchmark should record at least p50/p95 response latency, neurons per learner-minute, neurons per completed lesson, inference requests per session, peak concurrent requests, failure/error class, fallback activation rate, average prompt/context size, output size, daily projected usage, projected cost per pupil and projected cost per completed lesson. Cloudflare’s present limits should be treated as an external dependency with a circuit breaker rather than as a guaranteed service level. [S43](https://developers.cloudflare.com/workers-ai/platform/limits/), [S44](https://developers.cloudflare.com/workers-ai/platform/errors/)

For the 30-pupil pilot, suggested evaluation domains are **safety**, **implementation**, **educational quality**, **accessibility**, **workload**, **reliability/cost** and **pupil experience**. Educational measures should be agreed with the school in advance rather than selected after seeing results. Where attainment is measured, pre-specified curriculum-aligned assessments should be used and teacher judgement should remain visible. DfE’s emerging evidence work reinforces the importance of transparent evidence and avoiding overstated efficacy claims. [S66](https://www.gov.uk/government/publications/edtech-evidence-board-pilot-findings-from-phases-1-and-2)

Progression to 180 pupils should require evidence such as: no unresolved critical safeguarding/privacy/security incidents; all severity-one events investigated and closed; acceptable false-negative/false-positive rates for safety controls; curriculum accuracy signed off by subject teachers; accessibility blockers resolved; pupil rights/deletion processes demonstrated; agreed service reliability achieved under synthetic peak load; actual measured per-pupil cost understood; teacher workload not materially worsened without an offsetting benefit; and the school leadership, DSL, DPO, SENCO and technical owners agreeing to proceed.

## Prioritised backlog and ownership

The immediate work can proceed **without touching the live prototype or consuming inference**.

| Priority | Deliverable | Primary supplier owner | School counterpart | Acceptance criterion |
|---|---|---|---|---|
| P0 | DfE AI safety control specification | Safeguarding + engineering | DSL / digital lead | Every DfE requirement mapped to design, test and evidence |
| P0 | Data-flow and role map | Privacy lead | DPO | Every data item, purpose, storage location, recipient and role identified |
| P0 | DPIA template | Privacy lead | DPO | Ready for school-specific completion; high-risk mitigations traceable |
| P0 | Safeguarding escalation specification | Safeguarding lead | DSL | Severity, response, acknowledgement, out-of-hours and audit defined |
| P0 | Model/provider assurance questionnaire | Engineering/privacy | DPO / IT | Training, retention, locations, subprocessors, security and SLA captured |
| P0 | Child/parent privacy notice drafts | Privacy lead | DPO | Age-appropriate and parent versions ready for localisation |
| P0 | Curriculum traceability template | Education lead | Subject leads | Objective → content → source → assessment → validation traceability |
| P0 | Accessibility test plan | Design/accessibility | SENCO | WCAG 2.2 AA target plus pupil-specific accommodation workflow |
| P0 | Incident/stop-rule runbook | Security/safeguarding | DSL/DPO/IT | Named authority to suspend service and tested escalation procedure |
| P1 | Threat model and security test plan | Security engineer | IT lead | Cross-tenant, account, prompt-injection, secrets and provider risks covered |
| P1 | Retention/deletion matrix | Privacy/engineering | DPO | Retention justified per data class; deletion path testable end-to-end |
| P1 | Article 28 contract schedule | Legal/privacy | School/trust | Required processing clauses and subprocessors addressed |
| P1 | Synthetic capacity benchmark design | Infrastructure | IT/business lead | Reproducible 30/180 workload scenarios without real pupil data |
| P1 | Evaluation protocol | Education/research | School leadership/teachers | Outcomes, baseline, observation, adverse-event and reporting plan agreed |
| P1 | Release/version assurance record | Engineering | Digital lead | Every build/model change traceable with regression and rollback evidence |
| P2 | Cyber Essentials gap assessment | Security | Procurement/IT | Gaps and cost/time implications understood |
| P2 | ISO 27001/42001 readiness assessment | Governance | Procurement | Optional longer-term assurance roadmap only |
| P2 | Procurement evidence pack | Commercial/legal | School/trust/LA | Supplier due diligence, transparent cost model and contractual documentation |

This backlog is deliberately weighted toward **evidence and governance before new pupil-facing features**. The existing safeguarding document already points in the same direction by requiring independent senior engineering/security review, penetration testing, safeguarding review, adversarial evaluation, curriculum validation, accessibility assessment, privacy review, school approval and regression/rollback before child release. [Source](https://github.com/simplebusiness26/Education/blob/main/docs/SAFEGUARDING.md)

Related: [Government policy alignment](03-government-policy-alignment.md) · [Safeguarding and compliance](04-safeguarding-and-compliance.md) · [Compliance matrix and implementation roadmap](compliance-matrix.md).

## Authoritative source register

The following links were retained from the research. See the expanded source register for the 17 December 2026 revalidation status, current law and unresolved source/scope questions.

**DfE generative AI product safety standards — guidance, updated 19 January 2026:**  
`https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards` [Source](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards)

**DfE proposed EdTech/AI product safety certification — open consultation, published 10 November 2026:**  
`https://www.gov.uk/government/consultations/introducing-an-edtech-and-ai-product-safety-certification-scheme` [Source](https://www.gov.uk/government/consultations/introducing-an-edtech-and-ai-product-safety-certification-scheme)

**Keeping Children Safe in Education 2026 — statutory guidance, in force 1 September 2026, page updated 17 November 2026:**  
`https://www.gov.uk/government/publications/keeping-children-safe-in-education--2` [Source](https://www.gov.uk/government/publications/keeping-children-safe-in-education--2)

**DfE digital technology standards:**  
`https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges` [Source](https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges)

**DfE filtering and monitoring core standard:**  
`https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/filtering-and-monitoring-core-standard` [Source](https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/filtering-and-monitoring-core-standard)

**DfE cyber-security core standard:**  
`https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/cyber-security-core-standard` [Source](https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/cyber-security-core-standard)

**ICO/Information Commission Children’s Code introduction and school/edtech scope:**  
`https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/introduction-to-the-childrens-code/` [Source](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/introduction-to-the-childrens-code/)

**ICO edtech and Children’s Code guidance:**  
`https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/the-children-s-code-and-education-technologies-edtech/` [Source](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/the-children-s-code-and-education-technologies-edtech/)

**DUAA commencement:**  
`https://www.gov.uk/guidance/data-use-and-access-act-2025-plans-for-commencement` [Source](https://www.gov.uk/guidance/data-use-and-access-act-2025-plans-for-commencement)

**SEND Code of Practice:**  
`https://www.gov.uk/government/publications/send-code-of-practice-0-to-25` [Source](https://www.gov.uk/government/publications/send-code-of-practice-0-to-25)

**Secondary national curriculum:**  
`https://www.gov.uk/government/publications/national-curriculum-in-england-secondary-curriculum` [Source](https://www.gov.uk/government/publications/national-curriculum-in-england-secondary-curriculum)

**West Sussex SEND Strategy 2026–2030:**  
`https://www.westsussex.gov.uk/local-offer/information/about-send-and-local-offer/send-strategy-2026-to-2030/` [Source](https://www.westsussex.gov.uk/local-offer/information/about-send-and-local-offer/send-strategy-2026-to-2030/)

**West Sussex Safeguarding in Education:**  
`https://schools.westsussex.gov.uk/Services/3591` [Source](https://schools.westsussex.gov.uk/Services/3591)

**DfE school procurement guidance:**  
`https://www.gov.uk/guidance/buying-procedures-and-procurement-law-for-schools` [Source](https://www.gov.uk/guidance/buying-procedures-and-procurement-law-for-schools)

**Ofcom Online Safety Act scope checker:**  
`https://www.ofcom.org.uk/os-toolkit/regulation-checker/regulation-checker` [Source](https://www.ofcom.org.uk/os-toolkit/regulation-checker/regulation-checker)

**Cloudflare Workers AI current pricing:**  
`https://developers.cloudflare.com/workers-ai/platform/pricing/` [Source](https://developers.cloudflare.com/workers-ai/platform/pricing/)

**Existing Astra Learn safeguarding baseline:**  
`https://github.com/simplebusiness26/Education/blob/main/docs/SAFEGUARDING.md` [Source](https://github.com/simplebusiness26/Education/blob/main/docs/SAFEGUARDING.md)

**Existing adult prototype specification:**  
`https://github.com/simplebusiness26/Education/blob/main/docs/INVESTOR-PROTOTYPE.md` [Source](https://github.com/simplebusiness26/Education/blob/main/docs/INVESTOR-PROTOTYPE.md)

