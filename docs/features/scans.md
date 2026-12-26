# Room capture and 3D reconstruction

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**P** · Working tree only: capture, KIRI adapter, poller, GridFS, owner preview and publishing. Mock provider and archive tested 676-765; real reconstruction not verified. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Turn an eligible real room clip into an owner-reviewed interactive scene. A sample splat is not proof that reconstruction succeeded.

## 1. Architecture and rationale

**In plain English:** Extract frames and consent. Submit allowed room to KIRI. Poll and store validated PLY in GridFS. Preview pose then publish to eligible listing.

**Engineering lens:** asynchronous jobs, bounded streaming, renewable work claims, Gaussian splats.

**Inferred rationale:** Moving reconstruction outside the request keeps expensive processing independent of browser lifetime.

```mermaid
flowchart LR
  A["Verified owner"] --> B["Scan routes and worker"]
  B --- D["KIRI, RoomScan and GridFS"]
  B --- C0["Capture · clip collection"]
  B --- C1["frames · frame extraction"]
  B --- C2["scans.routes · management and file access"]
  B --- C3["scan-provider · KIRI requests and archive handling"]
  B --- C4["RoomTours · student viewer"]
  B --- C5["roomViewer · rendering"]
```

## 2. Files and dependencies

- [src/app/(main)/dashboard/listings/[id]/scans/page.tsx](../../src/app/%28main%29/dashboard/listings/%5Bid%5D/scans/page.tsx) : Related client surface (Manager, ScansPage).
- [server/src/services/room-scans.ts](../../server/src/services/room-scans.ts#L68) : `pollScans`; claims a due processing job and polls the provider before storing a model.
- [src/components/scans/Capture.tsx](../../src/components/scans/Capture.tsx) : clip collection.
- [src/components/scans/frames.ts](../../src/components/scans/frames.ts) : frame extraction.
- [server/src/routes/scans.routes.ts](../../server/src/routes/scans.routes.ts) : management and file access.
- [server/src/services/scan-provider.ts](../../server/src/services/scan-provider.ts) : KIRI requests and archive handling.
- [src/components/scans/RoomTours.tsx](../../src/components/scans/RoomTours.tsx) : student viewer.
- [src/components/scans/roomViewer.ts](../../src/components/scans/roomViewer.ts) : rendering.

**Git evidence.** Local change only at the recorded baseline. Compare server/ROOM-SCANS.md and the working tree with HEAD. Do not infer deployment.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Verified owner
  participant B as Scan routes and worker
  participant C as KIRI, RoomScan and GridFS
  A->>B: Submit frames with consent
  B->>C: Reserve daily budget and submit job
  C-->>B: Provider serial
  B-->>A: Processing accepted
  B->>C: Worker claims due job and checks status
  B->>C: Validate archive and save PLY if ready
  A->>B: Preview and choose pose
  B->>C: Publish eligible ready model
  B-->>A: Publication result
```

**Read lines 68-74 in [server/src/services/room-scans.ts](../../server/src/services/room-scans.ts#L68):**

```ts
  // A time-limited claim lets another instance resume status checks after a restart.
  const job = await RoomScan.findOneAndUpdate({ state: 'processing', pollAt: { $lte: new Date() } },
    { pollAt: new Date(now + 240000) }, { sort: { pollAt: 1 } })
  if (!job?.serial) return
  const match = { _id: job._id, state: 'processing' }
  try {
    const status = await provider.scanStatus(job.serial)
```

Advancing pollAt reserves a due job for a bounded time rather than holding a database transaction during a network request.

## 4. Persistence and queries

RoomScan uniquely keys listing and room. ScanBudget counts globally. Uploading becomes processing, then ready or failed. Publishing records pose; unpublishing returns to ready. GridFS file keyed by scan ID. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/services/room-scans.ts](../../server/src/services/room-scans.ts#L68) and the dependencies above). A provider may accept work before serial persistence at scans.routes.ts:62-75. A crash can leave an orphan and a bill. Reconcile ambiguous submissions before retry; measure memory with the largest accepted archive.

## 6. Permissions and privacy

Management requires ownership. Submission and publish require eligibility, configured provider and applicable controls. Public reads need a visible listing and published scan. Frames leave Spacia; use synthetic fixtures only.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Use the existing mock provider test and synthetic archive. Check absent consent, cap, bad header, private preview, publication and unpublish. Advance the clock past a stalled claim. Do not spend a scan credit. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. Do not infer end-to-end coverage from related backend tests.

## 8. Alternative design

**Proposal, not current behavior.** An offline processing service with persistent upload IDs improves recovery and independent scaling but adds queue and asset operations.

## Check your understanding

1. What if the processor accepts a scan just before the API process restarts?
2. How does pollAt allow work to resume after a crash?
3. What does the pose check expect from the final four numbers?
4. Which two visibility decisions must be true before a public model download?
5. Which bytes are private before publication and which are already with a provider?
