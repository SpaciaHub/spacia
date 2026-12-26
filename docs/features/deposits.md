# Reservations and deposit holds

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**P** · New secure requests deliberately refused. Existing reservation verification, held inventory and history retained. Synthetic race tests 245-305. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Protect prior reservation records while declining new student money until settlement is ready.

## 1. Architecture and rationale

**In plain English:** Attempt secure or receive old callback. Refuse new requests or verify old reference. Allocate eligible stock once or refund. Show historical reservation status.

**Engineering lens:** compensating transactions, stock allocation, feature gates.

**Inferred rationale:** Blocking initiation separately keeps historical callbacks and refunds recoverable.

```mermaid
flowchart LR
  A["Student or callback"] --> B["Reservation controller"]
  B --- D["Historical reservations and stock"]
  B --- C0["[id] page · historical callback polling"]
  B --- C1["payments.controller · webhook dispatch and reconciliation"]
  B --- C2["settlement · refund and payout state"]
```

## 2. Files and dependencies

- [src/app/(main)/dashboard/secured/page.tsx](../../src/app/%28main%29/dashboard/secured/page.tsx) : Related client surface (ListingCell, Title, StudentView).
- [server/src/controllers/reservations.controller.ts](../../server/src/controllers/reservations.controller.ts#L14) : `secureSpace`; refuses initiation; the separate legacy calculation supports earlier reservations.
- [src/app/(main)/listings/[id]/page.tsx](../../src/app/%28main%29/listings/%5Bid%5D/page.tsx) : historical callback polling.
- [server/src/controllers/payments.controller.ts](../../server/src/controllers/payments.controller.ts) : webhook dispatch and reconciliation.
- [server/src/services/settlement.ts](../../server/src/services/settlement.ts) : refund and payout state.

**Git evidence.** e39ff3f Add Secure this space deposit + escrow reservations; selected changed files: `server/src/controllers/reservations.controller.ts`, `src/app/(main)/listings/[id]/page.tsx`. Inspect with `git show --stat e39ff3f`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Student or callback
  participant B as Reservation controller
  participant C as Historical reservations and stock
  A->>B: New secure request
  B-->>A: 403 without database write
  A->>B: Separate historical verification
  B->>C: Find prior intent and check provider
  B->>C: Conditional allocation or refund decision
  C-->>B: Durable result
  B-->>A: Reservation outcome
```

**Read lines 14-20 in [server/src/controllers/reservations.controller.ts](../../server/src/controllers/reservations.controller.ts#L14):**

```ts
export function secureSpace(_req: AuthRequest, res: Response) {
  return res.status(403).json({ message: 'Online deposits are unavailable. Request a viewing instead.' })
}

function depositFor(rent: number) {
  return Math.max(0, Math.round((rent * 0.02) / 100) * 100)
}
```

The early response ends initiation. The calculation below belongs to the historical workflow, not a current price offer.

## 4. Persistence and queries

Reservation references student, lister and listing. Historical comparison computes 2 percent rounded to hundreds of naira. Pending and cancelled references are rechecked; availability and existing holds affect allocation. New secureSpace exits before any write. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/reservations.controller.ts](../../server/src/controllers/reservations.controller.ts#L14) and the dependencies above). The unconditional 403 is intentional behavior. Enabling a UI switch cannot make deposits work. Before considering initiation, define dispute and late-payment policy, reconciled accounting, provider approval and operational ownership.

## 6. Permissions and privacy

Only the relevant student verifies or confirms their hold. Refund/retry rules differ. Never describe this code as a live licensed escrow product.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Assert 403 and zero inserted records. Use synthetic historic references for late success on cancelled stock, competing final-room payments and duplicate callbacks. Check room count and refund references. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. Do not infer end-to-end coverage from related backend tests.

## 8. Alternative design

**Proposal, not current behavior.** Staying discovery-only avoids custody operations. A dedicated regulated payment partner could handle holds but adds integration, dispute and reconciliation requirements.

## Check your understanding

1. Why must old financial callbacks stay enabled after initiation is disabled?
2. Which earlier reservation states can receive late verification?
3. When should stock be restored on a participant refund?
4. How would you show that a losing payment cannot allocate the last room twice?
5. How can a late payment be handled without taking a second student's room?
