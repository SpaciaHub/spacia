# Homepage, brand and routing

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**U** · Search handoff, login-aware List property, theme, motion, mobile navigation; editorial examples are not live listings.

**Purpose.** Get a visitor from a school search or a listing intent into the right task without a second signup.

## 1. Architecture and rationale

**In plain English:** Choose List property. Check context and token. Resolve destination. Show signup or new listing.

**Engineering lens:** hydration, event interception, URL state.

**Inferred rationale:** Checking local storage at click time bridges the gap before React restores the account.

```mermaid
flowchart LR
  A["Visitor"] --> B["useListPropertyAction"]
  B --- D["AuthContext and local storage"]
  B --- C0["SubFinalLanding · assembles the active landing sections"]
  B --- C1["useSearchSubmit · turns a search into navigation"]
  B --- C2["MobileTabBar · mobile destinations"]
```

## 2. Files and dependencies

- [src/app/page.tsx](../../src/app/page.tsx) : Related client surface (HomePage).
- [src/components/landing/useListPropertyAction.ts](../../src/components/landing/useListPropertyAction.ts#L12) : `handleClick`; chooses whether to intercept navigation when cached identity or a token is present.
- [src/components/landing-variants/subfinal/SubFinalLanding.tsx](../../src/components/landing-variants/subfinal/SubFinalLanding.tsx) : assembles the active landing sections.
- [src/components/landing-variants/shared/useSearchSubmit.ts](../../src/components/landing-variants/shared/useSearchSubmit.ts) : turns a search into navigation.
- [src/components/app/MobileTabBar.tsx](../../src/components/app/MobileTabBar.tsx) : mobile destinations.

**Git evidence.** 7b47964 Make sub-final the homepage; selected changed files: `src/app/page.tsx`, `src/components/landing-variants/subfinal/SubFinalLanding.tsx`. Inspect with `git show --stat 7b47964`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Visitor
  participant B as useListPropertyAction
  participant C as AuthContext and local storage
  A->>B: Choose List property
  B->>B: Check context and token
  B->>C: Resolve destination
  C-->>B: Result or failure
  B-->>A: Show signup or new listing
```

**Read lines 12-17 in [src/components/landing/useListPropertyAction.ts](../../src/components/landing/useListPropertyAction.ts#L12):**

```ts
  function handleClick(e: React.MouseEvent<HTMLAnchorElement>) {
    const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('token'))
    if (!user && !hasToken) {
      onNavigate?.()
      return
    }
```

HomePage delegates composition; this click branch lets a genuine guest follow the signup href but intercepts a locally restored session.

## 4. Persistence and queries

No home write. The search URL feeds discovery. AuthContext holds a cached User projection, not a new database session. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [src/components/landing/useListPropertyAction.ts](../../src/components/landing/useListPropertyAction.ts#L12) and the dependencies above). The hook treats any signed-in visitor as a prospective lister. A student can reach an unsuitable destination; offer a role-specific explanation and keep the API guard.

## 6. Permissions and privacy

A stored token can be stale. The destination and listing API still need role checks; displaying a button is not authorization.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Compare guest, agent, student and expired-session clicks during hydration in an offline browser harness. Inspect router destination and the first protected request. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. Do not infer end-to-end coverage from related backend tests.

## 8. Alternative design

**Proposal, not current behavior.** Server-resolved navigation with an HttpOnly session removes the hydration guess but adds server session and caching work.

## Check your understanding

1. Why does the click handler check both context and browser storage?
2. What changes between server output and the first hydrated click?
3. Which state should decide whether a signed-in student can actually publish?
4. How would you test a delayed auth restore without a real account?
5. Why should the ordinary href still work before React hydrates?
