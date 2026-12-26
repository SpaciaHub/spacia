# Room detail and safety check

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**P** · Gallery, fee receipt, related rooms, lister, report and lead entry points. Contact acknowledgement is UI-only. Detail read exercised at 634. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Let a student inspect the room and total cost, then make an informed request.

## 1. Architecture and rationale

**In plain English:** Open room ID. Read listing and supporting data. Queue action behind safety prompt. Submit inquiry or viewing after acceptance.

**Engineering lens:** UI state machines, route parameters, side effects.

**Inferred rationale:** A pending-action state lets multiple contact buttons share one acknowledgement.

```mermaid
flowchart LR
  A["Student"] --> B["ListingDetailPage"]
  B --- D["Listing and lead API"]
  B --- C0["listings.controller · getListing returns one room"]
  B --- C1["SfMediaStage · media selection"]
  B --- C2["SfFeeReceipt · price presentation"]
  B --- C3["messages.controller · startConversation guards inquiry"]
  B --- C4["viewings.controller · requestViewing guards appointment"]
```

## 2. Files and dependencies

- [src/app/(main)/listings/[id]/page.tsx](../../src/app/%28main%29/listings/%5Bid%5D/page.tsx) : Related client surface (StarRow, ListingDetailPage, Section).
- [src/app/(main)/listings/[id]/page.tsx](../../src/app/%28main%29/listings/%5Bid%5D/page.tsx#L367) : `handleContact`; opens the safety gate or continues an authenticated message submission.
- [server/src/controllers/listings.controller.ts](../../server/src/controllers/listings.controller.ts) : getListing returns one room.
- [src/components/listings/sf/SfMediaStage.tsx](../../src/components/listings/sf/SfMediaStage.tsx) : media selection.
- [src/components/listings/sf/SfFeeReceipt.tsx](../../src/components/listings/sf/SfFeeReceipt.tsx) : price presentation.
- [server/src/controllers/messages.controller.ts](../../server/src/controllers/messages.controller.ts) : startConversation guards inquiry.
- [server/src/controllers/viewings.controller.ts](../../server/src/controllers/viewings.controller.ts) : requestViewing guards appointment.

**Git evidence.** 7a3d5fa Add pre-contact safety gate; selected changed files: `src/app/(main)/listings/[id]/page.tsx`. Inspect with `git show --stat 7a3d5fa`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Student
  participant B as ListingDetailPage
  participant C as Listing and lead API
  A->>B: Open room ID
  B->>B: Read listing and supporting data
  B->>C: Queue action behind safety prompt
  C-->>B: Result or failure
  B-->>A: Submit inquiry or viewing after acceptance
```

**Read lines 367-375 in [src/app/(main)/listings/[id]/page.tsx](../../src/app/%28main%29/listings/%5Bid%5D/page.tsx#L367):**

```tsx
    e.preventDefault()
    if (!user) { router.push('/login'); return }
    if (!safetyAccepted) {
      setPendingSafetyAction('message')
      setShowSafetyGate(true)
      return
    }
    await submitMessage()
  }
```

The pending action survives until the user accepts. No acknowledgment is carried to the API in this handler.

## 4. Persistence and queries

Listing detail loads a public row and increments views. Reviews and related supply are separate reads. Conversation or Viewing is created only on the corresponding action. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [src/app/(main)/listings/[id]/page.tsx](../../src/app/%28main%29/listings/%5Bid%5D/page.tsx#L367) and the dependencies above). Detail requests change the view counter at listings.controller.ts:190. Reloads can inflate demand. Separate raw views from distinct visits and do not describe a client prompt as enforced.

## 6. Permissions and privacy

Demo and own-listing UI restrictions do not replace server checks. The safety prompt is transient component state, not durable consent. The WhatsApp control at page.tsx:621 needs a phone number omitted by the public projection at listings.controller.ts:195. Treat it as dormant, not as permission to reveal a phone.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Use a mocked room and count GETs on reload. Decline the prompt and assert no POST; accept once and inspect the selected action and returned error on a demo. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. Do not infer end-to-end coverage from related backend tests.

## 8. Alternative design

**Proposal, not current behavior.** A short-lived server acknowledgement makes the gate enforceable at the price of storing consent state and coordinating more calls.

## Check your understanding

1. Does accepting the prompt once create an auditable server record?
2. Where is the intended action kept while the safety prompt is open?
3. What is the difference between a lead and a page view?
4. How would you demonstrate that declining the prompt creates no inquiry?
5. Why is an optional phone type insufficient to promise WhatsApp contact?
