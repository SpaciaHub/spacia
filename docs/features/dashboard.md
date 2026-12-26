# Dashboard, navigation and cached reads

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**U** · Role-aware MapRoom overview, mobile tabs, per-user SWR, error and retry surfaces. Older alternative components retained.

**Purpose.** Give each role a quick summary and let tabs recover after a temporary outage.

## 1. Architecture and rationale

**In plain English:** Open dashboard. Mount user-scoped cache. Fetch role-specific summaries. Render data or refresh notice.

**Engineering lens:** cache identity, stale-while-revalidate, retry budgets.

**Inferred rationale:** Partitioning by account avoids reusing one account's visible data after a switch.

```mermaid
flowchart LR
  A["Signed-in browser"] --> B["Main layout and useOverview"]
  B --- D["SWR and REST API"]
  B --- C0["MapRoom · overview layout"]
  B --- C1["overview-data · useOverview combines data"]
  B --- C2["useTabData · shared SWR usage"]
  B --- C3["api · retry classification and failed session event"]
```

## 2. Files and dependencies

- [src/app/(main)/dashboard/page.tsx](../../src/app/%28main%29/dashboard/page.tsx) : Related client surface (DashboardPage).
- [src/components/app/TabDataProvider.tsx](../../src/components/app/TabDataProvider.tsx#L15) : `TabDataProvider`; supplies an isolated cache provider keyed by account.
- [src/components/dashboard/map-room/MapRoom.tsx](../../src/components/dashboard/map-room/MapRoom.tsx) : overview layout.
- [src/components/dashboard/map-room/overview-data.ts](../../src/components/dashboard/map-room/overview-data.ts) : useOverview combines data.
- [src/lib/useTabData.ts](../../src/lib/useTabData.ts) : shared SWR usage.
- [src/lib/api.ts](../../src/lib/api.ts) : retry classification and failed session event.

**Git evidence.** 1c72b7f Recover dashboard reads after outages and handle rejected sessions; selected changed files: `src/components/app/TabDataProvider.tsx`, `src/lib/api.ts`. Inspect with `git show --stat 1c72b7f`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Signed-in browser
  participant B as Main layout and useOverview
  participant C as SWR and REST API
  A->>B: Open dashboard
  B->>B: Mount user-scoped cache
  B->>C: Fetch role-specific summaries
  C-->>B: Result or failure
  B-->>A: Render data or refresh notice
```

**Read lines 15-18 in [src/components/app/TabDataProvider.tsx](../../src/components/app/TabDataProvider.tsx#L15):**

```tsx
export default function TabDataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  return <SWRConfig key={user?.id ?? 'guest'} value={config}>{children}</SWRConfig>
}
```

Changing React keys remounts the cache boundary. Read the config above this excerpt to see cache provider and retry settings.

## 4. Persistence and queries

No Dashboard collection. User-specific endpoints read saved listings, conversations, appointments and owned listings. A failed refresh and an empty dataset are different states. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [src/components/app/TabDataProvider.tsx](../../src/components/app/TabDataProvider.tsx#L15) and the dependencies above). Several concurrent summaries can retry together after downtime. Measure burst size, deduplicate equivalent keys and keep cached data visibly stale rather than showing zero.

## 6. Permissions and privacy

SWR isolation is not an API permission. Never cache private responses in a shared proxy. Same-token checks prevent stale 401s from ending a newer login.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Mock one 503 followed by success, then switch users while an older request resolves. Inspect SWR keys, retries, fallback state and absence of the first account's records. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. Do not infer end-to-end coverage from related backend tests.

## 8. Alternative design

**Proposal, not current behavior.** A backend overview endpoint cuts request fan-out at the cost of coupling unrelated data and failure handling.

## Check your understanding

1. How should the tab behave if a late 401 belongs to the previous account?
2. Why is a React key useful only when the cache provider is also isolated?
3. What distinguishes no appointments from an unavailable appointments endpoint?
4. How would you measure the number of requests during outage recovery?
5. Which requests should not retry after a 403?
