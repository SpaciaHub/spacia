# Room scan pilot

Run the frontend against your test API (NEXT_PUBLIC_API_URL). Keep the API on a separate test MongoDB.
Use /studio-tour#capture for on-device practice. It does not upload pictures or create a model.
The comparison apartment is a CC BY 4.0 sample by Stephane Agullo (https://superspl.at/view?id=cdcec084)
from https://github.com/playcanvas/engine/blob/main/examples/assets/splats/apartment.sog.

## Enable after reviewing provider costs and privacy

Only the backend reads these settings. Do not put them in NEXT_PUBLIC variables.

- KIRI_API_KEY: developer key for the KIRI Engine 3DGS image API.
- KIRI_DOWNLOAD_HOSTS: exact trusted ZIP download hostnames, comma-separated. Confirm with KIRI before
  submitting a job. No wildcard, ports, paths or redirects. Missing key or hosts disables new jobs.
- KIRI_DAILY_LIMIT: global UTC submission cap, default 3, maximum 100. Use 1 for the pilot and 0
  to suspend new submissions. A submission attempt consumes a slot even on an ambiguous failure.

The service needs temporary disk space for one compressed archive and MongoDB GridFS capacity for each
published or private PLY. A 96 MiB per-file limit is not a storage quota. Monitor storage and remove unused
scans. Keep the worker active: the API checks processing jobs every 15 seconds and stops retrying after
48 hours. Provider documentation lists three days of model retention. Do not rely on a sleeping service
to fetch results. The worker will not submit a second paid job if the first response is lost.

## First real acceptance test

1. Confirm reliable storage, consent, provider terms, hostname and billing. Use an unoccupied test room
   without people, documents, mirrors revealing private areas or sensitive objects.
2. As a verified lister, save a non-demo test property. My listings > Scan rooms > Bedroom.
   Record one steady 20-30 second loop. Review quality warnings and scrub the stills.
3. Authorize one submission. Only JPEG frames are sent. Expect processing, then private preview.
   Check provider status manually before resubmitting an interrupted job. Unsupported ZIPs, binary PLY
   variants, excessive point counts and large files may require provider settings or a conversion step.
4. Inspect the entire model, including edges, on an iPhone and an Android. Drag to look, pinch to move.
   Use the direction and tilt buttons to correct the view. This is free navigation, not measured geometry.
   Don't approve an incomplete scan. Check that the unapproved file returns 404 to students.
5. Approve the chosen opening view and confirm the active public listing shows Explore in 3D with the
   file size. Check unpublish, relist, removal and loss of listing visibility. A room scan does not affect
   ProofRank, ownership verification, payment or availability.

Provider docs: https://docs.kiriengine.app/3dgs-scan/image-upload/ ,
https://docs.kiriengine.app/model/retrieve-3d-model-status/ ,
https://docs.kiriengine.app/model/download-3d-models-zipped/ ,
https://docs.kiriengine.app/asset-retention/ .
