# School interest and lister demand

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · Student follow/unfollow and aggregate lister demand. Role/count checks 406-424. Not a contact list. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Show agents which campuses need supply without selling student contact lists.

## 1. Architecture and rationale

**In plain English:** Follow a school. Upsert one interest. Join active student accounts. Show aggregate demand.

**Engineering lens:** many-to-many edges, unique keys, aggregation.

**Inferred rationale:** Grouping on the server gives listers useful counts without sending the underlying student rows.

```mermaid
flowchart LR
  A["Student then lister"] --> B["Schools and alerts routers"]
  B --- D["SchoolInterest and User"]
  B --- C0["SchoolInterest · follow controls"]
  B --- C1["schools.routes · interest reads and writes"]
  B --- C2["schools page · staff demand view"]
```

## 2. Files and dependencies

- [src/app/(main)/dashboard/demand/page.tsx](../../src/app/%28main%29/dashboard/demand/page.tsx) : Related client surface (Demand, DemandPage).
- [server/src/routes/alerts.routes.ts](../../server/src/routes/alerts.routes.ts#L29) : `GET /demand`; filters and groups active student interests for the lister demand endpoint.
- [src/components/SchoolInterest.tsx](../../src/components/SchoolInterest.tsx) : follow controls.
- [server/src/routes/schools.routes.ts](../../server/src/routes/schools.routes.ts) : interest reads and writes.
- [src/app/(admin)/admin/schools/page.tsx](../../src/app/%28admin%29/admin/schools/page.tsx) : staff demand view.

**Git evidence.** 2b3a58d Deliver school room alerts, student inbox and campus demand for listers; selected changed files: `server/src/routes/alerts.routes.ts`, `src/app/(main)/dashboard/demand/page.tsx`, `src/components/SchoolInterest.tsx`. Inspect with `git show --stat 2b3a58d`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Student then lister
  participant B as Schools and alerts routers
  participant C as SchoolInterest and User
  A->>B: Follow a school
  B->>B: Upsert one interest
  B->>C: Join active student accounts
  C-->>B: Result or failure
  B-->>A: Show aggregate demand
```

**Read lines 29-35 in [server/src/routes/alerts.routes.ts](../../server/src/routes/alerts.routes.ts#L29):**

```ts
  const counts = await SchoolInterest.aggregate([
    { $lookup: { from: User.collection.name, localField: 'student', foreignField: '_id', as: 'account' } },
    { $match: { 'account.is_active': true, 'account.role': 'student' } },
    { $group: { _id: '$code', students: { $sum: 1 } } },
    { $project: { _id: 0, code: '$_id', students: 1 } },
    { $sort: { students: -1, code: 1 } },
  ])
```

The projection discards joined accounts after the active-student filter. The output is counts, not a lead list.

## 4. Persistence and queries

SchoolInterest has a unique code and student index. Lister counts join User, require active students, group by code and project counts. Admin review is a separate aggregation. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/routes/alerts.routes.ts](../../server/src/routes/alerts.routes.ts#L29) and the dependencies above). The lookup joins accounts on every demand read. With many follows this can be expensive. Profile first, then consider a cached count with suspension invalidation and minimum reporting sizes.

## 6. Permissions and privacy

Students manage only their own edges. Agents and landlords can read the aggregate. Small counts still reveal changes in sparse communities.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Follow twice with one synthetic account and once with another. Suspend one and compare counts before and after. Inspect the JSON for accidental identifiers. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** Materialized counters speed the dashboard but require reconciliation after deletes and role or status changes.

## Check your understanding

1. How could one new follower be identifiable from two anonymous count snapshots?
2. Which aggregation stage excludes suspended students?
3. Why do two follows from one student not count twice?
4. Which query would you profile before adding a materialized counter?
5. What would a renamed code do to previously stored interest counts?
