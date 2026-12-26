# Private attachments and AI proof requests

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · Photo compression, private delivery, explicit requests, separate AI results and recipient flags. Storage/model mocks 766-849. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Let students ask for a missing detail without making a private answer a public listing endorsement.

## 1. Architecture and rationale

**In plain English:** Request one category. Validate lister photo reply. Normalize store and classify privately. Append result and deliver only to participants.

**Engineering lens:** correlation IDs, compare-and-set, compensating cleanup.

**Inferred rationale:** A reply references one request and the conditional append prevents two accepted answers.

```mermaid
flowchart LR
  A["Chat participant"] --> B["Composer and message API"]
  B --- D["Private storage and vision"]
  B --- C0["ChatPhotos · authenticated display"]
  B --- C1["messages.routes · file limits"]
  B --- C2["chat-photos · normalization and private assets"]
  B --- C3["ai-proof.service · checkChatProof classification"]
```

## 2. Files and dependencies

- [src/components/messages/ChatComposer.tsx](../../src/components/messages/ChatComposer.tsx) : Related client surface (Draft, ChatComposer).
- [server/src/controllers/messages.controller.ts](../../server/src/controllers/messages.controller.ts#L158) : `sendMessage`; guards proof requests and replies against conflicting concurrent writes.
- [src/components/messages/ChatPhotos.tsx](../../src/components/messages/ChatPhotos.tsx) : authenticated display.
- [server/src/routes/messages.routes.ts](../../server/src/routes/messages.routes.ts) : file limits.
- [server/src/services/chat-photos.ts](../../server/src/services/chat-photos.ts) : normalization and private assets.
- [server/src/services/ai-proof.service.ts](../../server/src/services/ai-proof.service.ts) : checkChatProof classification.

**Git evidence.** 8debfe0 Add private chat photos and AI-checked proof requests, and space listing actions; selected changed files: `server/src/controllers/messages.controller.ts`, `server/src/routes/messages.routes.ts`, `server/src/services/ai-proof.service.ts`, `server/src/services/chat-photos.ts`. Inspect with `git show --stat 8debfe0`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Chat participant
  participant B as Composer and message API
  participant C as Private storage and vision
  A->>B: Request one category
  B->>B: Validate lister photo reply
  B->>C: Normalize store and classify privately
  C-->>B: Result or failure
  B-->>A: Append result and deliver only to participants
```

**Read lines 158-163 in [server/src/controllers/messages.controller.ts](../../server/src/controllers/messages.controller.ts#L158):**

```ts
  // Guard against concurrent replies and never replace the whole thread on send.
  const filter = {
    ...participant(req),
    ...(area ? { 'messages.proof_reply_to': { $ne: replyId } } : {}),
    ...(requested ? { last_message_at: conversation.last_message_at } : {}),
  }
```

The query excludes an existing answer to that request and uses a timestamp guard when appending a request.

## 4. Persistence and queries

Conversation.messages carries proof_request, proof_reply_to, photo keys and matched, not_detected or unavailable results. Reports reference thread/message/photo. No Listing.ai_proof write. Limit five files at 3 MiB each on the route. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/messages.controller.ts](../../server/src/controllers/messages.controller.ts#L158) and the dependencies above). Lines 167-176 clean up known failed appends, not abrupt termination between upload and save. Orphans can retain private data. Track pending assets and reconcile by durable ID with a grace period.

## 6. Permissions and privacy

Only students request, only the other lister answers, and recipients can flag media. Private storage is accessed through participant checks. Proof images may go to a model; avoid people and documents.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Mock both storage and vision. Send the same category twice, race two replies, simulate lost acknowledgement, then try preview access as an outsider. Assert the winning asset survives and public rank stays unchanged. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** An expiring signed URL reduces proxy bandwidth but makes immediate revocation and link forwarding harder to control.

## Check your understanding

1. Which database predicate prevents two simultaneous answers from winning?
2. When can a student repeat an earlier category request?
3. Why should unavailable and not detected lead to different UI messages?
4. What prevents a recipient's report from becoming general access to the thread?
5. When is deleting an uploaded asset after an error unsafe?
