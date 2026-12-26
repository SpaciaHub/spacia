# Listing checkout and callbacks

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · Paystack listing fee, webhook, owner verification and reconciliation. Mock callbacks 204-245, not live settlement. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Charge the lister for publication and recover the correct state even if the browser never returns.

## 1. Architecture and rationale

**In plain English:** Initialize owned pending listing. Use hosted checkout. Verify reference amount currency and mode. Record payment and conditionally activate.

**Engineering lens:** idempotent effects, durable correlations, transactions.

**Inferred rationale:** A stable reference lets the browser, webhook and reconciliation worker converge on one payment.

```mermaid
flowchart LR
  A["Lister or webhook"] --> B["Payment handlers"]
  B --- D["Gateway, Payment and Listing"]
  B --- C0["new page · checkout entry"]
  B --- C1["paystack · verification and signature"]
  B --- C2["publication · publishing gate"]
  B --- C3["index · preserves raw JSON"]
```

## 2. Files and dependencies

- [src/app/(main)/dashboard/listings/payment-callback/page.tsx](../../src/app/%28main%29/dashboard/listings/payment-callback/page.tsx) : Related client surface (PaymentCallbackContent, Confirming, PaymentCallbackPage).
- [server/src/controllers/payments.controller.ts](../../server/src/controllers/payments.controller.ts#L105) : `completeListingPayment`; records a confirmed payment and activates only a qualifying pending listing.
- [src/app/(main)/dashboard/listings/new/page.tsx](../../src/app/%28main%29/dashboard/listings/new/page.tsx) : checkout entry.
- [server/src/services/paystack.ts](../../server/src/services/paystack.ts) : verification and signature.
- [server/src/services/publication.ts](../../server/src/services/publication.ts) : publishing gate.
- [server/src/index.ts](../../server/src/index.ts) : preserves raw JSON.

**Git evidence.** 50c3f99 Enforce listing payment before activation; selected changed files: `server/src/controllers/listings.controller.ts`. Inspect with `git show --stat 50c3f99`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Lister or webhook
  participant B as Payment handlers
  participant C as Gateway, Payment and Listing
  A->>B: Initialize owned listing
  B->>C: Persist checkout and initialize provider
  B-->>A: Hosted authorization URL
  A->>B: Callback verification or signed event
  B->>C: Verify charge and persist success
  B->>C: Activate only if pending and still eligible
  B-->>A: Acknowledgement or current payment state
```

**Read lines 105-117 in [server/src/controllers/payments.controller.ts](../../server/src/controllers/payments.controller.ts#L105):**

```ts
    const payment = await Payment.findOneAndUpdate(
      { reference, status: { $ne: 'success' } },
      { $set: { status: 'success', paid_at: new Date(), mode: verification.tx.domain },
        $unset: { reconcile_at: 1, checkout_for: 1, checkout_url: 1 } },
      { new: true, session })
    if (!payment) return Payment.findOne({ reference }).session(session)
    changed = true
    const listing = await Listing.findOne({
      _id: payment.listing_id, landlord_id: payment.user_id, status: 'pending',
    }).session(session)
    if (listing && !listing.is_demo && !await publicationError(listing, session)) {
      await Listing.updateOne({ _id: listing._id }, { status: 'active', ...firstPublication(listing) }, { session })
    }
```

The receipt and publication are related but not equivalent. The latter has additional owner, status and eligibility predicates.

## 4. Persistence and queries

Payment stores naira, gateway uses kobo. Unique reference and sparse checkout_for coordinate retries. Successful payment clears checkout fields. Only an eligible pending Listing activates in the transaction. A paid room need not be live. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/payments.controller.ts](../../server/src/controllers/payments.controller.ts#L105) and the dependencies above). At lines 112-117 an ineligible listing can remain paid but unpublished. A success-only dashboard misses support cases. Reconcile paid-not-live rows and present specific next steps without collecting twice.

## 6. Permissions and privacy

A callback query is not proof. Check raw webhook signature and provider result. Verification reads are owner-scoped. No student deposit is created here.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** In mocks, deliver a webhook and callback concurrently. Compare one success and one publication. Repeat after owner suspension and with a wrong amount. Trace payment status, not just redirect URL. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** A payment event log with a separate publication consumer improves replay and audit but adds eventual consistency and consumer operations.

## Check your understanding

1. What happens to a payment if the account becomes ineligible while checking out?
2. Why must the provider amount be checked in kobo?
3. What stops a webhook and redirect from creating two independent publications?
4. What should be monitored when a pending charge ages beyond the worker window?
5. Which extra consumer state would an asynchronous publication design introduce?
