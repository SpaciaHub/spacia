# Bookmarks and comparison

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**U** · Student saves in Mongo, filtered list and client comparison of two or three rooms. No dedicated workflow test found.

**Purpose.** Help students keep a shortlist and compare two or three rooms by cost and distance.

## 1. Architecture and rationale

**In plain English:** Tap bookmark. Read current membership. Pull or add ID on User. Filter visible rooms and compare locally.

**Engineering lens:** set membership, idempotency, derived UI.

**Inferred rationale:** An embedded array keeps a modest list cheap to retrieve and comparison needs no extra writes.

```mermaid
flowchart LR
  A["Student"] --> B["Saved controller and compare UI"]
  B --- D["User and visible listings"]
  B --- C0["api · saved IDs and toggle"]
  B --- C1["[id] page · bookmark action"]
  B --- C2["publication · filters returned supply"]
```

## 2. Files and dependencies

- [src/app/(main)/dashboard/saved/page.tsx](../../src/app/%28main%29/dashboard/saved/page.tsx) : Related client surface (SavedContent, SavedPage).
- [server/src/controllers/saved.controller.ts](../../server/src/controllers/saved.controller.ts#L39) : `toggleSaved`; reads saved membership then selects a set insertion or removal.
- [src/lib/api.ts](../../src/lib/api.ts) : saved IDs and toggle.
- [src/app/(main)/listings/[id]/page.tsx](../../src/app/%28main%29/listings/%5Bid%5D/page.tsx) : bookmark action.
- [server/src/services/publication.ts](../../server/src/services/publication.ts) : filters returned supply.

**Git evidence.** beeff85 Add admin login page, fix saved listings, wire landing search redirect; selected changed files: `src/app/(main)/dashboard/saved/page.tsx`. Inspect with `git show --stat beeff85`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Student
  participant B as Saved controller and compare UI
  participant C as User and visible listings
  A->>B: Tap bookmark
  B->>B: Read current membership
  B->>C: Pull or add ID on User
  C-->>B: Result or failure
  B-->>A: Filter visible rooms and compare locally
```

**Read lines 39-45 in [server/src/controllers/saved.controller.ts](../../server/src/controllers/saved.controller.ts#L39):**

```ts
    const saved = user.saved_listings || []
    const isSaved = saved.some((id: any) => id.toString() === listingId)

    await User.findByIdAndUpdate(userId, isSaved
      ? { $pull: { saved_listings: listingId } }
      : { $addToSet: { saved_listings: listingId } }
    )
```

The database operators avoid duplicate set members. They do not make a read-then-invert command safe to retry.

## 4. Persistence and queries

User.saved_listings references Listing. getSavedIds reads identifiers; getSaved applies publicListings. SavedContent derives selected rows; toggleCompare caps local selection at three. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/saved.controller.ts](../../server/src/controllers/saved.controller.ts#L39) and the dependencies above). The toggle reads then writes without validating the target. Retried clicks may invert intent and orphan IDs can accumulate. Use explicit desired state and validate visibility on add.

## 6. Permissions and privacy

Student-only handlers use the session ID. An identifier is not a grant to see an unavailable listing. Avoid exposing saved lists on shared accounts.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Simulate rapid double clicks, remove a listing from public results and compare IDs to visible cards. Check that selecting a fourth card leaves three selected. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. Do not infer end-to-end coverage from related backend tests.

## 8. Alternative design

**Proposal, not current behavior.** A separate bookmark collection supports indexed pagination and timestamps but costs another query or join.

## Check your understanding

1. Why is a set insertion idempotent while toggling is not?
2. Which values are persisted and which are lost on reload?
3. Why can the saved ID count exceed the visible room count?
4. How would two concurrent removals behave compared with a retried toggle?
5. What should happen to a saved ID after its owner is suspended?
