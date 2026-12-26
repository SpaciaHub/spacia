# Appointments and viewing history

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · Book, confirm/decline/cancel and review eligibility. Duplicate and transition cases 850-end. No reschedule proposal mechanism. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Coordinate an inspection before the student commits to housing.

## 1. Architecture and rationale

**In plain English:** Student requests future instant. Check room and active pair. Owner confirms or declines. Update histories and schedule reminders.

**Engineering lens:** finite state machines, uniqueness windows, UTC instants.

**Inferred rationale:** A conditional transition on the current state avoids two independent decisions winning.

```mermaid
flowchart LR
  A["Student and lister"] --> B["Viewing controller"]
  B --- D["Viewing and reminder state"]
  B --- C0["[id] page · booking form"]
  B --- C1["viewing-reminders.service · appointment reminders"]
  B --- C2["reviews.controller · downstream eligibility"]
```

## 2. Files and dependencies

- [src/app/(main)/dashboard/viewings/page.tsx](../../src/app/%28main%29/dashboard/viewings/page.tsx) : Related client surface (ViewingsContent, ViewingRow, ViewingsPage).
- [server/src/controllers/viewings.controller.ts](../../server/src/controllers/viewings.controller.ts#L89) : `updateViewingStatus`; checks participant, current status and time before changing the appointment.
- [src/app/(main)/listings/[id]/page.tsx](../../src/app/%28main%29/listings/%5Bid%5D/page.tsx) : booking form.
- [server/src/services/viewing-reminders.service.ts](../../server/src/services/viewing-reminders.service.ts) : appointment reminders.
- [server/src/controllers/reviews.controller.ts](../../server/src/controllers/reviews.controller.ts) : downstream eligibility.

**Git evidence.** c3ee9ed Complete pilot agent verification, one-time listing waiver and lead flow; selected changed files: `server/src/controllers/admin.controller.ts`, `server/src/controllers/listers.controller.ts`, `server/src/controllers/listings.controller.ts`, `server/src/controllers/verification.controller.ts`. Inspect with `git show --stat c3ee9ed`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Student and lister
  participant B as Viewing controller
  participant C as Viewing and reminder state
  A->>B: Student requests future instant
  B->>B: Check room and active pair
  B->>C: Owner confirms or declines
  C-->>B: Result or failure
  B-->>A: Update histories and schedule reminders
```

**Read lines 89-97 in [server/src/controllers/viewings.controller.ts](../../server/src/controllers/viewings.controller.ts#L89):**

```ts
  const viewing = await Viewing.findOneAndUpdate({
    _id: req.params.id,
    ...(student ? { student_id: req.user!.id } : { landlord_id: req.user!.id }),
    status: status === 'cancelled' ? { $in: ['pending', 'confirmed'] } : 'pending',
    ...(status === 'confirmed' ? { requested_date: { $gt: new Date() } } : {}),
  }, { $set: { status }, ...(status === 'confirmed' ? {} : { $unset: { active_pair: 1 } }) }, { new: true })
    .populate('listing_id', 'title address photos')
    .populate('student_id', 'full_name')
  if (!viewing) return res.status(409).json({ message: 'This viewing has expired or changed. Refresh to check.' })
```

An ownership predicate and prior state are part of the write itself; confirmation also requires the time still be in the future.

## 4. Persistence and queries

Viewing links room and parties. active_pair is sparse unique for an ongoing pair. Rebooking clears obsolete keys. Confirmed past appointments can qualify for feedback. There is no provider calendar. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/viewings.controller.ts](../../server/src/controllers/viewings.controller.ts#L89) and the dependencies above). The conditional update at lines 89-94 checks the future only for confirmation. Past confirmed visits may be cancelled, changing review eligibility. Define a cutoff and protect completed history.

## 6. Permissions and privacy

Student can cancel their own request. The owning lister decides. Modifying requested_date on a decision is refused. A time with no zone is rejected at creation.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Create one future visit with a zone, repeat concurrently, try another lister, cancel then rebook. Move the clock past confirmation and check whether cancellation still changes review eligibility. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** Explicit slot inventory can prevent two students taking the same appointment but requires agent calendars, timezone handling and release rules.

## Check your understanding

1. Why is a confirmed visit not the same as attendance?
2. What is the effect of unsetting active_pair?
3. Which changes are refused if requested_date is supplied during a decision?
4. How could you show that two people may request the same lister time?
5. What extra state would proposing an alternative appointment require?
