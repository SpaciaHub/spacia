# Transactional emails and reminders

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**P** · Branded account mail, notifications, listing and appointment timers. Template tests 34-67; scheduled delivery unverified. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Bring users back for scheduled inspections and keep advertised stock current.

## 1. Architecture and rationale

**In plain English:** Worker wakes. Query due unsent rows. Send through mail adapter. Mark reminder window completed.

**Engineering lens:** time windows, retry semantics, partial failure.

**Inferred rationale:** Sent flags on business rows make short periodic sweeps inexpensive to introduce.

```mermaid
flowchart LR
  A["Timer"] --> B["Reminder service"]
  B --- D["Viewing and mail adapter"]
  B --- C0["email.service · Resend wrapper and branded templates"]
  B --- C1["listing-reminders.service · availability timer"]
  B --- C2["index · starts timers after connection"]
  B --- C3["room-alerts · separate subscription worker"]
```

## 2. Files and dependencies

- [src/app/(main)/dashboard/viewings/page.tsx](../../src/app/%28main%29/dashboard/viewings/page.tsx) : Related appointment surface, not the timer entry point (ViewingsContent, ViewingRow, ViewingsPage).
- [server/src/services/viewing-reminders.service.ts](../../server/src/services/viewing-reminders.service.ts#L40) : `sendReminder`; sends appointment reminders to both parties before marking the window complete.
- [server/src/services/email.service.ts](../../server/src/services/email.service.ts) : Resend wrapper and branded templates.
- [server/src/services/listing-reminders.service.ts](../../server/src/services/listing-reminders.service.ts) : availability timer.
- [server/src/index.ts](../../server/src/index.ts) : starts timers after connection.
- [server/src/services/room-alerts.ts](../../server/src/services/room-alerts.ts) : separate subscription worker.

**Git evidence.** c007a31 Add viewing reminder emails; selected changed files: `server/src/index.ts`, `server/src/services/email.service.ts`, `server/src/services/viewing-reminders.service.ts`. Inspect with `git show --stat c007a31`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Timer
  participant B as Reminder service
  participant C as Viewing and mail adapter
  A->>B: Sweep both reminder windows
  B->>C: Query confirmed appointments in window
  C-->>B: Due rows and participant contacts
  B->>C: Send both messages
  C-->>B: Group acceptance or partial failure
  B->>C: Mark sent only if group succeeded
```

**Read lines 40-48 in [server/src/services/viewing-reminders.service.ts](../../server/src/services/viewing-reminders.service.ts#L40):**

```ts
  if (landlord?.email) {
    sends.push(sendViewingReminderEmail(landlord.email, landlord.full_name ?? 'there', 'landlord', {
      ...details,
      counterpartName: student?.full_name ?? 'the student',
    }))
  }

  await Promise.all(sends)
  await Viewing.updateOne({ _id: viewing._id }, { [window.field]: true })
```

Waiting for the group precedes recording one shared sent flag. Think about what happens when one of two promises rejects.

## 4. Persistence and queries

Viewing has 24h and 2h sent flags; the sweep allows ten minutes either side. Listing uses reconfirm_reminder_sent_at relative to confirmation. Transactional account notifications also call the mail service directly. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/services/viewing-reminders.service.ts](../../server/src/services/viewing-reminders.service.ts#L40) and the dependencies above). Promise.all precedes one shared sent flag. If one recipient succeeds and the other fails, a retry can repeat the first email. A sleeping process can also miss the window. Record per-recipient outcomes and catch-up policy.

## 6. Permissions and privacy

Escape user text in HTML, limit included appointment details, distinguish optional room alerts from transactional notices and never equate provider acceptance with inbox receipt.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Freeze the clock in each window, fail one mocked recipient, rerun the sweep and count deliveries. Restart outside the window and compare flag state to actual send attempts. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. Do not infer end-to-end coverage from related backend tests.

## 8. Alternative design

**Proposal, not current behavior.** A durable per-recipient schedule survives restarts but needs cancellation and deduplication when appointments change.

## Check your understanding

1. Which recipient could receive a duplicate after partial failure?
2. What are the two reminder windows relative to the requested time?
3. What happens if a worker sleeps through a whole reminder window?
4. What durable key could distinguish student delivery from lister delivery?
5. What evidence distinguishes acceptance by the mail service from delivery?
