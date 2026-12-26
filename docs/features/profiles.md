# Public lister profiles and reputation

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**U** · Seller profile, trust aggregation, verification levels, public rooms. No independent profile contract test.

**Purpose.** Let a student evaluate the person offering a room across listings.

## 1. Architecture and rationale

**In plain English:** Open lister ID. Select active lister. Aggregate trust and visible portfolio. Remove private fields and return.

**Engineering lens:** projection, group aggregates, read models.

**Inferred rationale:** A public summary can expose reputation without exposing identity documents.

```mermaid
flowchart LR
  A["Profile visitor"] --> B["Public profile controller"]
  B --- D["User and trust summaries"]
  B --- C0["listerTrust · aggregates performance"]
  B --- C1["verificationLevels · derives verification labels"]
  B --- C2["publication · visible portfolio"]
```

## 2. Files and dependencies

- [src/app/(main)/listers/[id]/page.tsx](../../src/app/%28main%29/listers/%5Bid%5D/page.tsx) : Related client surface (ListerProfilePage).
- [server/src/controllers/listers.controller.ts](../../server/src/controllers/listers.controller.ts#L25) : `getListerProfile`; derives public verification levels and removes the restricted inputs.
- [server/src/utils/listerTrust.ts](../../server/src/utils/listerTrust.ts) : aggregates performance.
- [server/src/utils/verificationLevels.ts](../../server/src/utils/verificationLevels.ts) : derives verification labels.
- [server/src/services/publication.ts](../../server/src/services/publication.ts) : visible portfolio.

**Git evidence.** c6c9aac Add lister profiles and freshness warnings; selected changed files: `server/src/controllers/listers.controller.ts`, `src/app/(main)/listers/[id]/page.tsx`. Inspect with `git show --stat c6c9aac`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Profile visitor
  participant B as Public profile controller
  participant C as User and trust summaries
  A->>B: Open lister ID
  B->>B: Select active lister
  B->>C: Aggregate trust and visible portfolio
  C-->>B: Result or failure
  B-->>A: Remove private fields and return
```

**Read lines 25-34 in [server/src/controllers/listers.controller.ts](../../server/src/controllers/listers.controller.ts#L25):**

```ts
    const trustedListings = await attachListerTrust(listings)
    const trust_summary = trustMap.get(String(lister._id))
    const plainLister: any = lister.toObject()
    const verification_levels = buildVerificationLevels(plainLister, trust_summary)
    delete plainLister.phone
    delete plainLister.nin
    delete plainLister.verification_docs
    delete plainLister.verification_method
    delete plainLister.verification_id_checked
    delete plainLister.verification_authority_checked
```

The public labels are computed while private inputs are still available; sensitive properties are then removed.

## 4. Persistence and queries

User must be an active agent or landlord. Listing, Viewing, Review and Report contribute to summaries. Only the visible portfolio is returned. Empty history is possible. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/listers.controller.ts](../../server/src/controllers/listers.controller.ts#L25) and the dependencies above). Deleting private fields from a mutable object depends on future maintainers remembering every field. Return an explicit public DTO and snapshot its keys to reduce disclosure risk.

## 6. Permissions and privacy

The controller selects some sensitive fields internally to derive labels then deletes them. Never expose verification files, phone or NIN as part of the profile payload.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Compare a suspended account, a new lister and one with reviews. Assert exact public keys and verify hidden rooms do not appear. Measure aggregation calls for a long portfolio. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. Do not infer end-to-end coverage from related backend tests.

## 8. Alternative design

**Proposal, not current behavior.** A precomputed reputation summary reduces repeated grouping but needs invalidation after each relevant moderation or review change.

## Check your understanding

1. What should the profile reveal if an agent has never had an appointment?
2. Which inputs are needed to compute verification levels but not to display them?
3. How might a suspended lister affect public room counts?
4. What query cost grows with the size of an agent's portfolio?
5. How would you make adding a sensitive profile field fail a test?
