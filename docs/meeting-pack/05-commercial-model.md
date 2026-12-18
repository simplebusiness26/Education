# 05 — Astra Learn commercial model

**Meeting pack | 18 December 2026 | Draft for founder review and exploratory discussion with Councillor Sam Raby, West Sussex**

## Executive summary

Astra Learn is an adult-facing synthetic prototype, not a production service. The next proposed investment is readiness and assurance for a supervised 30-pupil Year 7 feasibility pilot, followed only if justified by a 180+ pupil full school term. This document is a financial planning model, not a quotation, funding application, price commitment or authorisation to spend. The current development constraint remains £0. Read [school pilot proposal](06-school-pilot-proposal.md), [compliance implementation plan](policy-safeguarding-implementation-plan.md) and [technical specification](pilot-technical-implementation.md). All 89 real-pupil controls remain open.

The Deep Research scenarios indicate that professional labour, independent assurance, evaluation and support are likely to outweigh raw model inference costs at these cohort sizes. This is a hypothesis, not a measured cost structure. The supplier must establish the actual cost of service before setting a price. No public like-for-like competitor price was sufficiently reliable in the research to anchor a subscription.

## 1. Scope and assumptions

| Stage | Planning scope | Funding status |
|---|---|---|
| 1 | Four fictional pupils, adult demo, existing prototype | £0 incremental budget; no new spending |
| 2 | One partner school, 30 Year 7 pupils, six teaching weeks, 3 supervised sessions/pupil/week (540 planned pupil-sessions) | No funding or expenditure approved |
| 3 | 180 pupils minimum, full school term; model uses illustrative 60 teaching days/12 weeks, 3 sessions/week (6,480 pupil-sessions); daily-use stress 10,800 | Conditional, no funding or expenditure approved |

Duration, subject, dose, school calendar and staffing are proposals, not commitments. A longer term, more subjects, longer sessions or higher staffing changes costs. Prices in GBP excluding VAT where applicable; recoverability, cash VAT and tax treatment subject to qualified accounting advice. No grants assumed.

Separate (a) non-recurring readiness and assurance, (b) recurring supplier delivery, (c) school in-kind time and equipment, (d) founder labour. Founder labour is not free economically; record actual hours separately from cash outlay without double counting labour already included in the model. Budgets below are the Deep Research scenario assumptions, not market quotations. Professional day-rate assumptions £350/£500/£750; e.g. Stage 2 engineering 50/60/70 days respectively. Stage 3 support bundle uses roughly 43/60/67 equivalent days at those rates, not an approved staffing establishment. Quotes must split one-off versus recurring work and include employer overhead and tax treatment; these estimates are envelopes rather than procurement-ready line items.

## 2. Stage 2: readiness plus six-week pilot

| Cost category | Low | Base | High |
|---|---:|---:|---:|
| Engineering and pilot support | £17,500 | £30,000 | £52,500 |
| Legal/privacy/safeguarding | £4,000 | £8,000 | £15,000 |
| Security/penetration testing | £3,000 | £6,000 | £12,000 |
| Accessibility assurance | £1,500 | £3,000 | £6,000 |
| Independent evaluation | £2,500 | £5,000 | £10,000 |
| Insurance provision | £1,000 | £2,500 | £5,000 |
| Hosting and tooling | £500 | £1,500 | £4,000 |
| Subtotal | £30,000 | £56,000 | £104,500 |
| Contingency 10% | £3,000 | £5,600 | £10,450 |
| **Total** | £33,000 | £61,600 | £114,950 |

Suggested base-case breakdown for cash-flow planning only: allocate £20,000 of engineering to readiness and £10,000 to live pilot support; legal £8,000, penetration testing £6,000, accessibility £3,000 to readiness; evaluation £5,000, insurance £2,500, hosting £1,500 to delivery envelope. Readiness subtotal £37,000; delivery subtotal £19,000; with 10% contingency £40,700 and £20,900 respectively. Other scenario splits to be agreed from actual quotes. Insurance may be payable before release. Readiness is not the duration of the pilot; lead time TBD. No approved procurement.

## 3. Stage 3: incremental full-term operation

| Cost category | Low | Base | High |
|---|---:|---:|---:|
| Engineering, operations and safeguarding support | £15,000 | £30,000 | £50,000 |
| Independent term evaluation | £7,500 | £15,000 | £30,000 |
| Hosting/inference/monitoring/backup/tooling | £1,000 | £3,000 | £8,000 |
| Assurance refresh and regression | £2,000 | £5,000 | £10,000 |
| Allocated insurance | £500 | £1,000 | £2,000 |
| Subtotal | £26,000 | £54,000 | £100,000 |
| Contingency 10% | £2,600 | £5,400 | £10,000 |
| **Total** | £28,600 | £59,400 | £110,000 |

Do not repeat all readiness expenditure automatically. Reuse validated architecture and refresh assurance for changed scope. This is a heavily supported first-cohort term, not mature SaaS marginal cost. Stage 2 and Stage 3 combined illustrative envelopes £61,600 / £121,000 / £224,950; not a funding ask. No capitalised accounting treatment assumed.

School resource allowance from research: 60–80 incremental staff-hours for Stage 2 across leadership, teaching, DSL/deputy, SENCO, DPO, IT and assessment; school must validate, record actual and separate ordinary timetabled teaching. At illustrative £35/hour loaded rate (not a salary quote), £2,100–£2,800 in-kind; ordinary classroom/device costs excluded, extra cover, new devices and network upgrades priced separately if needed. For Stage 3 plan from actual pilot workload: incremental hours = fixed onboarding + class-level supervision/admin + pupil-level support + incident response + assessment + cover; do not simply multiply all staff costs by six. Measure actual role-specific rates and hours; no duplicate charge for staff time already in normal timetable.

## 4. Infrastructure and AI sensitivity

Cloudflare public pricing rechecked 18 Dec 2026 [C01–C02]: 10,000 neurons/day free allowance, $0.011 per 1,000 above allowance on Workers Paid, $5/month minimum Workers Paid charge. Free-plan usage beyond limit fails; some services/models have different requirements; no reliance on shared free allowance for production. Billing and rate limits must be confirmed for selected model/account. Assumed FX £1=$1.30 for planning only, not a live rate. Usage is unmeasured. For equal-use active days, overage GBP = MAX(0, pupils × sessions/day × neurons/session − available daily allowance) × active days × 0.011 / 1,000 / 1.30. For uneven timetables sum daily costs; shared-account other usage reduces the available allowance. Do not treat unused daily allowances as banked.

| Schedule | Pupils | Active days | Neurons/session | Daily neurons | Overage USD | Overage GBP |
|---|---:|---:|---:|---:|---:|---:|
| Pilot planned | 30 | 18 | 500 | 15,000 | $0.99 | £0.76 |
| Pilot planned | 30 | 18 | 2,000 | 60,000 | $9.90 | £7.62 |
| Pilot planned | 30 | 18 | 5,000 | 150,000 | $27.72 | £21.32 |
| Pilot daily stress | 30 | 30 | 500 | 15,000 | $1.65 | £1.27 |
| Pilot daily stress | 30 | 30 | 2,000 | 60,000 | $16.50 | £12.69 |
| Pilot daily stress | 30 | 30 | 5,000 | 150,000 | $46.20 | £35.54 |
| Term illustrative 3/week | 180 | 36 | 500 | 90,000 | $31.68 | £24.37 |
| Term illustrative 3/week | 180 | 36 | 2,000 | 360,000 | $138.60 | £106.62 |
| Term illustrative 3/week | 180 | 36 | 5,000 | 900,000 | $352.44 | £271.11 |
| Term daily stress | 180 | 60 | 500 | 90,000 | $52.80 | £40.62 |
| Term daily stress | 180 | 60 | 2,000 | 360,000 | $231.00 | £177.69 |
| Term daily stress | 180 | 60 | 5,000 | 900,000 | $587.40 | £451.85 |

For 3 sessions/week the table assumes all pupils use the service on the same 3 days. If classes are staggered recompute each day. At zero available allowance base daily-stress costs £15.23 (30) and £182.77 (180); additional model calls/retries must be captured in measured neurons per completed session, not assumed included in the illustrative bands. At twice the session dose, recalculate rather than double the free allocation. Add paid minimum for actual billing months (e.g. 2 months £7.69, 3 months £11.54 at assumed FX), plus data storage, DB read/write, worker requests/CPU, monitoring, backups, approved safety checks, networking if applicable, support, test and other services. These amounts are part of the hosting/tooling envelopes, not additional to the headline budgets unless actual costs exceed them. Separate service-specific spend and admission caps; provider Worker spending limits alone do not cap every product [C02]. Approved hard limits must preserve human-help access and trigger reviewed non-AI fallback. No billing change now.

Pre-release benchmark only after authorised resources AND founder teaching-quality acceptance where applicable: record exact build/model/policy, requests, tokens, neurons, completed pupil-sessions, latency p50/p95, errors, retries, safety checks, fallback, DB reads/writes and cost. Test concurrency and queue limits, 30 and 180 peak synthetic cases under E17; refresh at 180 with proposed 225 stress headroom. No benchmarking undertaken now. [C03]

## 5. Editable calculation model and pricing

All formulas below are replaceable inputs, not measured outputs. Totals = sum(category estimates) × (1 + contingency rate). Per-pupil = total / enrolled pupils. Per planned session = total / (pupils × weeks × sessions/week). Actual cost per completed session uses actual completed count; never substitute scheduled count without labelling it. At 85% completion, base pilot cost per completed session increases from £114.07 to approximately £134.20, and base term from £9.17 to £10.78. Costs include readiness where stated.

| Metric | Low | Base | High |
|---|---:|---:|---:|
| Stage 2 readiness + pilot per pupil | £1,100 | £2,053.33 | £3,831.67 |
| Stage 2 per planned session (540) | £61.11 | £114.07 | £212.87 |
| Stage 3 per pupil per term | £158.89 | £330.00 | £611.11 |
| Stage 3 per planned session (6,480) | £4.41 | £9.17 | £16.98 |
| Stage 3 per school day per pupil (60 days) | £2.65 | £5.50 | £10.19 |

Illustrative recovery of Stage 2 economic cost across 9 later cohort-terms (not a forecast): £61,600/9 = £6,844.44 per term, £38.02 per pupil. Base fully allocated economic cost £368.02/pupil/term. At 30% illustrative margin over this defined cost base, required revenue per pupil = £368.02/(1−0.30) = £525.75; whole cohort about £94,635 excluding VAT. Break-even before such margin is £66,244.44 per cohort-term including allocated readiness; for operating cost alone £59,400. At hypothetical £100 per pupil/term, one 180-pupil cohort brings £18,000, leaving £41,400 uncovered versus the base operating envelope; not viable at that cost structure without approved subsidy or cost reduction. For multiple cohorts use fixed costs F plus variable cost v per pupil and separate evaluation/onboarding; break-even pupils = F/(price−v) when price > v, otherwise no positive break-even. No reliable fixed/variable split yet, so do not extrapolate school counts. Full accounting profit/margin also requires corporate overhead, acquisition, sales/admin, finance, tax, and actual delivery costs; illustrative ratio is not audited gross margin. Cash flow = opening cash + confirmed receipts − actual cash payments, by month; no stage begins without sufficient ring-fenced funds including VAT, exit and contingency.

Options for later validation: fixed onboarding/implementation fee plus term licence; whole-cohort bounded licence; separate evaluation charge with recurring licence. Do not remove required safeguards or rely on unlimited unpaid founder work to lower prices. Seek school affordability evidence, measured costs and procurement advice before approving a quote. High estimated cost reflects first pilot/support/assurance, not a proposed pupil subscription or school budget. No comparable price claimed. In the eventual quote itemise tax, coverage, support hours, usage limits, renewals, cancellation/exit and independent evaluation.

## 6. Procurement, funding and VAT

DfE buying guidance [C04] treats under £10k as low, £10k–£40k medium and above £40k high for its guidance; these are not statutory public procurement thresholds. Apply buyer's actual rules, aggregate contract value including options and applicable VAT treatment; do not split contracts to avoid rules. Procurement Act 2023 Part 6 section 84 school exclusion is specific to regulated below-threshold contracts; confirm identity of contracting authority and other duties [C05–C07]. Even a free pilot needs contract, due diligence, privacy and exit. Academy trust handbook applies if relevant. Supplier legal entity, IP/licences, legal capacity, insurance (professional indemnity, cyber, public/employer liability as applicable), risk allocation, provider terms and service levels remain to be established with legal/accounting/broker advice. HMRC education VAT rules do not create blanket exemption for software supplied to schools; use standard VAT assumption if applicable, confirm registration based on taxable turnover and applicable tests (threshold £90,000 rechecked) [C08–C09]. School VAT recovery depends on its status.

| Route | Research finding | Next action / status |
|---|---|---|
| DfE–EEF EdTech Testbed 2026–2030 | Research identified phased school/supplier recruitment, GenAI evaluation route; up to 100 rapid and 15 robust evaluations | Register interest when eligible; verify current call and criteria; no award or income assumed |
| Innovate UK KTP 2026–27 Round 4 | Research reports 27 Jan 2027 deadline, UK business with at least 2 FTE and knowledge-base lead; partner contribution needed | Confirm live status, eligibility and partner; no application or award assumed |
| School/trust/council | No identified committed budget | Explore needs and permitted procurement after adult review; not an immediate funding request |
| Founder/other funding | No confirmed funds for production | Separate approved legal/financial decision; no spending now |

The two programme pages could not be reopened during this editorial verification; details are carried forward from the completed Deep Research report with exact source URLs [C10–C11], not independently refreshed. Confirm before relying on deadline or eligibility. No reliable comparable school pricing found.

## 7. Budget gates and decision owners

| Gate | Required evidence | Accountable human |
|---|---|---|
| B0 demo/meeting | £0, synthetic only, no new commitments | Founder |
| B1 readiness design | School interest, defined legal entity, scope, priced work breakdown, independent assurance quotes, actual provider terms, approved funding and procurement | Supplier accountable owner + school authority |
| B2 30-pupil release | E01–E22 evidence as applicable, all required controls closed and approved, cash/contingency/exit reserve, approved cost per session and cap, named staff and insurance | School authority + supplier accountable owner; DPO advice, DSL approval |
| B3 180+ term | Independent pilot report and no unresolved critical risks; refreshed scope/DPIA/contract, measured load and cost, funded support and exit, written term decision | School authority + supplier owner |
| B4 further operation | Actual outcomes, costs and capacity, authorised new contract/renewal | Buyer and supplier |

Proposed cost alert 110% of planned cumulative run-rate, red above 125%; actual authorised ceiling overrides forecast thresholds. Stop additional paid teaching admission before ceiling, preserve welfare/help and offline instruction. Weekly spend and actual staff-hour reconciliation; no assumption of free service availability. Report material variance, obtain written approval before extra resources. On exit revoke access, export authorised school records, delete/return data per contract, retain necessary welfare records under school policy, verify backup expiry, pay outstanding obligations. Exit labour must be quoted and ring-fenced before B2/B3.

## 8. Meeting position and open decisions

Seek introductions and adult professional review, not funding approval or procurement. Present figures as scenario envelopes to be challenged with quotations, not measured costs. Open: partner school/type, scope and dates, roles and paid hours, provider terms/costs, independent assurance quotes, evaluation design, contracting entity/insurance, VAT, procurement route, funding, actual capacity, school affordability. No change to application, inference, billing or current development responsibilities.

## Sources and editorial status

Research basis: completed Deep Research report "Astra Learn Meeting Pack — Commercial Model and School Pilot Proposal", 18 Dec 2026. Prior pack's [primary source register](compliance-source-register.md) and [requirements register](compliance-requirements-register.md) govern compliance. Arithmetic verified; original high/low envelopes preserved; explicit planned-dose scenarios and cost allocation added as proposals. All supplier pricing and professional cost inputs require validation before commitment.

- C01 [Cloudflare Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) — reopened 18 Dec.
- C02 [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) — reopened 18 Dec.
- C03 [Workers AI limits](https://developers.cloudflare.com/workers-ai/platform/limits/) and [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) — research reference, recheck chosen model/account.
- C04 [DfE buying for schools](https://www.gov.uk/guidance/buying-procedures-and-procurement-law-for-schools) — reopened 18 Dec.
- C05 [Procurement Act 2023 Part 6](https://www.legislation.gov.uk/ukpga/2023/54/part/6/england/2026-01-01) — research reference.
- C06 [Academy Trust Handbook 2026](https://www.gov.uk/government/publications/academy-trust-handbook/academy-trust-handbook-2026-effective-from-1-october-2026) — research reference.
- C07 [DfE procurement risk guidance](https://www.gov.uk/government/publications/reducing-procurement-risk-good-practice-for-academy-trusts/how-to-reduce-procurement-risk-good-practice-guide-for-academy-trusts) — research reference.
- C08 [HMRC VAT Notice 701/30](https://www.gov.uk/guidance/vat-on-education-and-vocational-training-notice-70130) — research reference.
- C09 [HMRC VAT thresholds](https://www.gov.uk/how-vat-works/vat-thresholds) — reopened 18 Dec.
- C10 [DfE EdTech Testbed Programme](https://www.gov.uk/government/publications/edtech-testbed-programme/edtech-testbed-programme-guidance) — research reference; reopen failed.
- C11 [KTP Round 4](https://apply-for-innovation-funding.service.gov.uk/competition/2605/overview/4b82d27a-2794-457c-8dc7-7ec4f6911c84) — research reference; reopen failed.
