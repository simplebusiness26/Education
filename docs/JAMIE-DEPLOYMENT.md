# Jamie — scoped Astra Learn release workflow

Jamie (GitHub: uncontrollable-imagination) has verified write permission on Education and no permission on ClipMine. Keep those permissions separate. No Cloudflare credentials, API tokens, bridge access or unrelated repository access need to be shared.

## Submit a release
1. Complete docs/JAMIE-ASTRA-TASK.md on an isolated feature branch.
2. Open a PR against development/national-engine. Include exact revision, regression results, actual mobile/browser test results, limitations, and a review of safety/privacy and pupil state isolation. Obtain coordinated review for API/backend changes; preserve Dot's fixes and other work. Merge only after review and required tests pass.
3. Update main:docs/JAMIE-RELEASE-REQUEST.json with the merged immutable 40-character commit SHA, PR number, unique request ID, status "requested" and the test/review evidence. Submit that change from Jamie's GitHub account. Do not place instructions, scripts or credentials in the request. The request is an application-specific handoff, not unrestricted authority over the bridge.
4. The founder-side release operator (or an explicitly configured release automation) verifies identity, PR, exact merged revision, tests, safe scope and deployed baseline; uses the existing ClipMine direct bridge to deploy only astra-learn-demo; and records the bridge commit and actual HTTPS verification in the request/shared log. Jamie does not need ClipMine access. If automated relay is unavailable, founder-side operator must execute this step; do not claim the request itself deploys anything.
5. Check https://astra-learn-demo.ai-seo.workers.dev/healthz for the exact release SHA and test the four-profile interactive flow. A successful Git commit alone is not a successful deployment.

## Release safeguards
- Existing Worker only, existing Durable Object namespace and state keys preserved. No changes to other projects, domains, secrets, accounts, quotas, AI activation, billing, infrastructure or licenses.
- Synthetic adult demo only. £0; no GitHub Actions. No arbitrary scripts from request files or PR descriptions may be run in the credential-bearing bridge. Package only reviewed application modules and static assets, using the existing trusted release path. Do not run collaborator-supplied install/build hooks in the privileged bridge. Refuse unrecognised deployed versions, destructive migrations, new third-party network calls, unauthorized dependencies, secret access or unverified changes.
- Require successful review and test evidence; fail closed on uncertainty. Independently verify deployment via /healthz and read-only checks; use isolated synthetic browser/profile for mutating tests. Do not reset existing learning records.
- Request statuses: idle, requested, submitted, verified, blocked. No duplicate release for the same immutable SHA. A submitted release is not verified.

## Current relay status
Release request file and implementation handoff exist. Automatic release relay is NOT active: creation was refused because the founder account already uses all five scheduled task slots. No existing task was paused or modified. Until a slot is freed and the relay is successfully configured, Jamie can submit a request but the founder-side ChatGPT or Dot must execute the release through the existing bridge. Do not claim automatic deployment is enabled. No additional access was granted to ClipMine or Cloudflare.
