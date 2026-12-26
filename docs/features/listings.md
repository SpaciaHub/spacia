# Listing creation, editing and management

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · Pending drafts, cost computation, pins, owner edits, status and delete guards. Creation and edit tests 220-242, 435-463. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Turn a lister's room details into a consistent pending listing that can be maintained after publication.

## 1. Architecture and rationale

**In plain English:** Submit room and photos. Validate owner school stock and costs. Save pending or conditionally update. Choose checkout or pilot review.

**Engineering lens:** optimistic concurrency, derived data, invariant checking.

**Inferred rationale:** Computing cost centrally prevents trusting a browser-supplied total.

```mermaid
flowchart LR
  A["Lister"] --> B["Listing form and API"]
  B --- D["Listing, Payment and waiver"]
  B --- C0["edit page · edit flow"]
  B --- C1["listings page · owner inventory"]
  B --- C2["publication · eligibility checks"]
  B --- C3["ai-proof.service · maps photo evidence"]
```

## 2. Files and dependencies

- [src/app/(main)/dashboard/listings/new/page.tsx](../../src/app/%28main%29/dashboard/listings/new/page.tsx) : Related client surface (NewListingForm, NewListingPage).
- [server/src/controllers/listings.controller.ts](../../server/src/controllers/listings.controller.ts#L300) : `updateListing`; performs owner-scoped edits with stale-write protection and proof invalidation.
- [src/app/(main)/dashboard/listings/[id]/edit/page.tsx](../../src/app/%28main%29/dashboard/listings/%5Bid%5D/edit/page.tsx) : edit flow.
- [src/app/(main)/dashboard/listings/page.tsx](../../src/app/%28main%29/dashboard/listings/page.tsx) : owner inventory.
- [server/src/services/publication.ts](../../server/src/services/publication.ts) : eligibility checks.
- [server/src/services/ai-proof.service.ts](../../server/src/services/ai-proof.service.ts) : maps photo evidence.

**Git evidence.** 9b9d21d Make deposits and payouts recoverable, enforce listing verification and harden authentication; selected changed files: `server/src/controllers/listings.controller.ts`, `server/src/services/ai-proof.service.ts`, `server/src/services/publication.ts`, `src/app/(main)/dashboard/listings/[id]/edit/page.tsx`. Inspect with `git show --stat 9b9d21d`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Lister
  participant B as Listing form and API
  participant C as Listing, Payment and waiver
  A->>B: Submit room and photos
  B->>B: Validate owner school stock and costs
  B->>C: Save pending or conditionally update
  C-->>B: Result or failure
  B-->>A: Choose checkout or pilot review
```

**Read lines 300-307 in [server/src/controllers/listings.controller.ts](../../server/src/controllers/listings.controller.ts#L300):**

```ts
    const materialEdit = current.modifiedPaths().some(path =>
      !['status', 'availability_date', 'rooms_available'].includes(path) && !(firstPin && path.startsWith('location')))
    const listing = await Listing.findOneAndUpdate(
      { _id: current._id, landlord_id: req.user!.id, status: previousStatus, updatedAt: current.updatedAt },
      materialEdit ? { $set: { ...nextBody, proof_verified: false, visited_by_spacia: false } } : nextBody,
      { new: true, runValidators: true }
    )
    if (!listing) return res.status(409).json({ message: 'Listing changed. Refresh and try again.' })
```

This write rechecks the owner, status and modification timestamp, then applies a material-edit proof reset.

## 4. Persistence and queries

Listing links User. Total is annual price plus agency, agreement, caution, service and other fees, excluding transport. Material edits clear proof and visit; the first pin, status, stock and availability date are exceptions. Removal checks Payment and Reservation. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/listings.controller.ts](../../server/src/controllers/listings.controller.ts#L300) and the dependencies above). The update compares the server read to the write, not necessarily the version present when the form opened. A stale form can overwrite an earlier completed edit. Carry the original revision through the request.

## 6. Permissions and privacy

Owner ID comes from the session. Server removes protected fields. Agent accounts cannot self-declare direct ownership via lister_type.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Use two synthetic editors, change the title in one and submit the old form in the other. Compare timestamps, proof flags and computed totals. Try a status-only edit separately. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** A revisioned draft and published snapshot keep old approved details visible during review but complicate stock, payment and edit conflicts.

## Check your understanding

1. Would comparing the server's timestamp alone detect an old browser form?
2. How are transport and recurring rent treated in the total?
3. Why does the first map pin get different treatment from a changed pin?
4. How would you verify that a status-only edit preserves manual evidence?
5. How could a partial edit preserve one fee but accidentally lose another?
