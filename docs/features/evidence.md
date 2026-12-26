# AI listing photo analysis

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · Owner-scoped evidence staging, reindexing, reanalysis and provider failure paths with synthetic data 425-505, 588-609. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Tell students which details the images appear to show without awarding credit for a lister's unchecked claim.

## 1. Architecture and rationale

**In plain English:** Upload ordinary photos. Validate provider response by image. Stage owner and URL evidence. Reindex into final Listing order.

**Engineering lens:** structured model output, caching, referential integrity.

**Inferred rationale:** Mapping by image URL before indexing keeps category evidence aligned after reordering.

```mermaid
flowchart LR
  A["Lister or reviewer"] --> B["Photo analysis service"]
  B --- D["Vision adapter and PhotoCheck"]
  B --- C0["upload.controller · initiates checks"]
  B --- C1["listings.controller · rebuilds evidence on save"]
  B --- C2["admin.controller · reanalysis"]
  B --- C3["photoEvidence · deduplicates categories"]
```

## 2. Files and dependencies

- [src/components/listings/PhotoUploader.tsx](../../src/components/listings/PhotoUploader.tsx) : Related client surface (PhotoUploader).
- [server/src/services/ai-proof.service.ts](../../server/src/services/ai-proof.service.ts#L190) : `savedPhotoCheck`; maps fresh or retained detections onto the new photo order.
- [server/src/controllers/upload.controller.ts](../../server/src/controllers/upload.controller.ts) : initiates checks.
- [server/src/controllers/listings.controller.ts](../../server/src/controllers/listings.controller.ts) : rebuilds evidence on save.
- [server/src/controllers/admin.controller.ts](../../server/src/controllers/admin.controller.ts) : reanalysis.
- [server/src/utils/photoEvidence.ts](../../server/src/utils/photoEvidence.ts) : deduplicates categories.

**Git evidence.** 9095ae2 Use photo-level AI evidence for listing checks and ProofRank; selected changed files: `server/src/controllers/listings.controller.ts`, `server/src/controllers/upload.controller.ts`, `server/src/services/ai-proof.service.ts`, `server/src/utils/photoEvidence.ts`. Inspect with `git show --stat 9095ae2`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Lister or reviewer
  participant B as Photo analysis service
  participant C as Vision adapter and PhotoCheck
  A->>B: Upload ordinary photos
  B->>B: Validate provider response by image
  B->>C: Stage owner and URL evidence
  C-->>B: Result or failure
  B-->>A: Reindex into final Listing order
```

**Read lines 190-198 in [server/src/services/ai-proof.service.ts](../../server/src/services/ai-proof.service.ts#L190):**

```ts
  const unseen = photos.filter(url => !checked.has(url))
  if (unseen.length) {
    const staged = await PhotoCheck.find({ owner, url: { $in: unseen }, expiresAt: { $gt: new Date() } }).lean()
    for (const row of staged) checked.set(row.url, row.detected)
  }
  return assessment(photos.flatMap((url, i) => {
    const found = checked.get(url)
    return found ? [{ photo: i + 1, detected: photoAreas.filter(key => found.includes(key)) }] : []
  }), photos.length)
```

The map stores checks by owner-scoped URL and reconstructs one-based indexes for the final ordered media.

## 4. Persistence and queries

PhotoCheck stores owner, URL, detected labels and expiry with seven-day staging and TTL. savedPhotoCheck also reuses previous OpenAI rows. Evidence is one-based and stored in Listing.ai_proof. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/services/ai-proof.service.ts](../../server/src/services/ai-proof.service.ts#L190) and the dependencies above). URL identity assumes content stability. Replacing bytes at the same URL can preserve stale evidence. Require immutable asset versions and invalidate on content changes. Preserve useful prior checks when a provider fails.

## 6. Permissions and privacy

Only approved image sources enter the listing analysis path. Images, not listing claims, are model inputs. Manual/unavailable is not evidence of absence. Keep private chat evidence separate.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Use a provider double returning reordered, malformed, duplicate and timed-out results. Swap the first and last URLs, change owner and expire cache. Compare photo numbers and summary without logging images. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** A queued inference worker with content digests reduces duplicate calls and request latency but needs pending UI and result versioning.

## Check your understanding

1. Which check prevents a late cache eviction from extending a staged result's validity?
2. Why is the cache keyed by owner and URL rather than image position?
3. When do old photo numbers need to be rebuilt?
4. How would you differentiate a malformed model result from a photo containing no requested evidence?
5. Which evidence would you keep after a failed reanalysis?
