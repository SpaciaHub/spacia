# Testing and evidence ledger

Local checks executed for this documentation snapshot on 2026-12-26, in the existing working tree with installed dependencies:

| Command from repository root | Observed result | What it proves |
|---|---|---|
| `npm.cmd --prefix server test` | 10 passed, 0 failed, 0 skipped; about 48.1 seconds | Node test runner including nested subtests, disposable local Mongo replica set, provider doubles. Not ten full product journeys. |
| `node node_modules/typescript/bin/tsc --noEmit --incremental false` | Exit 0 | Frontend type check without emitting files. |
| `node server/node_modules/typescript/bin/tsc -p server/tsconfig.json --noEmit` | Exit 0 | Server source type check. The CJS tests are not covered by this compiler pass. |

No Next production build, lint, browser interaction, device or WebGL inspection, CI run, load test, seed, delivery to real users, paid API request, external acceptance test or deployment. Passing tests do not establish configuration, production indexes, provider behavior, uptime or compliance.

## Exact test groups

The [test file](../server/test/backend.test.cjs) uses Node's built-in test runner and ts-node transpile-only. Parent/child counts follow the runner. These are assertion groups, not coverage percentages.

- [Line 34](../server/test/backend.test.cjs#L34): production email checks catch test senders and invalid link origins.
- [Line 44](../server/test/backend.test.cjs#L44): verification and welcome emails use the branded template and correct web links.
- [Line 68](../server/test/backend.test.cjs#L68): lister checkboxes and ungrounded AI labels cannot raise ProofRank.
- [Line 90](../server/test/backend.test.cjs#L90): minimum distinct media and public signup guards.
- [Line 98](../server/test/backend.test.cjs#L98): timeouts reuse reference and recipient, queued refund stays processing.
- [Line 125](../server/test/backend.test.cjs#L125): reservation transactions, charge callbacks, publication and signup.
- [Line 306](../server/test/backend.test.cjs#L306): agent onboarding, pilot publication and student leads.
- [Line 427](../server/test/backend.test.cjs#L427): photo evidence is account-scoped, survives multiple batches and tracks edits.
- [Line 676](../server/test/backend.test.cjs#L676): 3D scan ownership, provider archive, privacy and publication.
- [Line 768](../server/test/backend.test.cjs#L768): private chat photos, participant access, proof requests and reports.

## Reproduce without touching a shared service

1. Use an isolated copy with trusted dependencies already present, a local mongod executable and network access restricted to loopback. Keep real env files and inherited service credentials out of the test process. Do not point anything at a shared database, start the normal API, run any seed script or load the ordinary frontend. **src/lib/api.ts:1 has a hosted fallback.** Mock every browser route and external asset before any future UI lab.
2. Inspect the test's network doubles and teardown first. In an isolated PowerShell session with no live configuration, the following discovers an installed executable on PATH. If mongod is not there, stop and locate a local binary; never substitute a URI.

```powershell
$env:SPACIA_TEST_MONGOD = (Get-Command mongod -ErrorAction Stop).Source
npm.cmd --prefix server test
```

3. The test harness creates a temporary directory, spawns mongod bound to loopback, initializes a single-node replica set for transactions and uses a temporary HTTP listener. It replaces external calls with test doubles. The after hook disconnects and handles cleanup. Without the executable variable, the large integration parent is skipped, including nested work. Check skip counts, not just process exit.
4. Repeat the non-emitting compiler commands above separately. The server runner does not type-check production source. The two lockfiles and local scan changes matter if another checkout gives different results.

## What to debug first

- Unknown network call: stop, identify the missing stub and keep credentials absent. A local page or dev server is not automatically safe. Do not log payloads or authorization headers.
- Mongo startup failure: confirm a real local executable, writable temp directory, unoccupied loopback port and successful replica-set initiation. A standalone database is not a substitute for transaction tests.
- Endpoint discrepancy: compare [test mounts](../server/test/backend.test.cjs#L310) with [actual mounts](../server/src/index.ts#L105). This harness constructs another Express app. It does not exercise every production middleware, CORS rule, limiter, raw-body capture, route prefix or worker bootstrap.
- Provider discrepancy: check mocked input shape, result status, expiry and retry predicates. HTTP mock success is not a delivered email, completed transfer, real verification, accurate classification or successful phone reconstruction.

## Next test cases, not run

| Priority | Fixture | Assertion |
|---|---|---|
| First | Real nested reviews router under its parent in a loopback-only harness | Eligible future vs past, correct parent ID, one insertion and duplicate denial. |
| First | Two serious reports then dismiss both | Last dismissal restores only if otherwise eligible; original reporter details survive staff notes. |
| First | Lost response during account suspension | Desired inactive state survives a retry and previous sessions do not revive. |
| First | Pending fee older than reconciliation window; released without recipient | Report stuck work explicitly. Exercise lister/admin retry after destination setup without sending funds. |
| Next | Mixed campuses, stale rooms and 13+ results | Stable global order and consistent public eligibility for browse, alerts, profiles and bookmarks. |
| Next | Role switch during delayed API failure | No previous-account cache or logout from stale failure. Browser traffic fully intercepted. |
| Next | Repeated anonymous reads and large synthetic thread | Measure page and inbox bytes, DB reads, p95 and unbounded arrays. |
| Later | Local fake archives and renderer fixtures | Malformed archive, capped size, revoked preview and device fallback. No live provider request. |

Each [feature guide](FEATURE_INVENTORY.md) includes its own proposed exercise. Only the command ledger above is an executed result.
