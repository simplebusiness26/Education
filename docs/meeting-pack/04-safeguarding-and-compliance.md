# Astra Learn — Safeguarding and compliance

> **Updated meeting-pack status (17 December 2026):** This earlier research document is retained for context. For implementation and current requirements, use the [school-facing plan](policy-safeguarding-implementation-plan.md), [clause-level register](compliance-requirements-register.md), [technical specification](pilot-technical-implementation.md) and [primary source register](compliance-source-register.md). Original citation IDs were replaced by relevant official sources; exact original URLs were not recoverable from the export. No assurance or child-release approval has been obtained.


> Research dated 17 December 2026. Draft assurance and implementation guidance, not legal advice, certification, or authorisation for real-pupil use. Derived from the supplied Deep Research report; sources were not independently rechecked in this transcription. The original non-portable citation identifiers have been replaced with relevant primary-source links from the new source register; they are topical replacements, not recovered exact original citation URLs. The detailed register records the verification level, and the new implementation plan supersedes this earlier research summary on scope and current requirements. No application changes authorised by this document.

## Safeguarding and Compliance

### Data protection architecture

For Stage 2, the school and supplier must establish their actual roles before any real pupil information is processed. ICO/Information Commission guidance makes clear that an edtech provider is normally a processor when it processes pupil information only on the school’s documented instructions for the contracted educational service; it becomes a controller for processing where it determines its own purposes, for example product development or AI training outside the school’s instructions. The regulator’s 2026 EdTech audits found role confusion, deficient Article 28 contracts, incomplete data mapping and weak data minimisation among providers, making this an especially important release gate. [S11](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/the-children-s-code-and-education-technologies-edtech/), [S49](https://cy.ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/06/ico-statement-on-edtech-examined-report/)

The safest initial Stage 2 design is therefore **school-controller / Astra-Learn-processor for the core pupil service**, with no secondary use of identifiable or pseudonymous pupil content for supplier model training, fine-tuning, unrelated analytics, advertising or general product development. This is a recommended architecture, not a legal conclusion: the factual design and contractual arrangements must be reviewed because legal status follows what the parties actually do, not the label written in the contract. [S11](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/the-children-s-code-and-education-technologies-edtech/), [S13](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/accountability-and-governance/contracts-and-liabilities-between-controllers-and-processors-multi/what-needs-to-be-included-in-the-contract/)

A processor agreement must cover the subject matter and duration of processing, purposes, data types, categories of individuals, controller rights and obligations, documented processing instructions, confidentiality, security, assistance with rights and breaches, deletion/return, audit and subprocessor controls. Subprocessors need appropriate authorisation and equivalent contractual protections. [S13](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/accountability-and-governance/contracts-and-liabilities-between-controllers-and-processors-multi/what-needs-to-be-included-in-the-contract/)

Any subprocessor or model/API provider should therefore enter a maintained **subprocessor register** containing service purpose, data categories, data location, retention, training policy, security controls, contract version and transfer mechanism. No new model or provider should be silently substituted in production. Material provider or model changes should trigger DPIA review, security/safety regression and a documented release decision. DfE separately expects new model or product versions to be tested before release. [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards)

Where personal information is transferred outside the UK, the parties must establish whether the destination is covered by UK adequacy arrangements or another lawful transfer mechanism. Where Article 46 safeguards are relied on, current regulator guidance requires a transfer risk assessment/data-protection test and additional safeguards where needed; the transfer should not proceed if the required level of protection cannot be achieved. [S14](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/)

### Children’s data, SEND and the Children’s Code

The **Children’s Code does not automatically apply to schools processing pupil data for education**, but an edtech provider may itself fall within the Code depending on how the service is offered and whether it processes children’s information for its own purposes. The Code can therefore neither be dismissed nor automatically declared applicable to every Astra Learn school deployment. A provider acting only on the school’s instructions for the school’s educational function may be outside its scope; direct-to-consumer access or supplier-controlled purposes such as independent product development can bring the provider within scope. [Source](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/introduction-to-the-childrens-code/), [Source](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/the-children-s-code-and-education-technologies-edtech/)

This is particularly important because Stage 2 pupils are expected to include 11- and 12-year-olds. Being under 13 does **not**, by itself, mean parental consent is the universal lawful basis for every school use of the product. The controller must identify an Article 6 lawful basis appropriate to each processing purpose; schools may, depending on the activity and legal context, rely on public task or another basis. An edtech supplier acting as an independent controller cannot simply inherit the school’s public-task basis. [S11](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/the-children-s-code-and-education-technologies-edtech/), [Source](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/the-children-s-code-and-education-technologies-edtech/)

Where Astra Learn records information revealing a pupil’s disability or health condition, that information may be special-category data. Processing special-category information requires both an Article 6 lawful basis and a separate Article 9 condition, with additional DPA safeguards where relevant. The exact condition should be selected with the school DPO and qualified privacy advice rather than hard-coded into a generic Astra Learn policy. [S12](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/a-guide-to-lawful-basis/special-category-data/)

A Stage 2 DPIA should be treated as mandatory release evidence. Current regulator guidance states that using children’s data for profiling/automated decision-making or offering online services directly to children can require a DPIA, and that AI processing is very commonly high-risk. If residual high risk cannot be mitigated, the controller must consult the regulator before commencing that processing. [S67](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/accountability-and-governance/guide-to-accountability-and-governance/data-protection-impact-assessments/), [S68](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/artificial-intelligence/guidance-on-ai-and-data-protection/what-are-the-accountability-and-governance-implications-of-ai), [S67](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/accountability-and-governance/guide-to-accountability-and-governance/data-protection-impact-assessments/)

The DPIA should cover the complete pupil-data lifecycle: input data, adaptation/profile data, lesson history, assessments, SEND adjustments, safeguarding logs, prompts and outputs, voice data if used, telemetry, administrator logs, backups, model-provider processing, retention, deletion and rights handling. Children should receive concise, age-appropriate privacy information, while parents should also receive clear information; children retain their own information rights. [S51](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/)

### Safeguarding, teacher authority and incident response

The current repository policy that safeguarding supersedes the lesson, teachers retain authority and no real pupil is released until independent review and school approval is the correct baseline and should be preserved. [Source](https://github.com/simplebusiness26/Education/blob/main/docs/SAFEGUARDING.md)

For Stage 2, each school should nominate the **DSL, deputy DSL, DPO, SENCO, senior operational owner, curriculum/subject owners, IT/security contact and pilot lead** before accounts are activated. Supplier-side counterparts should include a safeguarding owner, privacy owner, security owner, technical release owner and incident commander. KCSIE remains the school’s statutory safeguarding framework; Astra Learn’s job is to support, rather than replace, the school’s safeguarding processes. [Source](https://www.gov.uk/government/publications/keeping-children-safe-in-education--2), [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards)

The pupil interface should have no design suggesting that Astra Learn is a friend, confidant, therapist or autonomous authority. DfE explicitly expects systems to avoid anthropomorphism, relationship cultivation, secrecy/isolation messages and emotionally manipulative language. A pupil disclosure should trigger safe, bounded language directing the pupil towards real people and the school-approved safeguarding pathway, not an AI investigation of the allegation. [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards)

Every safeguarding alert should therefore create a restricted audit record with timestamp, severity, source interaction reference, routing destination, delivery result, acknowledgement status and resolution category. Access should be limited to authorised staff. The system should support a clear “safety mode” that suspends ordinary tutoring when necessary, and a tested fallback if the external AI provider is unavailable. DfE requires robust logging and reporting while data-protection guidance requires monitoring to be lawful, proportionate and transparent. [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards), [S23](https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/filtering-and-monitoring-core-standard)

A critical incident process should cover at least safeguarding misrouting, harmful generated content, cross-pupil or cross-school data exposure, account compromise, model/provider outage, material bias/discrimination, unauthorised training or retention, and prolonged service failure. Security or privacy incidents should feed into the school’s own breach-management process; processor contracts must require supplier assistance with breach assessment and notification obligations. [S13](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/accountability-and-governance/contracts-and-liabilities-between-controllers-and-processors-multi/what-needs-to-be-included-in-the-contract/), [Source](https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/cyber-security-core-standard)

### Accessibility, fairness and automated decisions

The repository’s **WCAG 2.2 AA target should remain an internal engineering acceptance target**, but it should not be presented as a blanket statutory certification requirement for every school-facing feature. Equality Act reasonable-adjustment duties remain applicable, and DfE’s digital accessibility guidance expects schools to consider accessibility needs when choosing and managing technology. Public-sector accessibility regulations have partial exemptions for primary and secondary schools in some contexts, so the legal analysis depends on the service and content involved. [S16](https://www.legislation.gov.uk/ukpga/2010/15/contents), [S34](https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps), [S33](https://www.legislation.gov.uk/uksi/2018/952)

Before Stage 2, the product should be evaluated with keyboard-only use, screen readers, zoom/reflow, colour contrast, non-colour cues, text scaling, reduced motion, captions/transcripts where audio exists, adjustable pace, readable language and error recovery. SEND accommodations should be teacher/SENCO-controlled and auditable. Astra Learn should not infer a diagnosis from behaviour or automatically change a pupil’s formal SEND status.

Adaptive lesson recommendations should also not become unreviewed high-impact automated decisions. Current regulator guidance urges particular caution around profiling and automated decision-making involving children and requires DPIA analysis of the effect on them. Therefore, teacher-facing recommendations are preferable to autonomous decisions on setting, exclusion, formal grades, SEN designation or access to educational opportunities. [S10](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/children-and-the-uk-gdpr/what-if-we-want-to-profile-children-or-make-automated-decisions-about-them/)

### Copyright and online-safety scope

Pupil essays, drawings and teacher-created resources may be protected by copyright. DfE’s AI guidance says schools should not allow pupils’ original work to be used to train generative models without permission or another applicable copyright basis, and DfE’s product safety standards similarly say learner or teacher intellectual property should not be collected, stored, shared or used for commercial product development or model training without the relevant permission. [S65](https://www.gov.uk/government/publications/generative-artificial-intelligence-in-education/generative-artificial-intelligence-ai-in-education), [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards)

The **Online Safety Act should not be assumed either to apply or not apply** to Astra Learn without examining the final service. DfE notes that generative-AI services permitting users to share content with one another or searching live websites may fall within the Act. The Act also contains exemptions relating to certain educational services and internal tools. The current prototype’s lack of peer messaging and unrestricted live-web access reduces some obvious triggers, but the Stage 2 architecture and distribution model should be checked using Ofcom’s current scope guidance before launch. [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards), [S60](https://www.legislation.gov.uk/ukpga/2023/50/contents), [S30](https://www.ofcom.org.uk/os-toolkit/regulation-checker/regulation-checker), [Source](https://www.ofcom.org.uk/os-toolkit/regulation-checker/regulation-checker)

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

