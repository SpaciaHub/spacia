# ProofRank and trust badges

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · Progressive verified photo points, freshness, fees and risk weights. Focused tests 68-89, not ranking calibration. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Help students prioritize inspection without equating a score to a guarantee.

## 1. Architecture and rationale

**In plain English:** Collect trust and listing fields. Accept valid distinct evidence. Apply weights and clamp score. Display tier reasons and warnings.

**Engineering lens:** weighted sums, set uniqueness, saturation.

**Inferred rationale:** Explicit contributions can be tested and explained without training a risk model.

```mermaid
flowchart LR
  A["Listing reader"] --> B["Trust scoring utilities"]
  B --- D["Evidence and owner summaries"]
  B --- C0["proofRank · buildProofRank scores and explains"]
  B --- C1["listerTrust · injects trust"]
  B --- C2["photoEvidence · client evidence helper"]
  B --- C3["[id] page · displays evidence"]
```

## 2. Files and dependencies

- [src/components/listings/sf/listing-utils.ts](../../src/components/listings/sf/listing-utils.ts) : Related client surface.
- [server/src/utils/photoEvidence.ts](../../server/src/utils/photoEvidence.ts#L14) : `photoEvidence`; collects the first valid image index per detected category.
- [server/src/utils/proofRank.ts](../../server/src/utils/proofRank.ts) : buildProofRank scores and explains.
- [server/src/utils/listerTrust.ts](../../server/src/utils/listerTrust.ts) : injects trust.
- [src/lib/photoEvidence.ts](../../src/lib/photoEvidence.ts) : client evidence helper.
- [src/app/(main)/listings/[id]/page.tsx](../../src/app/%28main%29/listings/%5Bid%5D/page.tsx) : displays evidence.

**Git evidence.** 3a03638 Score individual photo detections and improve verification, emails and signed-in navigation; selected changed files: `server/src/utils/photoEvidence.ts`, `server/src/utils/proofRank.ts`, `src/components/listings/sf/listing-utils.ts`, `src/lib/photoEvidence.ts`. Inspect with `git show --stat 3a03638`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Listing reader
  participant B as Trust scoring utilities
  participant C as Evidence and owner summaries
  A->>B: Collect trust and listing fields
  B->>B: Accept valid distinct evidence
  B->>C: Apply weights and clamp score
  C-->>B: Result or failure
  B-->>A: Display tier reasons and warnings
```

**Read lines 14-22 in [server/src/utils/photoEvidence.ts](../../server/src/utils/photoEvidence.ts#L14):**

```ts
  const proof = listing.ai_proof
  const seen = new Map<PhotoArea, number>()
  if (proof?.provider !== 'openai') return seen
  for (const item of proof.evidence ?? []) {
    if (!Number.isInteger(item.photo) || !listing.photos?.[item.photo - 1]) continue
    for (const key of photoAreas) {
      if (item.detected.includes(key) && !seen.has(key)) seen.set(key, item.photo)
    }
  }
```

Only valid photo positions from the expected provider count. The map records the first matching photo for each area.

## 4. Persistence and queries

No rank collection. Read Listing, populated owner and aggregated trust. Photo areas add bedroom 3, bathroom 3, kitchen 2, entrance 2, water source 3, meter 2 once each. Base 18; thresholds 50, 70, 85. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/utils/photoEvidence.ts](../../server/src/utils/photoEvidence.ts#L14) and the dependencies above). The 100 cap and tier thresholds can hide incremental evidence. Missing trust can look like no reports at proofRank.ts:66. Expose contributions and distinguish unknown trust from established history.

## 6. Permissions and privacy

Self-reported room_proof is not model evidence. A manual visit, identity approval and AI classification mean different things. Keep server-owned signals out of write input.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Hand-score two bedrooms versus bedroom plus bathroom on otherwise identical fixtures. Compare a near-cap and low-score room. Inspect reasons, not just the displayed tier. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** A calibrated risk model might improve ordering with reliable outcomes, but it needs ground truth, drift checks and explanations.

## Check your understanding

1. Why might adding a third bedroom photo add no points?
2. How does a repeated category affect the evidence map?
3. What is the largest total contribution from all six distinct areas?
4. Which missing trust input could be mistaken for an absence of reports?
5. What change would reduce false certainty without changing a score?
