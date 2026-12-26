# School directory, guides and requests

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · Browse schools even without rooms, alias lookup, school suggestions, admin review and real listing counts. Directory tests 330-355, 530-545. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Let users find a school before it has inventory and request an absent campus without changing existing codes.

## 1. Architecture and rationale

**In plain English:** Search a name. Match code or unique alias. Merge approved schools and inventory. Show school guide or request review.

**Engineering lens:** canonical keys, normalization, aggregate joins.

**Inferred rationale:** A bundled baseline plus approved rows avoids blocking a directory expansion on a data migration.

```mermaid
flowchart LR
  A["Visitor"] --> B["School directory service"]
  B --- D["Bundled directory and School"]
  B --- C0["schools.routes · requests and moderation"]
  B --- C1["directory · featured subset and lookup"]
  B --- C2["SchoolPicker · selection"]
  B --- C3["schools page · reviews submissions"]
  B --- C4["[slug] page · school guide"]
```

## 2. Files and dependencies

- [src/app/(main)/schools/page.tsx](../../src/app/%28main%29/schools/page.tsx) : Related client surface (SchoolsPage).
- [server/src/services/schools.ts](../../server/src/services/schools.ts#L32) : `identify`; resolves a canonical campus or rejects an ambiguous match.
- [server/src/routes/schools.routes.ts](../../server/src/routes/schools.routes.ts) : requests and moderation.
- [src/lib/directory.ts](../../src/lib/directory.ts) : featured subset and lookup.
- [src/components/SchoolPicker.tsx](../../src/components/SchoolPicker.tsx) : selection.
- [src/app/(admin)/admin/schools/page.tsx](../../src/app/%28admin%29/admin/schools/page.tsx) : reviews submissions.
- [src/app/(main)/schools/[slug]/page.tsx](../../src/app/%28main%29/schools/%5Bslug%5D/page.tsx) : school guide.

**Git evidence.** a743a5f Open school selection across Spacia with national directory, admin approvals and student demand; selected changed files: `server/src/routes/schools.routes.ts`, `server/src/services/schools.ts`, `src/app/(admin)/admin/schools/page.tsx`, `src/app/(main)/schools/[slug]/page.tsx`. Inspect with `git show --stat a743a5f`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Visitor
  participant B as School directory service
  participant C as Bundled directory and School
  A->>B: Search a name
  B->>B: Match code or unique alias
  B->>C: Merge approved schools and inventory
  C-->>B: Result or failure
  B-->>A: Show school guide or request review
```

**Read lines 32-39 in [server/src/services/schools.ts](../../server/src/services/schools.ts#L32):**

```ts
export function identify(schools: Campus[], value: string) {
  const q = normalize(value)
  if (!q) return
  const code = schools.find(s => normalize(s.code) === q)
  if (code) return code
  const matches = schools.filter(s => [s.name, ...s.aliases].some(key => normalize(key) === q))
  return matches.length === 1 ? matches[0] : undefined
}
```

Exact codes take precedence; a name or alias must have a unique normalized match.

## 4. Persistence and queries

School stores normalized suggestion keys and unique sparse codes. Listing.nearest_university and SchoolInterest.code are strings. publicDirectory aggregates real visible supply; zero is meaningful. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/services/schools.ts](../../server/src/services/schools.ts#L32) and the dependencies above). New rows start with empty gates, areas and aliases at services/schools.ts:28. Approved does not mean guide-complete. Provide an enrichment queue for newly approved codes.

## 6. Permissions and privacy

Public requests use name and city and a rate limit. Admin-only decisions protect canonical names; do not enter a personal address in a school suggestion.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Compare an existing alias, ambiguous alias, absent name and approved zero-room school. Trace identify, then check a legacy listing still contributes to the original code. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** A single database directory with immutable IDs removes dual-source collisions but needs a careful legacy string backfill.

## Check your understanding

1. Which should win if a code also resembles another school's alias?
2. Why does identify decline to resolve a nonunique alias?
3. How can a school appear publicly with a count of zero?
4. How would you prove a new approval preserves old listing filters?
5. Why would renaming a school code affect more than its guide?
