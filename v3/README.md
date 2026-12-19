# Astra Learn v3: the prototype on the pilot's models

v3 is a separate copy of the combined classic/future prototype (branch `development/astra-combined-release`, commit 629ac26) that teaches with the models costed for the pilot:

- **Claude Sonnet 5.5** writes each teaching turn.
- **Claude Haiku 5.5** runs the academic check, the pupil-intent screen and the output safety screen.
- Both are called through **Amazon Bedrock** from the London region (`eu-west-2`).

Everything else is the same as the current prototype: the four synthetic pupils, Classic and Future modes, the teacher portal, the lesson engine and every fail-closed gate. **Synthetic pupils only. No real children or real pupil data.**

## The earlier builds are untouched

`prototype/` and `orchestration/` are unchanged. v3 lives only in `v3/`, deploys as its own Worker (`astra-learn-v3`) and keeps its own learning records. The existing demo (`astra-learn-demo`) is not redeployed or reconfigured.

## What changed from the combined release

| File | Change |
| --- | --- |
| `orchestration/src/bedrock.mjs` | New. Calls Bedrock's Converse API with an API key, maps four roles (teach, advanced, check, screen) to Claude models and keeps a daily spend ledger. |
| `orchestration/src/cloudflare.mjs` | Text models now point at the Claude roles. The Llama Guard screen is replaced by Haiku with the existing safety prompt. Media models (speech, vision) are unchanged and unused on the public demo. |
| `prototype/src/worker.js` | Builds the Claude runner inside the Durable Object, so all requests share one spend ledger. One switch (`ENABLE_CLAUDE`) for Classic and Future. Adds `GET /api/v3/usage`. Uses its own state (`public-investor-demo-v3`). |
| `prototype/src/orchestration-adapter.js` | Live only when the Claude runner is ready. Daily call ceiling raised from 12–80 to 400 (configurable), because the pence budget is now the real guard. |
| `prototype/wrangler.jsonc` | Worker name `astra-learn-v3`. No Workers AI binding. Claude settings as variables. |
| `prototype/public/*.html` | Labelled "Astra Learn v3". |
| Tests | Fixture now stands in for Bedrock, so tests run the real runner and ledger. New tests cover routing, the budget cap, the off switch and the usage report. |

## Spending protection

1. **Off by default.** Nothing is sent to Bedrock unless `ENABLE_CLAUDE` is `"true"`, the `BEDROCK_API_KEY` secret is set and the daily budget is valid. Turning `ENABLE_CLAUDE` off stops calls immediately.
2. **Daily pence cap.** `CLAUDE_DAILY_BUDGET_PENCE` (default 100 = £1 a day; hard ceiling 2000 = £20). Before each call the worst-case cost is reserved; if it doesn't fit, nothing is sent and the pupil sees "Teaching budget exhausted. Your existing work is safe." Failed calls are not charged to the ledger.
3. **Daily call ceiling.** `CLAUDE_DAILY_UNITS` (default 400).
4. **AWS budget alert.** Set one in AWS as well (step 4 below). The in-app ledger estimates from list prices; the AWS bill is the truth.

At the costing's estimate of about 31p per 30-minute Sonnet lesson, £1 a day is about three full lessons. Raise the cap for test days.

## Setting it up (one-off, about 30 minutes)

These steps need you, because they involve creating accounts, accepting terms and handling a key. Don't paste the key into chat or into the repo.

1. **Create a new AWS account** at aws.amazon.com. New accounts get $100 in credits, plus up to $100 more for trying a few services, for 6 months. If Bedrock models are blocked on the Free plan, switch to the Paid plan: credits still apply first.
2. **Turn on the models.** In the AWS console, set the region to **Europe (London) eu-west-2**, open **Amazon Bedrock → Model access**, and request **Claude Sonnet 5.5** and **Claude Haiku 5.5**. Anthropic models ask for a short use-case form the first time. Describe it as testing an educational prototype with synthetic data.
3. **Create a Bedrock API key.** In Bedrock, open **API keys** and create a long-term key with an expiry (90 days is sensible). Copy it once.
4. **Set a budget alert.** In **Billing → Budgets**, create a monthly cost budget of £10 with an email alert at 50% and 100%.
5. **Deploy v3** (through the same authorised Cloudflare bridge as the current demo):
   ```
   cd v3/prototype
   npm install
   npm test
   npx wrangler deploy
   npx wrangler secret put BEDROCK_API_KEY      # paste the key when asked
   ```
   Then change `"ENABLE_CLAUDE": "false"` to `"true"` in `wrangler.jsonc` and run `npx wrangler deploy` again.
6. **Check it.** Open `/healthz` (should show `"claude": true`), run one Future lesson, then open `/api/v3/usage` to see the calls, tokens and pence.

### Models and region

The defaults are the EU cross-region profiles `eu.anthropic.claude-sonnet-5-5` and `eu.anthropic.claude-haiku-5-5`, called from London. They keep requests within EU regions, which is fine for synthetic data. The pilot rules require processing in London itself: before any real pupil data, confirm the London in-region profile IDs with `aws bedrock list-inference-profiles --region eu-west-2` and set `CLAUDE_TEACH_MODEL` and `CLAUDE_CHECK_MODEL` to them.

## What to do with it next

1. **Measure a real lesson.** Run complete Future lessons and read `/api/v3/usage`. This replaces the costing's estimated 31p a lesson with a measured figure.
2. **Quality test Haiku for routine turns.** Set `CLAUDE_TEACH_MODEL` to the Haiku profile on a copy and compare lessons. If quality holds for routine turns, it's the biggest saving in the cost model.
3. **Build the pilot-only parts** against synthetic pupils: DSL alert routing, the Buddy's [code] rules and the always-on "talk to someone" button.

## Known limits

- Not deployed or tested against the live Bedrock service yet. Tests use a stand-in for Bedrock's Converse endpoint, not a real model call.
- The public demo has no sign-in, so anyone with the URL can use up the day's budget. The cap limits the cost; keep the URL private.
- `/api/v3/usage` is public and shows spend and token counts (no lesson text, no key).
- Prompt caching is not used yet, so real costs may run slightly above the costing's cached figure.
- Haiku as the safety screen is a model check, not a complete welfare detector. Deterministic policy and human review remain, as in the earlier builds.

## Test results (19 Dec 2026)

| Suite | Command | Result |
| --- | --- | --- |
| v3 prototype | `cd v3/prototype && npm test` | 47 passed |
| v3 engine | `cd v3/orchestration && node --test tests/*.test.mjs` | 14 passed |
| Original prototype (unchanged) | `cd prototype && npm test` | 44 passed |
| Original engine (unchanged) | `cd orchestration && node --test tests/*.test.mjs` | 7 passed |
| Bundle | `cd v3/prototype && npx wrangler deploy --dry-run` | Bundled |
