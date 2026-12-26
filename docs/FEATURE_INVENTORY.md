# Spacia feature inventory

2026-12-26 | main | HEAD 8debfe023354b35e9018e1099bb0d88bdcf273c9 + local working tree (including uncommitted scan work)

Start here. Each row groups a business capability and links to its own trace, review and exercise. The universe is the source tree, not a remote deployment. Coverage of every page and route is indexed separately in [architecture](ARCHITECTURE.md) and [API](API_REFERENCE.md).

**T** implemented with at least one passing local assertion on the stated slice; **U** implemented but unverified end to end; **P** partial, gated or experimental even if pieces pass; **M** sample, mocked or hardcoded; **UI** presentation only; **Plan** product idea without an identified implementation; **Old** superseded or unused, not necessarily deleted. T never implies all branches or provider delivery.

| Feature | Status | Evidence and boundary (test lines in server/test/backend.test.cjs) |
|---|---|---|
| [Homepage, brand and routing](features/home.md) | U | Search handoff, login-aware List property, theme, motion, mobile navigation; editorial examples are not live listings. |
| [Design gallery and demo tours](features/experiments.md) | M | Six landing variants, mock rooms, standalone panorama samples, local furnished studio and licensed splat comparison. Not capture output. |
| [Registration, sign-in and sessions](features/accounts.md) | T | Role-specific signup, JWT login, profile, suspended accounts, local logout and cross-tab sync. Backend assertions 90-97, 157-204; browser unverified. |
| [Email verification and password recovery](features/recovery.md) | T | Link verification, resend, forgot/reset, welcome and email status. Mocked delivery and token tests 34-67, 157-200, 375-383. |
| [Dashboard, navigation and cached reads](features/dashboard.md) | U | Role-aware MapRoom overview, mobile tabs, per-user SWR, error and retry surfaces. Older alternative components retained. |
| [Location pinning and campus maps](features/maps.md) | T | Pin validation and proof invalidation tested around 220-242. MapLibre rendering, approximate markers and schematic routes not browser-tested. |
| [School directory, guides and requests](features/directory.md) | T | Browse schools even without rooms, alias lookup, school suggestions, admin review and real listing counts. Directory tests 330-355, 530-545. |
| [School interest and lister demand](features/demand.md) | T | Student follow/unfollow and aggregate lister demand. Role/count checks 406-424. Not a contact list. |
| [Room alerts, inbox and digests](features/alerts.md) | T | First publication, rent/type preferences, count, read, email, opt-out and weekly delivery. Simulated email 545-566, 610-663. |
| [Search, filtering and sorting](features/discovery.md) | T | Text, school, gate, room, price, cost, amenities, distance and owner filters, pagination and demo fallback. Selected filter tests 530-545. |
| [Housing Copilot](features/copilot.md) | U | Local parsing and rules score a bounded candidate set; no chat model call. UI and recommendation API exist. |
| [Room detail and safety check](features/detail.md) | P | Gallery, fee receipt, related rooms, lister, report and lead entry points. Contact acknowledgement is UI-only. Detail read exercised at 634. |
| [Bookmarks and comparison](features/saved.md) | U | Student saves in Mongo, filtered list and client comparison of two or three rooms. No dedicated workflow test found. |
| [Lister identity and authority](features/verification.md) | T | YouVerify NIN/selfie branch mocked, private documents, in-person pilot and admin decision. Tests 358-403 and 570-585. |
| [Listing creation, editing and management](features/listings.md) | T | Pending drafts, cost computation, pins, owner edits, status and delete guards. Creation and edit tests 220-242, 435-463. |
| [Public visibility and freshness](features/availability.md) | T | Active verified inventory, reconfirmation and stale/expiry logic. Reconfirm exercised 564; elapsed-time sweeps unverified. |
| [Photo uploads and 360 tours](features/media.md) | U | Cloudinary, previews, panorama viewer and embedded tours; photo-count guards tested separately. No real media upload or embed test. |
| [Room capture and 3D reconstruction](features/scans.md) | P | Working tree only: capture, KIRI adapter, poller, GridFS, owner preview and publishing. Mock provider and archive tested 676-765; real reconstruction not verified. |
| [AI listing photo analysis](features/evidence.md) | T | Owner-scoped evidence staging, reindexing, reanalysis and provider failure paths with synthetic data 425-505, 588-609. |
| [ProofRank and trust badges](features/ranking.md) | T | Progressive verified photo points, freshness, fees and risk weights. Focused tests 68-89, not ranking calibration. |
| [Public lister profiles and reputation](features/profiles.md) | U | Seller profile, trust aggregation, verification levels, public rooms. No independent profile contract test. |
| [Inquiries, inbox and read receipts](features/messaging.md) | T | Participant threads, first inquiry count, polling and read watermarks. Tests 667-674 plus media suite. |
| [Private attachments and AI proof requests](features/chat-media.md) | T | Photo compression, private delivery, explicit requests, separate AI results and recipient flags. Storage/model mocks 766-849. |
| [Appointments and viewing history](features/viewings.md) | T | Book, confirm/decline/cancel and review eligibility. Duplicate and transition cases 850-end. No reschedule proposal mechanism. |
| [Student reviews and feedback](features/reviews.md) | P | GET uses id, but POST reads listing_id from params while the mount supplies id. Static blocker despite past-viewing logic. |
| [Trust reports and consequences](features/reports.md) | P | Listing/user reporting, auto-flag logic, admin dispositions. Chat report tested, but staff see references, not a private photo viewer. |
| [One-time pilot waiver](features/pilot.md) | T | Agent request, admin approve/decline and first publication. Single slot, not one per agent. Conflict checks 505-545, 665-666. |
| [Listing checkout and callbacks](features/fees.md) | T | Paystack listing fee, webhook, owner verification and reconciliation. Mock callbacks 204-245, not live settlement. |
| [Reservations and deposit holds](features/deposits.md) | P | New secure requests deliberately refused. Existing reservation verification, held inventory and history retained. Synthetic race tests 245-305. |
| [Payout accounts, releases and refunds](features/settlement.md) | P | Bank resolution, recipients, existing holds, retries, refund and transfer reconciliation. Tests 98-123, 245-305 with provider doubles. |
| [Transactional emails and reminders](features/notifications.md) | P | Branded account mail, notifications, listing and appointment timers. Template tests 34-67; scheduled delivery unverified. |
| [Admin operations and launch readiness](features/admin.md) | T | Admin sign-in, stats, user toggles, queues, status/proof changes and launch checks. Selected API actions and readiness tested 390-403, 513, 860-end. |
| [Seed data and maintenance tooling](features/fixtures.md) | M | Demo listings, pilot fixtures, admin bootstrap, credential rotation and settlement audit utilities. Not executed; scripts can write real records. |

| Other status | Scope |
|---|---|
| UI | Contact acknowledgement, compare layout, illustrative route lines, marketing cost examples and design-specific mock interactions. Backend validation is separate. |
| Plan | From founder brief, not code commitments: SMS/phone OTP, student ID checks, institutional partnerships, native mobile app, dispute adjudication, roommate matching, promoted listings, subscriptions, review replies, suggested time slots, friend check-in, CRM pipeline and professional capture service. |
| Old | Supabase helpers and earlier type definitions are not the live persistence path. Old dashboard and landing implementations coexist with current pages. Loupe was reverted (23382c1). Legacy deposit initiation is disabled; financial recovery is still active code. |

## Review checklist

- [x] Discovery: map routes, pages, schemas, scripts, test isolation and Git history.
- [x] Write architecture, database, authentication, API, infrastructure, decision and flow guides.
- [x] Write feature traces and check independent review evidence.
- [x] Reconcile implementation gaps, tests and roadmap.
- [x] Generate standalone handoff and validate references.
