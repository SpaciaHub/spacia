# Trace the data, not just the buttons

2026-12-26 | main | HEAD 8debfe023354b35e9018e1099bb0d88bdcf273c9 + local working tree (including uncommitted scan work)

## Publication to a student's inbox

```mermaid
sequenceDiagram
  participant A as Lister
  participant S as Express
  participant D as MongoDB
  participant P as Payment provider
  participant W as Alert worker
  participant U as Student
  U->>S: Follow school and set preference
  S->>D: Upsert SchoolInterest
  A->>S: Create after identity approval
  S->>D: Insert pending Listing
  alt First pilot
    S->>D: Staff decision, singleton waiver and activation
  else Listing checkout
    S->>P: Initialize with durable reference
    P-->>S: Signed event or verification result
    S->>D: Mark paid, activate only if still eligible
  end
  W->>D: Claim first publication work by marker and deduplicate alerts
  W->>D: Recheck visibility, subscription and due time
  W-->>U: Optional email through mail adapter
  U->>S: Read own inbox
  S->>D: Retrieve scoped alert page
```

**Commit points:** [eligibility](../server/src/services/publication.ts), [fee completion](../server/src/controllers/payments.controller.ts#L93), [pilot decision](../server/src/controllers/admin.controller.ts#L364), [alert collector](../server/src/services/room-alerts.ts#L35). The pending listing is already saved if checkout fails. firstPublication writes a marker only for new non-demo pending supply. Collection uses idempotent upserts, not a transaction with the email provider. Reconfirmation does not replay publication.

**Example:** a student follows at noon with a maximum annual rent of NGN 500,000. A matching room costing NGN 480,000 plus fees is published later. Rent may qualify even if total move-in exceeds the preference. A student joining after publication should not receive that historical event. Email off does not mean inbox off.

## Discovery to review

```mermaid
flowchart LR
  Search --> Visibility --> Page --> Trust --> Detail
  Detail --> Saved
  Detail --> Prompt
  Prompt --> Thread --> ProofRequest --> PrivateReply
  Prompt --> Booking --> Confirmed --> Past
  Past -. intended .-> Review
  Review -. reputation .-> Trust
```

1. [Search](features/discovery.md) uses the school code/alias dictionary and a shared public filter, then DB ordering, page, enrichment and page-local reordering. A public detail read updates views. A bookmark is a User reference, not a new listing.
2. [Conversation](features/messaging.md) resolves the other party from the listing. A proof request names a category; its reply references a message, not a listing photo. Media can be reported. No proof reply should change public rank.
3. [Appointment](features/viewings.md) stores a future zoned time. An active-pair key limits overlapping requests by the same student for the same listing. It does not reserve one global time slot for an agent.
4. [Review](features/reviews.md) is the broken edge: UI eligibility and the backend read route do not prove that POST gets the right parent parameter. Name the current route key and the handler key before designing a fix.
5. [Moderation](features/reports.md) can affect both visibility and trust. Distinct serious reporters, status and publication eligibility matter. A dismissal currently attempts restoration before the updated status is persisted.

## Four different image paths

| Input | Where it goes | Who sees the result |
|---|---|---|
| Ordinary listing photo | Cloudinary, optional vision, PhotoCheck, reordered Listing.ai_proof | Public listing viewers when eligible. A checkbox alone is not proof. |
| Panorama / linked tour | Tour upload or URL, panorama viewer or external embed | Public media. This is not a navigable scene reconstruction. |
| Chat attachment | Authenticated storage and Conversation message; optional proof response classification | Participants via authorized image route. Report metadata is a separate record. |
| Identity file | Multipart byte validation, VerificationFile and private user references | Applicant/admin, not the public profile. |

## Local 3D pilot

```mermaid
stateDiagram-v2
  [*] --> uploading
  uploading --> processing: serial recorded
  uploading --> failed: interrupted or rejected
  processing --> ready: archive and PLY validated
  processing --> failed: invalid or timed out
  ready --> published: owner approves opening pose
  published --> ready: unpublish
  ready --> [*]: delete
  failed --> [*]: delete
  published --> [*]: delete
```

[Frames](../src/components/scans/frames.ts) samples a 12-65 second clip, checks motion and quality and produces bounded JPEGs. The [route](../server/src/routes/scans.routes.ts) accepts 20-60 frames at most 360 KiB each with consent and a daily allowance. [Worker](../server/src/services/room-scans.ts) stores validated Gaussian PLY in roomScans GridFS. Pose is seven finite numbers including a near-unit quaternion. Public access is a second decision after owner preview. See [pilot notes](../server/ROOM-SCANS.md). No inference of real capture quality.

## Existing student money only

```mermaid
flowchart TD
  New["New secure request"] --> Stop["403, no hold"]
  Old["Historical reference"] --> Verify["Check gateway and stored intent"]
  Verify -->|eligible and stock| Held["Held, decrement once"]
  Verify -->|late or unavailable| Refund["Refund intent"]
  Held -->|participant refund| Restore["Restore stock transactionally"]
  Restore --> Refund
  Held -->|student confirms| Release["Released, payout tracked separately"]
  Release --> Pending["No recipient yet or processing"]
  Pending --> Reconcile
  Refund --> Reconcile
  Reconcile -->|same reference| Outcome["Processing, definitive failure or completed"]
```

See [reservation code](../server/src/controllers/reservations.controller.ts#L25) and [settlement](../server/src/services/settlement.ts#L35). Released is not synonymous with paid. A timeout is neither success nor failure. A confirmed terminal failure and an ambiguous network response require different retry policies. There is no student initiation route to enable via configuration alone.

**Debug challenge:** For each arrow, name the last durable write and the key a retry would reuse. Compare that answer with the [worker table](INFRASTRUCTURE.md).
