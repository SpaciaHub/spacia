# Trust reports and consequences

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**P** · Listing/user reporting, auto-flag logic, admin dispositions. Chat report tested, but staff see references, not a private photo viewer.

**Purpose.** Escalate unsafe listings and preserve a decision trail while avoiding takedown by a single repeated reporter.

## 1. Architecture and rationale

**In plain English:** Submit report. Count serious distinct reporters. Flag when threshold met. Staff resolves or dismisses case.

**Engineering lens:** distinct aggregation, state transitions, transactional consistency.

**Inferred rationale:** Counting reporters rather than reports limits simple duplicates.

```mermaid
flowchart LR
  A["Reporter and admin"] --> B["Report handlers"]
  B --- D["Report and Listing"]
  B --- C0["reports.controller · creates cases"]
  B --- C1["reportConsequences · flags and restores rooms"]
  B --- C2["messages.controller · reportPhoto identifies evidence"]
  B --- C3["[id] page · student report action"]
```

## 2. Files and dependencies

- [src/app/(admin)/admin/reports/page.tsx](../../src/app/%28admin%29/admin/reports/page.tsx) : Related client surface (ReportsContent, AdminReportsPage).
- [server/src/controllers/admin.controller.ts](../../server/src/controllers/admin.controller.ts#L306) : `updateReport`; applies the requested moderation consequence and then persists the review.
- [server/src/controllers/reports.controller.ts](../../server/src/controllers/reports.controller.ts) : creates cases.
- [server/src/utils/reportConsequences.ts](../../server/src/utils/reportConsequences.ts) : flags and restores rooms.
- [server/src/controllers/messages.controller.ts](../../server/src/controllers/messages.controller.ts) : reportPhoto identifies evidence.
- [src/app/(main)/listings/[id]/page.tsx](../../src/app/%28main%29/listings/%5Bid%5D/page.tsx) : student report action.

**Git evidence.** 14d8ece Add report consequences; selected changed files: `server/src/controllers/admin.controller.ts`, `server/src/controllers/reports.controller.ts`, `server/src/utils/reportConsequences.ts`, `src/app/(admin)/admin/reports/page.tsx`. Inspect with `git show --stat 14d8ece`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Reporter and admin
  participant B as Report handlers
  participant C as Report and Listing
  A->>B: File serious report
  B->>C: Store case and count distinct reporters
  B->>C: Flag eligible target if threshold met
  A->>B: Staff dismisses case
  B->>C: Check for remaining reports before saving dismissal
  C-->>B: Count still includes current case
  B->>C: Save disposition
  B-->>A: Reviewed case with possible stale listing flag
```

**Read lines 306-315 in [server/src/controllers/admin.controller.ts](../../server/src/controllers/admin.controller.ts#L306):**

```ts
    let action_taken = ''
    if (status === 'resolved') {
      action_taken = await applyReportConsequences(existing.reported_listing_id, existing.reason, true)
    } else if (status === 'dismissed') {
      action_taken = await restoreListingIfClear(existing.reported_listing_id)
    }

    const report = await Report.findByIdAndUpdate(
      req.params.id,
      { status, notes, action_taken, reviewed_by: req.user!.id },
```

Follow the order of effects: restoration reads the old case before the case update is issued.

## 4. Persistence and queries

Report can reference User, Listing, Conversation and a message/photo. Two distinct open serious reporters can flag a listing. Confirmed scam or fake listing also flags. Restore checks publication eligibility and pending, reviewing or resolved serious cases. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/admin.controller.ts](../../server/src/controllers/admin.controller.ts#L306) and the dependencies above). On dismissal restoreListingIfClear runs before saving the new status. The last open serious case still counts itself at reportConsequences.ts:38-44, potentially hiding a cleared room. Persist and recompute atomically with an audit trail. Also preserve reporter evidence separately: reports.controller.ts:31 and admin.controller.ts:315 both write notes.

## 6. Permissions and privacy

Authenticate reports and restrict disposition to staff. Do not infer general chat access from a case link. A reference to private media is not a general evidence browser.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** With an eligible fixture, submit two distinct serious cases, dismiss each and inspect count and status after each step. Compare the final listing with a recomputation after saving the dismissal. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. Do not infer end-to-end coverage from related backend tests.

## 8. Alternative design

**Proposal, not current behavior.** An append-only decision log and derived moderation state improve explainability but require replay and deterministic precedence rules.

## Check your understanding

1. What does the restoration count include before dismissal is persisted?
2. How many accounts are needed to trigger the automatic serious-report threshold?
3. What is the difference between a resolved serious report and a dismissed one?
4. Which two writes currently compete for the original reporter's notes?
5. How can clearing one case preserve an unrelated manual flag?
