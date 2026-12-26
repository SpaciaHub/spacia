# Photo uploads and 360 tours

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**U** · Cloudinary, previews, panorama viewer and embedded tours; photo-count guards tested separately. No real media upload or embed test.

**Purpose.** Let students inspect ordinary photos and look around a panorama before travelling.

## 1. Architecture and rationale

**In plain English:** Select files. Upload through role-gated route. Return URLs and optional evidence. Save ordered media and render viewer.

**Engineering lens:** multipart transport, projection, asset references.

**Inferred rationale:** Storing URLs keeps most image bytes out of the listing document.

```mermaid
flowchart LR
  A["Lister"] --> B["Upload and tour handlers"]
  B --- D["Cloudinary and staged evidence"]
  B --- C0["upload.routes · multipart limits"]
  B --- C1["cloudinary · storage adapter"]
  B --- C2["PanoPreview · preview"]
  B --- C3["PanoViewer · interactive panorama"]
  B --- C4["SfMediaStage · detail media modes"]
```

## 2. Files and dependencies

- [src/components/listings/PhotoUploader.tsx](../../src/components/listings/PhotoUploader.tsx) : Related client surface (PhotoUploader).
- [server/src/controllers/upload.controller.ts](../../server/src/controllers/upload.controller.ts#L9) : `uploadPhotos`; returns Cloudinary URLs and analyzes ordinary photos but not tour uploads.
- [server/src/routes/upload.routes.ts](../../server/src/routes/upload.routes.ts) : multipart limits.
- [server/src/config/cloudinary.ts](../../server/src/config/cloudinary.ts) : storage adapter.
- [src/components/listings/PanoPreview.tsx](../../src/components/listings/PanoPreview.tsx) : preview.
- [src/components/listings/PanoViewer.tsx](../../src/components/listings/PanoViewer.tsx) : interactive panorama.
- [src/components/listings/sf/SfMediaStage.tsx](../../src/components/listings/sf/SfMediaStage.tsx) : detail media modes.

**Git evidence.** 9b746e1 Fix tour handling and auth flows; selected changed files: `server/seed.ts`, `server/src/controllers/saved.controller.ts`, `src/app/(auth)/login/page.tsx`, `src/app/(auth)/signup/page.tsx`. Inspect with `git show --stat 9b746e1`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Lister
  participant B as Upload and tour handlers
  participant C as Cloudinary and staged evidence
  A->>B: Select files
  B->>B: Upload through role-gated route
  B->>C: Return URLs and optional evidence
  C-->>B: Result or failure
  B-->>A: Save ordered media and render viewer
```

**Read lines 5-14 in [server/src/controllers/upload.controller.ts](../../server/src/controllers/upload.controller.ts#L5):**

```ts
export async function uploadPhotos(req: AuthRequest, res: Response) {
  try {
    const files = req.files as Express.Multer.File[]
    if (!files || files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' })
    }
    const urls = files.map((f: any) => f.path)
    if (req.body?.media === 'tour') return res.json({ urls })
    const ai_proof = await analyzeUploadedPhotos(urls, req.user!.id)
    res.json({ urls, ai_proof })
```

The tour return is earlier than the analysis call. An uploaded panorama is not evidence for the ordinary-photo checklist.

## 4. Persistence and queries

Listing holds photos, tour_photos, tour_url and video_url. Upload precedes listing save. Tour mode bypasses listing photo analysis. Embedded content and equirectangular panoramas are different from RoomScan. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/upload.controller.ts](../../server/src/controllers/upload.controller.ts#L9) and the dependencies above). publication.ts:11 checks distinct HTTPS paths, not ownership or image contents. Five valid-looking URLs can be poor evidence. Bind new uploads to an asset ledger and clean up abandoned assets.

## 6. Permissions and privacy

Listers and admins may upload. Treat listing media as public. Strip sensitive scene details before upload and restrict external embed origins.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Stub storage. Compare a four-photo listing, duplicate query variants and five distinct paths. Test panorama loading and invalid embed URL fallback without external calls. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. Do not infer end-to-end coverage from related backend tests.

## 8. Alternative design

**Proposal, not current behavior.** Signed direct uploads reduce server throughput cost but require short-lived policies, completion checks and orphan cleanup.

## Check your understanding

1. Why do five distinct image paths not prove five different photographs?
2. What does the upload handler return for a panorama?
3. What remains in storage if the listing form is abandoned?
4. Which server check is still needed if client-side type validation passes?
5. How would you find uploads that were never attached to a listing?
