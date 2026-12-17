# Astra Learn — Government policy alignment

> **Updated meeting-pack status (17 December 2026):** This earlier research document is retained for context. For implementation and current requirements, use the [school-facing plan](policy-safeguarding-implementation-plan.md), [clause-level register](compliance-requirements-register.md), [technical specification](pilot-technical-implementation.md) and [primary source register](compliance-source-register.md). Original citation IDs were replaced by relevant official sources; exact original URLs were not recoverable from the export. No assurance or child-release approval has been obtained.


> Research dated 17 December 2026. Draft assurance and implementation guidance, not legal advice, certification, or authorisation for real-pupil use. Derived from the supplied Deep Research report; sources were not independently rechecked in this transcription. The original non-portable citation identifiers have been replaced with relevant primary-source links from the new source register; they are topical replacements, not recovered exact original citation URLs. The detailed register records the verification level, and the new implementation plan supersedes this earlier research summary on scope and current requirements. No application changes authorised by this document.

## Executive summary

This research was checked against authoritative sources current on **17 December 2026**. It is written for the exploratory January 2027 Teams meeting with West Sussex County Council Cabinet Member for Children, Young People and Learning and Deputy Leader, Councillor Sam Raby. His current council responsibilities make education, inclusion and children’s services relevant to the discussion, but neither his willingness to meet nor any West Sussex policy should be represented as council endorsement, procurement intent, approval or funding for Astra Learn. [S47](https://www.westsussex.gov.uk/about-the-council/county-councillors/senior-council-members/)

The most important conclusion is that Astra Learn should maintain a hard distinction between three stages. **Stage 1 is the existing adult-facing demonstration**: four synthetic Year 7 pupil profiles, an illustrative full-year curriculum overview and four teaching weeks, with no real pupils and no representation that the system is certified, legally compliant for child use or production-ready. That is consistent with the repository’s current prototype and safeguarding documents, which already impose synthetic-only development, human authority, independent review, rollback, safeguarding escalation, privacy/security requirements and a WCAG 2.2 AA accessibility target. [Source](https://github.com/simplebusiness26/Education/blob/main/docs/SAFEGUARDING.md), [Source](https://github.com/simplebusiness26/Education/blob/main/docs/INVESTOR-PROTOTYPE.md)

**Stage 2 is materially different.** A supervised 30-pupil pilot would involve real children, including under-13s, and therefore should not commence merely because the prototype works. Before a child-facing release, Astra Learn should satisfy a formal release gate covering school authorisation, safeguarding design, DPIA, data-processing roles and contracts, age-appropriate privacy information, filtering and monitoring, security testing, accessibility, curriculum validation, incident handling, teacher/DSL oversight, model and subprocessor due diligence, capacity testing and independent specialist review. DfE’s 2026 generative-AI product safety standards expressly target suppliers of education AI and cover precisely these areas, including cognitive independence, emotional dependence, hard usage limits, teacher controls and safeguarding escalation. [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards)

**Stage 3 should not be treated simply as “six times Stage 2”.** Expansion to at least 180 Year 7 pupils for one complete school term should occur only after the 30-pupil pilot produces acceptable evidence on safety, teaching quality, accessibility, reliability, workload, pupil outcomes, incident rates and actual infrastructure cost. The underlying architecture for Stage 2 should therefore already support isolation between pupils and schools, role-based access, auditability, configurable DSL routing, deterministic fallbacks, quota controls, model/version rollback and scalable monitoring without weakening any safety control. DfE is itself moving towards more systematic independent evidence for EdTech, including its 2026 EdTech Evidence Board work and the new DfE–EEF EdTech Testbed programme, reinforcing the case for making evidence generation part of Astra Learn’s scale gate rather than making efficacy claims from a demonstration. [S66](https://www.gov.uk/government/publications/edtech-evidence-board-pilot-findings-from-phases-1-and-2), [S41](https://www.gov.uk/government/publications/edtech-testbed-programme), [S66](https://www.gov.uk/government/publications/edtech-evidence-board-pilot-findings-from-phases-1-and-2)

The current **Cloudflare Workers AI free allowance is unsuitable as the capacity assumption for a real-pupil pilot**. As of 14 December 2026, the free allocation is 10,000 neurons per day; exceeding that allowance on the Free plan causes inference operations to fail, while paid Workers AI charges $0.011 per 1,000 neurons above the free allocation and some models require paid billing. Cloudflare also documents separate model/task rate limits and out-of-capacity errors. This validates the current blocker as a prototype-development issue, but no inference should be run or paid service enabled merely for this report. [Source](https://developers.cloudflare.com/workers-ai/platform/pricing/), [S43](https://developers.cloudflare.com/workers-ai/platform/limits/), [S44](https://developers.cloudflare.com/workers-ai/platform/errors/)

The meeting pack uses this release principle:

> **No child-facing release because a feature exists; release only when evidence shows that the feature, the surrounding governance and the operating model satisfy the agreed pilot acceptance criteria.**

Qualified UK data-protection, safeguarding and procurement/legal review will still be required before Stage 2. This report is an implementation and assurance specification, not legal advice or a declaration of compliance.

## Government Policy Alignment

### Status of the relevant policy landscape

The strongest national policy fit for Astra Learn is not a general government endorsement of AI tutoring. DfE states that schools and colleges remain free to choose appropriate uses of generative AI provided they meet their wider legal and safeguarding responsibilities, and professional staff remain responsible for the accuracy and appropriateness of final educational material. DfE also warns about data protection, safeguarding, intellectual property, bias, misinformation and the importance of preserving the teacher–learner relationship. [S65](https://www.gov.uk/government/publications/generative-artificial-intelligence-in-education/generative-artificial-intelligence-ai-in-education)

DfE’s **Generative AI: product safety standards**, updated **19 January 2026**, are non-statutory government standards aimed mainly at edtech developers and suppliers. They are highly relevant procurement and product-design expectations, but meeting them is not currently equivalent to holding a government certification. DfE opened a consultation on **10 November 2026** proposing a future EdTech and AI product-safety certification scheme; it remains a proposal and Astra Learn must not imply that such certification has already been obtained or is presently available as a completed DfE approval route. [Source](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards), [Source](https://www.gov.uk/government/consultations/introducing-an-edtech-and-ai-product-safety-certification-scheme)

**Keeping Children Safe in Education 2026** is different: it is statutory guidance for schools and colleges in England, in force from **1 September 2026**, with the publication most recently updated on **17 November 2026**. It sets out the legal duties that schools and colleges must meet to safeguard children under 18. The direct institutional duty sits with the school, governing body/proprietor and staff rather than Astra Learn as a software supplier, but Astra Learn must not make it impossible or unnecessarily difficult for a school to discharge those duties. [Source](https://www.gov.uk/government/publications/keeping-children-safe-in-education--2), [S72](https://assets.publishing.service.gov.uk/media/6afb3830ba92e447920a6559/Keeping_children_safe_in_education_2026.pdf)

DfE’s digital and technology standards are also guidance rather than a standalone new statutory code. They were updated on **16 September 2026** and state that schools should work towards six core standards by 2030, including filtering and monitoring and cyber security. The standards explicitly ask schools to consider whether their filtering and monitoring can handle real-time, dynamic, personalised and AI-generated material. [Source](https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges), [Source](https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/filtering-and-monitoring-core-standard), [S23](https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/filtering-and-monitoring-core-standard)

The current legal data-protection framework is the **UK GDPR and Data Protection Act 2018 as amended by the Data (Use and Access) Act 2025**. The majority of Part 5 data-protection changes commenced on **5 February 2026**, all data-protection provisions were reported by the regulator as in force by **19 June 2026**, and the regulator’s institutional functions transferred to the Information Commission on **30 September 2026**. The 2025 Act amended rather than replaced the UK GDPR and DPA 2018. [Source](https://www.gov.uk/guidance/data-use-and-access-act-2025-plans-for-commencement), [S69](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/09/ico-welcomes-transition-to-new-information-commission-and-marks-new-chapter-with-manchester-head-office-opening)

### Alignment with DfE generative-AI standards

For a pupil-facing Astra Learn pilot, the DfE standards should become an engineering acceptance specification rather than an aspirational checklist. DfE expects a product to identify its target demographic, SEND context and educational use case; avoid exaggerated impact claims; embed filtering; maintain activity logging; support safeguarding escalation; secure accounts and permissions; provide age-appropriate privacy information; carry out DPIAs; respect intellectual property; test with realistic users; provide accountable governance; preserve cognitive development; mitigate emotional dependence; detect distress; and avoid manipulation. [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards)

For **independent thinking**, the DfE standard is unusually specific. Learner-facing systems should not normally hand over a final answer or complete worked solution immediately. They should begin with hints or partial steps, request genuine pupil effort and disclose a full solution only after an attempt; the system should also detect and report cognitive offloading behaviours. That means Astra Learn’s tutoring logic should distinguish explanation, scaffolding, guided practice and answer revelation, rather than simply treating a conversationally correct answer as good tutoring. [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards)

For **emotional dependence and usage limits**, DfE expects systems not to imply personhood or cultivate personal relationships, not to undermine human support networks, to keep discussion learning-bounded, and to remind pupils that AI does not replace real human relationships. It also expects default session limits, advisory breaks, a hard pupil-unbypassable limit, teacher override with recorded rationale, session-duration monitoring and reporting of concerning patterns of use. [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards)

For **safeguarding escalation**, DfE expects learner-facing products to identify disclosures suggesting safeguarding concerns, hold current DSL contact details, confirm them before activation, send high-risk alerts within an agreed period and allow institutional contacts to be updated. It further expects detection of signs such as self-harm or suicide references, distress patterns and isolation language, with a tiered pathway towards age-appropriate support and human safeguarding intervention. [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards)

Accordingly, Stage 2 should not contain a generic “report concern” button as its only safeguarding control. Astra Learn should have a school-configured safeguarding workflow, including named DSL/deputy contacts, severity classification, acknowledgement, audit trail, escalation time targets, an explicit out-of-hours policy and a user-facing human-help route. The supplier should never promise 24-hour human monitoring unless that service actually exists. This extends, rather than conflicts with, the controls already stated in the repository’s safeguarding document. [Source](https://github.com/simplebusiness26/Education/blob/main/docs/SAFEGUARDING.md), [S01](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards)

### Curriculum, SEND and West Sussex alignment

For curriculum purposes, Astra Learn should not present England as having one universal prescribed Year 7 sequence. Local-authority-maintained schools must teach the statutory secondary national-curriculum programmes of study, while academy curriculum requirements differ until the relevant reforms commence. Section 54 of the Children’s Wellbeing and Schools Act 2026 introduces academy national curriculum duties; the explanatory notes identify a planned September 2028 implementation. Confirm commencement at the pilot gate. [S20](https://www.legislation.gov.uk/ukpga/2026/21/section/54) and [S21](https://www.legislation.gov.uk/ukpga/2026/21/notes/division/3/index.htm). Therefore, the Stage 2 pilot should map to the participating school’s actual Year 7 curriculum and schemes of work, while retaining traceability to applicable KS3 requirements. [Source](https://www.gov.uk/government/publications/national-curriculum-in-england-secondary-curriculum), [S20](https://www.legislation.gov.uk/ukpga/2026/21/section/54)

The SEND Code of Practice remains statutory guidance in England, and governing boards have duties under the Children and Families Act 2014 and Equality Act 2010 alongside duties to have regard to that Code. Schools must also make reasonable adjustments for disabled pupils. Astra Learn’s role should therefore be framed as potentially supporting teacher-controlled accessible and adaptive provision—not diagnosing SEN, replacing a SENCO, making autonomous placement decisions or determining entitlement to support. [Source](https://www.gov.uk/government/publications/send-code-of-practice-0-to-25), [S16](https://www.legislation.gov.uk/ukpga/2010/15/contents), [S17](https://www.legislation.gov.uk/ukpga/2014/6/contents)

That approach aligns with West Sussex’s **SEND Strategy 2026–2030** which emphasises child-centred practice, inclusion and accessibility, early intervention, smoother transitions, joined-up working and smarter use of resources. West Sussex’s existing Ordinarily Available Inclusive Practice framework also emphasises inclusive quality-first teaching and reasonable adjustments in mainstream settings. This creates a credible policy conversation for Astra Learn, but it does **not** mean West Sussex has endorsed Astra Learn or that a council-funded pilot exists. [S25](https://www.westsussex.gov.uk/local-offer/information/about-send-and-local-offer/send-strategy-2026-to-2030/), [Source](https://www.westsussex.gov.uk/local-offer/information/about-send-and-local-offer/send-strategy-2026-to-2030/), [S71](https://www.westsussex.gov.uk/tools-for-schools/oaip/about-oaip/)

West Sussex’s Safeguarding in Education service supports schools, DSLs and safeguarding practice, and the county operates local referral routes including MASH. Any eventual West Sussex pilot should configure escalation around the participating school’s approved safeguarding procedure and DSL, with local authority routes incorporated only where the school and safeguarding professionals confirm they are appropriate. [Source](https://schools.westsussex.gov.uk/Services/3591), [S26](https://schools.westsussex.gov.uk/Services/3591)

### Procurement and assurance positioning

Astra Learn should go into the meeting describing itself as **a prototype seeking an evidence-led route to supervised evaluation**, not as a product available for public procurement today. DfE procurement guidance requires schools to follow their own procurement rules and choose the appropriate route according to value and circumstances; the Procurement Act 2023 applies to relevant higher-value procurement, while the Academy Trust Handbook 2026 separately requires academy trusts to follow procurement legislation, ensure value for money, use competitive processes and carry out due diligence. [S36](https://www.gov.uk/guidance/buying-procedures-and-procurement-law-for-schools), [S37](https://www.gov.uk/government/publications/academy-trust-handbook/academy-trust-handbook-2026-effective-from-1-october-2026)

Cyber assurance is likely to feature in supplier due diligence. DfE’s Cyber Security Hub advises schools to ask third-party suppliers about Cyber Essentials certification, UK GDPR compliance, encryption, access controls, incident response and disaster recovery. Cyber Essentials is a government-backed certification, but DfE distinguishes it from its education digital standards and does not make it a universal legal requirement for every school supplier. Cyber Essentials Plus adds independent technical testing. [S38](https://cyber-security-hub.education.gov.uk/third-party-suppliers), [S63](https://www.ncsc.gov.uk/cyberessentials/overview)

Likewise, ISO/IEC 27001 and ISO/IEC 42001 are useful future assurance targets, not existing Astra Learn credentials and not universal statutory prerequisites. ISO states that certification to ISO/IEC 42001 is voluntary; ISO/IEC 27001 certification is likewise an optional independent assurance route. [S45](https://www.iso.org/standard/27001), [S46](https://www.iso.org/standard/42001)

**Recommended meeting wording:** Astra Learn is being designed against DfE’s 2026 generative-AI product safety expectations and relevant safeguarding, data-protection, accessibility and cyber requirements; independent assurance and a school-approved DPIA would precede any real-pupil pilot. It should not be described as “DfE compliant”, “council approved”, “certified safe” or “ready for children”.

## Questions for West Sussex and the eventual partner school

The January meeting should not ask Councillor Raby to approve Astra Learn. It should seek guidance on the appropriate route to educational and safeguarding expertise and, if there is sufficient interest, how a future evidence-led evaluation would need to be structured locally.

The most useful unresolved questions are:

- Which type of West Sussex secondary setting would be most appropriate for an eventual supervised feasibility pilot: maintained school, academy/MAT or another setting, and who would actually hold authority to approve that pilot?
- Which council, school or trust safeguarding, data-protection, SEND, curriculum, IT-security and procurement stakeholders should be involved before any real-pupil proposal is considered?
- Would West Sussex want its Safeguarding in Education team or other safeguarding professionals to review the proposed alert/escalation model before school testing?
- What local expectations should supplement national DfE filtering/monitoring, cyber and SEND requirements?
- What educational question would be most valuable to test with 30 pupils—adaptive explanation, accessibility/SEND support, knowledge retention, teacher workload or another defined outcome?
- What duration would be educationally meaningful while remaining proportionate for an initial pilot?
- Which pupil groups should be included or excluded initially, and what additional safeguards would the school require for pupils with particular SEND or safeguarding vulnerabilities?
- What evidence would the school/trust need to see before moving from 30 pupils to a whole Year 7 cohort of at least 180 for one term?
- What procurement route, insurance, supplier assurance and contractual terms would apply if the evaluation progressed beyond a no-cost/limited feasibility exercise?
- Would the school permit a supplier-operated AI service only where pupil data is contractually excluded from model training and product-development use?
- What operational response time can the school genuinely support for safeguarding alerts during lessons, after school and outside normal hours?
- What existing filtering, monitoring, identity, device-management and MIS systems would a future deployment have to integrate with rather than duplicate?

These questions align with West Sussex’s current emphasis on SEND inclusion, early intervention and collaborative improvement, while preserving the distinction between policy alignment and endorsement. [Source](https://www.westsussex.gov.uk/local-offer/information/about-send-and-local-offer/send-strategy-2026-to-2030/), [S25](https://www.westsussex.gov.uk/local-offer/information/about-send-and-local-offer/send-strategy-2026-to-2030/)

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

