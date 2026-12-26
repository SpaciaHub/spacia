# Student reviews and feedback

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**P** · GET uses id, but POST reads listing_id from params while the mount supplies id. Static blocker despite past-viewing logic.

**Purpose.** Give prospective tenants feedback from students eligible after a viewing.

## 1. Architecture and rationale

**In plain English:** Submit ratings after viewing. Resolve parent listing parameter. Check confirmed past visit. Intended insert and refresh average.

**Engineering lens:** route binding, referential integrity, composite uniqueness.

**Inferred rationale:** Linking a review to a confirmed appointment reduces unsolicited feedback without requiring a tenancy ledger.

```mermaid
flowchart LR
  A["Eligible student"] --> B["Nested review router"]
  B --- D["Review, Listing and Viewing"]
  B --- C0["index · mounts reviews with id"]
  B --- C1["reviews.routes · merges parent parameters"]
  B --- C2["viewings.controller · derives review availability"]
  B --- C3["listerTrust · aggregates reviews"]
```

## 2. Files and dependencies

- [src/app/(main)/listings/[id]/page.tsx](../../src/app/%28main%29/listings/%5Bid%5D/page.tsx) : Related client surface (StarRow, ListingDetailPage, Section).
- [server/src/controllers/reviews.controller.ts](../../server/src/controllers/reviews.controller.ts#L23) : `createReview`; attempts to resolve a parent listing and enforce viewing eligibility.
- [server/src/index.ts](../../server/src/index.ts) : mounts reviews with id.
- [server/src/routes/reviews.routes.ts](../../server/src/routes/reviews.routes.ts) : merges parent parameters.
- [server/src/controllers/viewings.controller.ts](../../server/src/controllers/viewings.controller.ts) : derives review availability.
- [server/src/utils/listerTrust.ts](../../server/src/utils/listerTrust.ts) : aggregates reviews.

**Git evidence.** a77ae98 Add trust verification features; selected changed files: `server/src/controllers/reviews.controller.ts`, `server/src/controllers/viewings.controller.ts`, `src/app/(main)/listings/[id]/page.tsx`. Inspect with `git show --stat a77ae98`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Eligible student
  participant B as Nested review router
  participant C as Review, Listing and Viewing
  A->>B: POST ratings to parent room route
  B->>B: Merged id differs from expected listing_id
  B->>C: Lookup with missing parent key
  C-->>B: Intended room not resolved
  B-->>A: Submission cannot follow intended success path
```

**Read lines 23-32 in [server/src/controllers/reviews.controller.ts](../../server/src/controllers/reviews.controller.ts#L23):**

```ts
export async function createReview(req: AuthRequest, res: Response) {
  try {
    const { listing_id } = req.params
    const student_id = req.user!.id

    const existing = await Review.findOne({ listing_id, student_id })
    if (existing) return res.status(400).json({ message: 'You have already reviewed this listing' })

    const listing = await Listing.findById(listing_id)
    if (!listing) return res.status(404).json({ message: 'Listing not found' })
```

The parent parameter name here differs from the read handler. Eligibility code later in this function cannot repair the missing lookup.

## 4. Persistence and queries

Review links Listing, User and Viewing. Unique listing_id and student_id allows one per listing. GET uses req.params.id and populates student name. Intended POST checks existing review and date, but the parent binding differs. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/reviews.controller.ts](../../server/src/controllers/reviews.controller.ts#L23) and the dependencies above). Blocking mismatch: index.ts:114 mounts :id; routes/reviews.routes.ts merges it; createReview reads listing_id instead. The intended room is not resolved. Align the parameter and add an integration test through the real mount, not only a handler test.

## 6. Permissions and privacy

The reviewer comes from auth, not input. Public names and free text need a publication policy. A past appointment does not establish attendance.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** In a disconnected test router mount the exact parent path and use a confirmed past fixture. Compare parameter keys in GET and POST. Expect the current POST not to create the intended row. Specify success once, duplicate rejection and future-date denial. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. Do not infer end-to-end coverage from related backend tests.

## 8. Alternative design

**Proposal, not current behavior.** A viewing-scoped review endpoint binds the verified event directly, but business rules must still decide whether repeated visits permit more reviews.

## Check your understanding

1. Why could a direct handler test pass even if the mounted route fails?
2. Which key survives mergeParams in this router?
3. Which data should establish the reviewer rather than trusting request input?
4. How would you distinguish a missing parent from a future appointment?
5. Which constraint still matters after the parameter is corrected?
