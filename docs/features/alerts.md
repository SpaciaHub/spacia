# Room alerts, inbox and digests

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · First publication, rent/type preferences, count, read, email, opt-out and weekly delivery. Simulated email 545-566, 610-663. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Notify interested students once when relevant real supply first appears.

## 1. Architecture and rationale

**In plain English:** Publish eligible room. Find pre-existing matching follows. Upsert inbox and optional due time. Recheck preference then send and mark.

**Engineering lens:** event fan-out, deduplication, leases, cursor pagination.

**Inferred rationale:** A durable listing marker and unique inbox records allow a worker to resume after partial completion.

```mermaid
flowchart LR
  A["Publication worker"] --> B["Room alert service"]
  B --- D["Listing, interests and RoomAlert"]
  B --- C0["publication · firstPublication starts work"]
  B --- C1["alerts.routes · preferences and inbox"]
  B --- C2["AlertBell · unread indicator"]
  B --- C3["unsubscribe page · token opt-out"]
  B --- C4["email.service · sends digests"]
```

## 2. Files and dependencies

- [src/app/(main)/dashboard/alerts/page.tsx](../../src/app/%28main%29/dashboard/alerts/page.tsx) : Related client surface (Settings, AlertCenter, Empty).
- [server/src/services/room-alerts.ts](../../server/src/services/room-alerts.ts#L41) : `collectRoomAlerts`; matches interests existing on the publication date and stages inbox records.
- [server/src/services/publication.ts](../../server/src/services/publication.ts) : firstPublication starts work.
- [server/src/routes/alerts.routes.ts](../../server/src/routes/alerts.routes.ts) : preferences and inbox.
- [src/components/AlertBell.tsx](../../src/components/AlertBell.tsx) : unread indicator.
- [src/app/(main)/unsubscribe/page.tsx](../../src/app/%28main%29/unsubscribe/page.tsx) : token opt-out.
- [server/src/services/email.service.ts](../../server/src/services/email.service.ts) : sends digests.

**Git evidence.** 2b3a58d Deliver school room alerts, student inbox and campus demand for listers; selected changed files: `server/src/routes/alerts.routes.ts`, `server/src/services/email.service.ts`, `server/src/services/publication.ts`, `server/src/services/room-alerts.ts`. Inspect with `git show --stat 2b3a58d`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Publication worker
  participant B as Room alert service
  participant C as Listing, interests and RoomAlert
  A->>B: First activation has a pending marker
  B->>C: Select matching interests as of publication
  B->>C: Upsert unique inbox rows and finish collection
  B->>C: Lease due preference and recheck visibility
  B->>B: Attempt eligible mail with stable key
  B->>C: Mark sent or schedule retry
```

**Read lines 41-48 in [server/src/services/room-alerts.ts](../../server/src/services/room-alerts.ts#L41):**

```ts
    const interests = SchoolInterest.find({
      code: room.nearest_university, createdAt: { $lte: published },
    }).cursor()
    for await (const sub of interests) {
      if (!matches(sub, room)) continue
      const due = sub.emailSince && sub.emailSince <= published && sub.frequency !== 'off'
        ? sub.frequency === 'weekly' ? nextDigest(published) : published
        : undefined
```

Only interests existing by publication time enter this loop. Eligibility for inbox and for sending email are different decisions.

## 4. Persistence and queries

Listing.alerts_processed and published_at drive collection. RoomAlert is unique on student and listing. SchoolInterest has emailSince, frequency and mailLease. Reads use descending ID, 30 plus lookahead. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/services/room-alerts.ts](../../server/src/services/room-alerts.ts#L41) and the dependencies above). Mail acceptance precedes updating emailed at lines 102-114. A crash can replay work. Check provider idempotency retention and monitor stuck leases rather than promising exactly-once delivery.

## 6. Permissions and privacy

Mail requires a verified active student at delivery. An unsubscribe token is a capability. Count and read-all queries must stay scoped to the session.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Run collection twice against one fixture, opt out before delivery, then exercise a weekly case across its due boundary. Compare inbox count, due, failures and mocked sends. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** A broker and transactional outbox improve independent scaling but introduce queue operations, replay and ordering work.

## Check your understanding

1. Why can an inbox row exist without any due email?
2. How does createdAt affect eligibility for a newly published room?
3. What prevents an edit from producing a second publication event?
4. Why recheck preference and visibility after claiming a lease?
5. How would a worker recover after writing half a campus's inbox rows?
