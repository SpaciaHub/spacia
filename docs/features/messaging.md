# Inquiries, inbox and read receipts

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · Participant threads, first inquiry count, polling and read watermarks. Tests 667-674 plus media suite. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Keep student and lister communication tied to the actual room and show unread activity.

## 1. Architecture and rationale

**In plain English:** Start student inquiry. Resolve lister from public room. Upsert pair and append message. Refresh participant inbox and mark read.

**Engineering lens:** atomic array append, watermarks, polling.

**Inferred rationale:** An embedded conversation keeps replies and read position in one document without a separate realtime service.

```mermaid
flowchart LR
  A["Student and lister"] --> B["Conversation handlers"]
  B --- D["Conversation and Listing"]
  B --- C0["[id] page · starts an inquiry"]
  B --- C1["ChatComposer · composes replies"]
  B --- C2["email.service · notifies counterpart"]
```

## 2. Files and dependencies

- [src/app/(main)/messages/page.tsx](../../src/app/%28main%29/messages/page.tsx) : Related client surface (Avatar, MessagesContent, MessagesPage).
- [server/src/controllers/messages.controller.ts](../../server/src/controllers/messages.controller.ts#L164) : `sendMessage`; appends a message without replacing prior history and advances timestamps.
- [src/app/(main)/listings/[id]/page.tsx](../../src/app/%28main%29/listings/%5Bid%5D/page.tsx) : starts an inquiry.
- [src/components/messages/ChatComposer.tsx](../../src/components/messages/ChatComposer.tsx) : composes replies.
- [server/src/services/email.service.ts](../../server/src/services/email.service.ts) : notifies counterpart.

**Git evidence.** 4c730d9 Show message list by default; selected changed files: `src/app/(main)/messages/page.tsx`. Inspect with `git show --stat 4c730d9`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Student and lister
  participant B as Conversation handlers
  participant C as Conversation and Listing
  A->>B: Start inquiry for room ID
  B->>C: Resolve owner and upsert pair
  B-->>A: Participant thread
  A->>B: Reply using thread ID
  B->>C: Conditional append and timestamp update
  A->>B: Poll inbox and mark observed activity
  B->>C: Update read position for participant
```

**Read lines 164-167 in [server/src/controllers/messages.controller.ts](../../server/src/controllers/messages.controller.ts#L164):**

```ts
  const updated = await Conversation.findOneAndUpdate(filter, {
    $push: { messages: message },
    $max: { last_message_at: now, [student ? 'student_read_at' : 'landlord_read_at']: now },
  }, { new: true, runValidators: true }).catch(async err => {
```

Appending and moving the activity and sender watermarks forward share one conditional write. Older timestamps cannot move them backwards.

## 4. Persistence and queries

Conversation embeds messages, references Listing and two Users. A sparse unique pair guards duplicates. Initial inquiry updates the listing count. Polling uses 6 seconds while active and 18 in the inbox. The inbox opens before a thread. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/messages.controller.ts](../../server/src/controllers/messages.controller.ts#L164) and the dependencies above). getConversations lines 17-25 returns whole message arrays for every thread on each poll. Busy accounts can become slow and hit document limits. Project inbox summaries, index membership by activity and page older messages.

## 6. Permissions and privacy

Only participants may read the thread. The lister comes from the listing. Do not expose message bodies in analytics or generic admin responses.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Start two simultaneous inquiries with synthetic accounts. Compare thread count and inquiries, then mark an older read timestamp after a new reply. Verify a third account cannot read either participant view. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** Separate message documents and cursor paging bound reads but require transactional summary updates or eventual reconciliation.

## Check your understanding

1. Can a delayed read receipt mark a newer reply as seen?
2. How does the pair key affect a double click on the inquiry button?
3. Why is the last activity timestamp moved with a maximum operation?
4. How would you measure bytes transferred for an idle open thread?
5. When is an inquiry a new lead rather than a second message?
