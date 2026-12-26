# Housing Copilot

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**U** · Local parsing and rules score a bounded candidate set; no chat model call. UI and recommendation API exist.

**Purpose.** Help students express constraints in ordinary language and receive a small shortlist.

## 1. Architecture and rationale

**In plain English:** Enter prompt. Parse budget and preferences. Query up to thirty candidates. Score and show at most five.

**Engineering lens:** lexical parsing, heuristics, top-k retrieval.

**Inferred rationale:** Deterministic rules explain cheap matches without sending a free-text housing prompt to a model.

```mermaid
flowchart LR
  A["Student"] --> B["Copilot controller"]
  B --- D["Directory and public inventory"]
  B --- C0["schools · mentionedSchool resolves campus"]
  B --- C1["publication · limits candidates"]
  B --- C2["api · recommendation request"]
```

## 2. Files and dependencies

- [src/app/(main)/copilot/page.tsx](../../src/app/%28main%29/copilot/page.tsx) : Related client surface (CopilotPage).
- [server/src/controllers/copilot.controller.ts](../../server/src/controllers/copilot.controller.ts#L186) : `recommendListings`; turns a prompt into preferences and scores a bounded set of listings.
- [server/src/services/schools.ts](../../server/src/services/schools.ts) : mentionedSchool resolves campus.
- [server/src/services/publication.ts](../../server/src/services/publication.ts) : limits candidates.
- [src/lib/api.ts](../../src/lib/api.ts) : recommendation request.

**Git evidence.** b2002c0 Add housing copilot; selected changed files: `server/src/controllers/copilot.controller.ts`, `src/app/(main)/copilot/page.tsx`, `src/lib/api.ts`. Inspect with `git show --stat b2002c0`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Student
  participant B as Copilot controller
  participant C as Directory and public inventory
  A->>B: Enter prompt
  B->>B: Parse budget and preferences
  B->>C: Query up to thirty candidates
  C-->>B: Result or failure
  B-->>A: Score and show at most five
```

**Read lines 186-193 in [server/src/controllers/copilot.controller.ts](../../server/src/controllers/copilot.controller.ts#L186):**

```ts
    const ranked = listings
      .map((listing) => {
        const plain = listing.toObject()
        const scoring = scoreListing(plain, prefs)
        return { listing: plain, ...scoring }
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
```

Scores are calculated before slicing the five winners, but only for the candidates retrieved earlier.

## 4. Persistence and queries

recommendListings uses Listing and directory data, with bounded fallback queries at lines 160-183. Summary and suggested questions are composed in code. No prompt collection found. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/copilot.controller.ts](../../server/src/controllers/copilot.controller.ts#L186) and the dependencies above). Ranking only the first candidate window can omit a better fit. Measure recall against all synthetic matches, label fallback constraints and disclose any demo rows.

## 6. Permissions and privacy

Public endpoint, so keep prompts free of identities. A recommendation is not proof of availability. Apply the same visibility and demo expectations as browse.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Compare a shorthand budget, a full annual amount and two school names. Inspect parseBudget, parsePreferences, candidate count and the per-listing score breakdown. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. Do not infer end-to-end coverage from related backend tests.

## 8. Alternative design

**Proposal, not current behavior.** A structured parser with explicit confirmation improves ambiguity handling. An LLM parser adds variability, cost and a new privacy boundary.

## Check your understanding

1. Which candidate falls outside a perfect scoring algorithm's reach?
2. What is the distinction between the retrieval filter and the scoring function?
3. How can rent and total move-in cost lead to different recommendations?
4. Which fictional prompt would help you test fallback behavior?
5. How would you report that a suggested room exceeds a strict budget?
