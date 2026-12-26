# One-time pilot waiver

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · Agent request, admin approve/decline and first publication. Single slot, not one per agent. Conflict checks 505-545, 665-666. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Let one first agent publish an approved pilot room without collecting a listing fee.

## 1. Architecture and rationale

**In plain English:** Eligible agent requests waiver. Admin reviews current revision. Transaction reserves singleton and activates. First publication queues alerts.

**Engineering lens:** singleton keys, transactions, optimistic concurrency.

**Inferred rationale:** One reserved ID turns a global business limit into a write conflict rather than a count race.

```mermaid
flowchart LR
  A["Agent and admin"] --> B["Pilot handlers"]
  B --- D["Listing and PilotWaiver"]
  B --- C0["new page · pilot request"]
  B --- C1["listings.controller · agent checks"]
  B --- C2["publication · eligibility and first alert"]
  B --- C3["verification.controller · manual verification route"]
```

## 2. Files and dependencies

- [src/app/(admin)/admin/listings/page.tsx](../../src/app/%28admin%29/admin/listings/page.tsx) : Related client surface (AdminListingsContent, AdminListingsPage).
- [server/src/controllers/admin.controller.ts](../../server/src/controllers/admin.controller.ts#L370) : `decidePilot`; reviews a specific pending revision and reserves the waiver in a transaction.
- [src/app/(main)/dashboard/listings/new/page.tsx](../../src/app/%28main%29/dashboard/listings/new/page.tsx) : pilot request.
- [server/src/controllers/listings.controller.ts](../../server/src/controllers/listings.controller.ts) : agent checks.
- [server/src/services/publication.ts](../../server/src/services/publication.ts) : eligibility and first alert.
- [server/src/controllers/verification.controller.ts](../../server/src/controllers/verification.controller.ts) : manual verification route.

**Git evidence.** c3ee9ed Complete pilot agent verification, one-time listing waiver and lead flow; selected changed files: `server/src/controllers/admin.controller.ts`, `server/src/controllers/listings.controller.ts`, `server/src/controllers/verification.controller.ts`, `src/app/(main)/dashboard/listings/new/page.tsx`. Inspect with `git show --stat c3ee9ed`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Agent and admin
  participant B as Pilot handlers
  participant C as Listing and PilotWaiver
  A->>B: Eligible agent requests waiver
  B->>B: Admin reviews current revision
  B->>C: Transaction reserves singleton and activates
  C-->>B: Result or failure
  B-->>A: First publication queues alerts
```

**Read lines 370-379 in [server/src/controllers/admin.controller.ts](../../server/src/controllers/admin.controller.ts#L370):**

```ts
    const result = await mongoose.connection.transaction(async session => {
      const listing = await Listing.findOne({
        _id: req.params.id, updatedAt, status: 'pending', pilot_status: 'requested', is_demo: { $ne: true },
      }).session(session)
      if (!listing) return { error: 'Request changed. Refresh and review it again.' }
      if (decision === 'approved') {
        const issue = await publicationError(listing, session)
        if (issue) return { error: issue }
        if (listing.suspicious || await Payment.exists({ listing_id: listing._id }).session(session)) {
          return { error: 'Resolve flags or payments before approval.' }
```

The reviewed timestamp and pending state travel together in the database lookup. The same transaction later inserts the fixed waiver ID.

## 4. Persistence and queries

PilotWaiver uses a fixed _id with listing, lister and approver. Listing must still be pending and requested at its reviewed updatedAt. Existing payments or suspicious status block approval. Approval is not a Payment. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/admin.controller.ts](../../server/src/controllers/admin.controller.ts#L370) and the dependencies above). Deleting a winning room does not imply another slot. An operator may mistake a consumed waiver for a bug. Show the retained decision and a documented exception policy; never silently reset it.

## 6. Permissions and privacy

Requesting is not approval. Admin and verified active owner are separate roles. Manual identity review does not itself reserve the free slot.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Race two synthetic approvals and edit one during review. Assert at most one waiver row and one corresponding activation; a stale revision must return conflict. Inspect alerts_processed. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** A per-agent entitlement ledger scales promotions but needs quotas, expiry and prevention of repeated-account abuse.

## Check your understanding

1. Which write guarantees two agents cannot both receive the pilot entitlement?
2. Why must the request still have the reviewed updatedAt?
3. How do approval and payment interact on the same listing?
4. Which records should remain after one of two competing transactions aborts?
5. What if the approved pilot listing is later deleted?
