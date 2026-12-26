# Payout accounts, releases and refunds

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**P** · Bank resolution, recipients, existing holds, retries, refund and transfer reconciliation. Tests 98-123, 245-305 with provider doubles. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Make a prior deposit return or lister transfer recoverable without paying twice.

## 1. Architecture and rationale

**In plain English:** Resolve payout account. Commit settlement intent. Ask provider or verify same reference. Update matching processing attempt.

**Engineering lens:** durable intent, at-least-once processing, terminal states.

**Inferred rationale:** Persisting a reference and recipient before I/O allows the worker to check unknown outcomes.

```mermaid
flowchart LR
  A["Participant or worker"] --> B["Settlement handlers"]
  B --- D["Paystack and Reservation"]
  B --- C0["payout.controller · resolves bank and creates recipient"]
  B --- C1["reservations.controller · confirms releases and handles retry"]
  B --- C2["payments.controller · polls due work"]
  B --- C3["secured page · student outcomes"]
```

## 2. Files and dependencies

- [src/app/(main)/dashboard/payout/page.tsx](../../src/app/%28main%29/dashboard/payout/page.tsx) : Related client surface (PayoutContent, PayoutPage).
- [server/src/services/settlement.ts](../../server/src/services/settlement.ts#L62) : `settle`; checks provider result and updates only the matching processing attempt.
- [server/src/controllers/payout.controller.ts](../../server/src/controllers/payout.controller.ts) : resolves bank and creates recipient.
- [server/src/controllers/reservations.controller.ts](../../server/src/controllers/reservations.controller.ts) : confirms releases and handles retry.
- [server/src/controllers/payments.controller.ts](../../server/src/controllers/payments.controller.ts) : polls due work.
- [src/app/(main)/dashboard/secured/page.tsx](../../src/app/%28main%29/dashboard/secured/page.tsx) : student outcomes.

**Git evidence.** 111a69a Harden refunds/payouts: status tracking, retry, lister refund; selected changed files: `server/src/controllers/reservations.controller.ts`, `src/app/(main)/dashboard/secured/page.tsx`. Inspect with `git show --stat 111a69a`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Participant or worker
  participant B as Settlement handlers
  participant C as Paystack and Reservation
  A->>B: Resolve payout account
  B->>B: Commit settlement intent
  B->>C: Ask provider or verify same reference
  C-->>B: Result or failure
  B-->>A: Update matching processing attempt
```

**Read lines 62-71 in [server/src/services/settlement.ts](../../server/src/services/settlement.ts#L62):**

```ts
    if (!result || result.reference !== ref) throw new Error('Unconfirmed settlement reference')
    const amount = (refund ? r.deposit_amount : r.landlord_amount) * 100
    if (Number(result.amount) !== amount || result.currency !== 'NGN') throw new Error('Unexpected amount or currency')
    const status = result.status === (refund ? 'processed' : 'success') ? (refund ? 'done' : 'paid')
      : ['failed', 'reversed'].includes(result.status) ? 'failed' : 'processing'
    if (status === 'processing') return
    const completed = refund && status === 'done' ? { status: 'refunded' } : {}
    await Reservation.updateOne(identity, {
      $set: { [key]: status, ...completed }, $unset: { reconcile_at: 1 },
    })
```

Matching the provider reference, amount and currency precedes a conditional state change. Processing is not a terminal result.

## 4. Persistence and queries

User stores bank details and provider recipient. Reservation snapshots payout_recipient and reference with independent payout_status and refund_status. Writes match the active reference. Reconciliation uses reconcile_at and settlement_version. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/services/settlement.ts](../../server/src/services/settlement.ts#L62) and the dependencies above). Settlement catches uncertainty at lines 72-74 without a terminal outcome. A persistent mismatch can leave money unresolved. After a release without a recipient, retryPayout at reservations.controller.ts:163 accepts an owner/admin retry once the destination exists; processing reconciliation alone does not cover that pending state. Add an aged-processing queue and human escalation before issuing any new reference.

## 6. Permissions and privacy

Bank routes require agent or landlord. Refund actions allow participants or admin within state constraints. Retry payout is for the lister owner or admin. Redact account and recipient identifiers.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Mock a timeout after acceptance, then success with the original reference and a late failure for another attempt. Assert identity predicates prevent overwriting and compare amount conversion to kobo. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. Do not infer end-to-end coverage from related backend tests.

## 8. Alternative design

**Proposal, not current behavior.** An immutable double-entry ledger provides stronger reconciliation and reversals but requires accounting controls beyond a status field.

## Check your understanding

1. Why does a network timeout not justify a new transfer reference?
2. Which fields distinguish a released hold from a completed payout?
3. When would the worker reuse a transfer recipient instead of reading a newly edited account?
4. How would you detect an ambiguous payment result without replaying a charge?
5. When can a new payout reference safely be allocated?
