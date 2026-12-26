# Public visibility and freshness

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · Active verified inventory, reconfirmation and stale/expiry logic. Reconfirm exercised 564; elapsed-time sweeps unverified. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Reduce wasted trips to rooms that are no longer on offer.

## 1. Architecture and rationale

**In plain English:** Confirm available. Age since confirmation. Remind then demote stale supply. Expire old active listings on sweep.

**Engineering lens:** temporal predicates, lazy batch updates, eventual consistency.

**Inferred rationale:** A throttled read-side sweep avoids a bulk update on every browse request.

```mermaid
flowchart LR
  A["Lister and browser"] --> B["Listing lifecycle"]
  B --- D["Listing timestamps"]
  B --- C0["listing-reminders.service · 25-day reminder"]
  B --- C1["publication · base read eligibility"]
  B --- C2["admin.controller · readiness thresholds"]
  B --- C3["proofRank · age-related points"]
```

## 2. Files and dependencies

- [src/app/(main)/dashboard/listings/page.tsx](../../src/app/%28main%29/dashboard/listings/page.tsx) : Related client surface (StatusPill, MetricTile, PayNowButton).
- [server/src/controllers/listings.controller.ts](../../server/src/controllers/listings.controller.ts#L32) : `expireStaleListings`; runs a throttled bulk expiry update when invoked by a read.
- [server/src/services/listing-reminders.service.ts](../../server/src/services/listing-reminders.service.ts) : 25-day reminder.
- [server/src/services/publication.ts](../../server/src/services/publication.ts) : base read eligibility.
- [server/src/controllers/admin.controller.ts](../../server/src/controllers/admin.controller.ts) : readiness thresholds.
- [server/src/utils/proofRank.ts](../../server/src/utils/proofRank.ts) : age-related points.

**Git evidence.** 4326f8a Demote stale listings instead of hiding; add re-confirm reminders; selected changed files: `server/src/controllers/listings.controller.ts`, `server/src/services/listing-reminders.service.ts`. Inspect with `git show --stat 4326f8a`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Lister and browser
  participant B as Listing lifecycle
  participant C as Listing timestamps
  A->>B: Confirm available
  B->>B: Age since confirmation
  B->>C: Remind then demote stale supply
  C-->>B: Result or failure
  B-->>A: Expire old active listings on sweep
```

**Read lines 32-40 in [server/src/controllers/listings.controller.ts](../../server/src/controllers/listings.controller.ts#L32):**

```ts
async function expireStaleListings() {
  // A bulk write on every page view is wasteful; once every 10 minutes is plenty.
  if (Date.now() - lastExpiryRun < 10 * 60 * 1000) return
  lastExpiryRun = Date.now()
  await Listing.updateMany(
    { status: 'active', availability_confirmed_at: { $lt: expireCutoff() } },
    { status: 'expired' }
  )
}
```

The timer lives in process memory. It limits the frequency of the bulk write, not how old a listing can appear to other readers.

## 4. Persistence and queries

Owner confirmation advances Listing.availability_confirmed_at. Active, verified-owner, positive-stock and five unique photo strings form base visibility. Age is applied separately. Expiry uses a less-than timestamp query. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/listings.controller.ts](../../server/src/controllers/listings.controller.ts#L32) and the dependencies above). Admin lines 43-44 and score lines 74-82 use 14 days, reminder 25, stale 30, expire 60. Missing timestamps and reads that skip the sweep can disagree. Name each threshold and test them together.

## 6. Permissions and privacy

Only the owner should reconfirm. Reconfirming does not prove a physical inspection. Recheck payment or waiver and owner eligibility on reactivation.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Freeze time at 14, 15, 25, 30, 31 and 61 days plus a missing timestamp. Compare search, direct visibility, score and admin count. Account for the ten-minute process throttle. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** A scheduled sweeper plus a shared read-time expiry predicate is more predictable but adds worker monitoring and query complexity.

## Check your understanding

1. Can a room be stale in the trust score but fresh in discovery?
2. Which clock and process variable govern the ten-minute throttle?
3. What happens to records with no availability timestamp?
4. How would you test the exact cutoff versus a millisecond past it?
5. How would a sleeping server change what the first visitor sees?
