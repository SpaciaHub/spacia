# Search, filtering and sorting

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · Text, school, gate, room, price, cost, amenities, distance and owner filters, pagination and demo fallback. Selected filter tests 530-545. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Help students compare affordable rooms near a gate without mixing demos into real results.

## 1. Architecture and rationale

**In plain English:** Choose school and filters. Build visibility and price predicates. Sort and page in MongoDB. Enrich trust and reorder page.

**Engineering lens:** query composition, sorting, offset pagination.

**Inferred rationale:** Putting visibility in the initial query keeps page counts and returned rows more consistent than filtering in React.

```mermaid
flowchart LR
  A["Student"] --> B["Listing query handler"]
  B --- D["Listing and trust data"]
  B --- C0["SfFilters · filter controls"]
  B --- C1["SfListingCard · room card"]
  B --- C2["publication · visibility predicate"]
  B --- C3["listerTrust · trust enrichment"]
```

## 2. Files and dependencies

- [src/app/(main)/listings/page.tsx](../../src/app/%28main%29/listings/page.tsx) : Related client surface (ListingsContent, ListingsPage).
- [server/src/controllers/listings.controller.ts](../../server/src/controllers/listings.controller.ts#L157) : `getListings`; queries one sorted page and enriches it with trust data.
- [src/components/listings/sf/SfFilters.tsx](../../src/components/listings/sf/SfFilters.tsx) : filter controls.
- [src/components/listings/sf/SfListingCard.tsx](../../src/components/listings/sf/SfListingCard.tsx) : room card.
- [server/src/services/publication.ts](../../server/src/services/publication.ts) : visibility predicate.
- [server/src/utils/listerTrust.ts](../../server/src/utils/listerTrust.ts) : trust enrichment.

**Git evidence.** 928a046 Add campus gate search; selected changed files: `server/src/controllers/listings.controller.ts`, `src/app/(main)/listings/page.tsx`. Inspect with `git show --stat 928a046`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Student
  participant B as Listing query handler
  participant C as Listing and trust data
  A->>B: Choose school and filters
  B->>B: Build visibility and price predicates
  B->>C: Sort and page in MongoDB
  C-->>B: Result or failure
  B-->>A: Enrich trust and reorder page
```

**Read lines 157-164 in [server/src/controllers/listings.controller.ts](../../server/src/controllers/listings.controller.ts#L157):**

```ts
      .populate('landlord_id', 'full_name verification_status avatar_url')
      .sort(sortMap[sort as string] || sortMap.newest)
      .skip(skip)
      .limit(pageSize)

    const total = await Listing.countDocuments(filter)
    const trustedListings = await attachListerTrust(listings)
    trustedListings.forEach((l: any) => { l.is_stale = isStaleListing(l) })
```

The database already returned a page before trust enrichment runs. A later in-memory sort cannot promote an item from outside that page.

## 4. Persistence and queries

getListings reads active inventory from eligible owners. Filters include annual rent, move-in cost, walk, amenities, gate and direct owner. A matching real row suppresses demos. Count and page are separate queries. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/listings.controller.ts](../../server/src/controllers/listings.controller.ts#L157) and the dependencies above). At lines 157-177 skip and limit precede verified sorting. A fresher high-score room can remain behind an inferior first page. Compute a stable sortable key before pagination and add an ID tiebreaker.

## 6. Permissions and privacy

Public projections must not contain private owner fields. Escape search input, bound page sizes, and expect expensive broad matches even with escaped regex.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Use a fixture of 13 rooms with a strong oldest room. Compare verified results at limits 12 and 13, inspect the first skipped row and repeat with live_only. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** A search index improves faceting and ranking but introduces synchronization lag and index operating costs.

## Check your understanding

1. Can the thirteenth room be the highest-ranked match?
2. Which part of the filter keeps suppressed owners out of the total count?
3. How do live_only and no real matches interact?
4. What two page sizes would expose ranking after pagination?
5. How would two equally priced rooms get a stable order?
