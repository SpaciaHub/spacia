# Spacia | standalone technical handoff

Documentation snapshot: 2026-12-26 | main | HEAD 8debfe023354b35e9018e1099bb0d88bdcf273c9 + local working tree (including uncommitted scan work)

This document is for another assistant with no chat history. It describes inspected repository behavior, not a live deployment. Baseline includes uncommitted application changes, notably the room-scan pipeline, capture UI, studio assets, dependency changes and tests. A fresh checkout of the commit alone will not contain all of this. No deployments or production checks were performed in this retrospective.

## Product and journeys

Spacia is a Nigerian student-housing marketplace. The promise is that a student can compare real rooms near campus from home, understand move-in costs, inspect evidence and arrange a viewing. A lister is either an agent or a landlord. Spacia also has a staff moderation surface. The working product is strongest in discovery and lister onboarding; do not market it as an always-on deposit service or a guarantee against fraud.

1. **Visitor to student.** Search by school, gate, area and budget, or use rules-based Copilot. Open a room, compare total cost with annual rent, inspect images, tour and trust evidence. Sign up as a student to save, follow a school, inquire or request a viewing. Missing supply and a missing school are different problems.
2. **No supply.** An existing school can have zero rooms. Follow it; choose rent, type and optional email frequency. A new real publication can create an inbox item and an instant or weekly email. A missing institution needs a public request and admin approval instead. Listers see counts, not student contact lists.
3. **Student to lister.** A student can start a private conversation on a real public listing, request a specific proof photo and ask for an appointment. The lister can reply, confirm or decline. Change time by cancelling and rebooking. A confirmed past appointment is intended to unlock feedback; review creation has a route-parameter mismatch.
4. **Lister to published room.** Register as a landlord or agent, verify email, submit identity and property authority for review, then create a pending room with stock, rent, fees and at least five distinct photos. The single pilot agent path can use manual in-person checks and a separately approved global fee waiver. Otherwise listing checkout is NGN 10,000. Reconfirm availability and manage enquiries; payment success and public visibility are not equivalent.
5. **Staff.** Admin login uses normal credentials and a separate role check. Staff manage verification, school additions, reports, listing states, proof annotations, AI reanalysis, account access and readiness. The system does not grant arbitrary chat browsing to staff.
6. **Historical funds.** New student deposits return 403. Existing references may still be verified, refunded or released, with payout and refund reconciliation. No live financial readiness is asserted.

## Actual stack and repository

**Frontend (lockfile, direct dependencies).** @photo-sphere-viewer/core 5.14.1, @sparkjsdev/spark 2.4.0, @supabase/ssr 0.10.3, @supabase/supabase-js 2.105.4, clsx 2.1.1, framer-motion 12.38.0, lenis 1.3.30, lucide-react 1.14.0, maplibre-gl 5.24.2, next 16.2.6, react 19.2.4, react-dom 19.2.4, swr 2.5.1, tailwind-merge 3.6.0, three 0.184.0. TypeScript 5.9.3, Tailwind 4.3.0 and ESLint 9.39.4. Supabase packages are present but not the active database/auth path.

**Server (lockfile, direct dependencies).** bcryptjs 3.0.3, cloudinary 1.41.3, cors 2.8.6, dotenv 17.4.2, express 5.2.1, express-rate-limit 7.5.1, jsonwebtoken 9.0.3, mongoose 8.24.15, multer 2.5.0, multer-storage-cloudinary 4.0.0, resend 6.12.3, sharp 0.34.5, typescript 6.0.3, yauzl 3.4.0. Node pin 20.14.0; server targets CommonJS/ES2020.

Versions come from the two local lockfiles, not installed production versions. There is no evidence that a Supabase client, an older design note or a product idea is part of the current execution path solely because it exists in the tree.

- Root: package.json, package-lock.json, Next configuration, TypeScript, PostCSS and ESLint; public/ contains assets. AGENTS.md requests checking local Next guidance before coding. Root design handbooks describe iterations, not authoritative runtime behavior.
- src/app/: App Router, root, auth, main and admin route groups. src/components/: shared application shell, landing alternatives, map-room dashboard, listing media and filters, chat and scans. src/context/: authentication and theme. src/lib/: REST transport, SWR, directory, shared proof and geo helpers.
- server/: independent npm project, TypeScript compilation to dist. server/src/index.ts mounts Express and starts workers. Under server/src: routes/ compose middleware, controllers/ orchestrate workflows, middleware/ handles auth and body sanitation, services/ wraps providers and jobs, utils/ holds trust and policy, models/ defines schemas, data/ holds campus records, config/ connects storage.
- server/test/backend.test.cjs is the main automated suite. server/scripts and server/seed.ts contain privileged bootstrap, fixtures, rotation and audit tools; never use these as a health check. render.yaml declares the backend host contract. server/ROLLOUT.md and local server/ROOM-SCANS.md are operator notes.
- docs/ contains the retrospective, API map, schema catalog, data flows, decisions, tests, learning roadmap and 33 in-depth chapters. No other file is required to understand this handoff.

**Page patterns (46):** `/`, `/admin`, `/admin/launch`, `/admin/listings`, `/admin/login`, `/admin/reports`, `/admin/schools`, `/admin/users`, `/admin/verifications`, `/check-email`, `/copilot`, `/dashboard`, `/dashboard/alerts`, `/dashboard/demand`, `/dashboard/listings`, `/dashboard/listings/[id]/edit`, `/dashboard/listings/[id]/scans`, `/dashboard/listings/new`, `/dashboard/listings/payment-callback`, `/dashboard/payout`, `/dashboard/saved`, `/dashboard/secured`, `/dashboard/verify`, `/dashboard/viewings`, `/designs`, `/designs/moment`, `/designs/open-house`, `/designs/original`, `/designs/sub-final`, `/designs/viewfinder`, `/designs/wayfinder`, `/forgot-password`, `/listers/[id]`, `/listings`, `/listings/[id]`, `/login`, `/messages`, `/privacy`, `/reset-password`, `/schools`, `/schools/[slug]`, `/signup`, `/studio-tour`, `/test-tour`, `/unsubscribe`, `/verify-email`.

Always distinguish the browse page from the individual room page before considering design work. The active homepage is SubFinalLanding; /designs retains alternatives. MapRoom is the dashboard direction. Preserve existing styling unless explicitly asked for a redesign.

## Complete feature inventory

18 tested slices, 6 implemented but not verified end to end, 7 partial and 2 sample/tooling groups. Other classifications are listed separately. **T** implemented with at least one passing local assertion on the stated slice; **U** implemented but unverified end to end; **P** partial, gated or experimental even if pieces pass; **M** sample, mocked or hardcoded; **UI** presentation only; **Plan** product idea without an identified implementation; **Old** superseded or unused, not necessarily deleted. T never implies all branches or provider delivery.

| Feature | Status | Evidence and boundary (test lines in server/test/backend.test.cjs) |
|---|---|---|
| Homepage, brand and routing | U | Search handoff, login-aware List property, theme, motion, mobile navigation; editorial examples are not live listings. |
| Design gallery and demo tours | M | Six landing variants, mock rooms, standalone panorama samples, local furnished studio and licensed splat comparison. Not capture output. |
| Registration, sign-in and sessions | T | Role-specific signup, JWT login, profile, suspended accounts, local logout and cross-tab sync. Backend assertions 90-97, 157-204; browser unverified. |
| Email verification and password recovery | T | Link verification, resend, forgot/reset, welcome and email status. Mocked delivery and token tests 34-67, 157-200, 375-383. |
| Dashboard, navigation and cached reads | U | Role-aware MapRoom overview, mobile tabs, per-user SWR, error and retry surfaces. Older alternative components retained. |
| Location pinning and campus maps | T | Pin validation and proof invalidation tested around 220-242. MapLibre rendering, approximate markers and schematic routes not browser-tested. |
| School directory, guides and requests | T | Browse schools even without rooms, alias lookup, school suggestions, admin review and real listing counts. Directory tests 330-355, 530-545. |
| School interest and lister demand | T | Student follow/unfollow and aggregate lister demand. Role/count checks 406-424. Not a contact list. |
| Room alerts, inbox and digests | T | First publication, rent/type preferences, count, read, email, opt-out and weekly delivery. Simulated email 545-566, 610-663. |
| Search, filtering and sorting | T | Text, school, gate, room, price, cost, amenities, distance and owner filters, pagination and demo fallback. Selected filter tests 530-545. |
| Housing Copilot | U | Local parsing and rules score a bounded candidate set; no chat model call. UI and recommendation API exist. |
| Room detail and safety check | P | Gallery, fee receipt, related rooms, lister, report and lead entry points. Contact acknowledgement is UI-only. Detail read exercised at 634. |
| Bookmarks and comparison | U | Student saves in Mongo, filtered list and client comparison of two or three rooms. No dedicated workflow test found. |
| Lister identity and authority | T | YouVerify NIN/selfie branch mocked, private documents, in-person pilot and admin decision. Tests 358-403 and 570-585. |
| Listing creation, editing and management | T | Pending drafts, cost computation, pins, owner edits, status and delete guards. Creation and edit tests 220-242, 435-463. |
| Public visibility and freshness | T | Active verified inventory, reconfirmation and stale/expiry logic. Reconfirm exercised 564; elapsed-time sweeps unverified. |
| Photo uploads and 360 tours | U | Cloudinary, previews, panorama viewer and embedded tours; photo-count guards tested separately. No real media upload or embed test. |
| Room capture and 3D reconstruction | P | Working tree only: capture, KIRI adapter, poller, GridFS, owner preview and publishing. Mock provider and archive tested 676-765; real reconstruction not verified. |
| AI listing photo analysis | T | Owner-scoped evidence staging, reindexing, reanalysis and provider failure paths with synthetic data 425-505, 588-609. |
| ProofRank and trust badges | T | Progressive verified photo points, freshness, fees and risk weights. Focused tests 68-89, not ranking calibration. |
| Public lister profiles and reputation | U | Seller profile, trust aggregation, verification levels, public rooms. No independent profile contract test. |
| Inquiries, inbox and read receipts | T | Participant threads, first inquiry count, polling and read watermarks. Tests 667-674 plus media suite. |
| Private attachments and AI proof requests | T | Photo compression, private delivery, explicit requests, separate AI results and recipient flags. Storage/model mocks 766-849. |
| Appointments and viewing history | T | Book, confirm/decline/cancel and review eligibility. Duplicate and transition cases 850-end. No reschedule proposal mechanism. |
| Student reviews and feedback | P | GET uses id, but POST reads listing_id from params while the mount supplies id. Static blocker despite past-viewing logic. |
| Trust reports and consequences | P | Listing/user reporting, auto-flag logic, admin dispositions. Chat report tested, but staff see references, not a private photo viewer. |
| One-time pilot waiver | T | Agent request, admin approve/decline and first publication. Single slot, not one per agent. Conflict checks 505-545, 665-666. |
| Listing checkout and callbacks | T | Paystack listing fee, webhook, owner verification and reconciliation. Mock callbacks 204-245, not live settlement. |
| Reservations and deposit holds | P | New secure requests deliberately refused. Existing reservation verification, held inventory and history retained. Synthetic race tests 245-305. |
| Payout accounts, releases and refunds | P | Bank resolution, recipients, existing holds, retries, refund and transfer reconciliation. Tests 98-123, 245-305 with provider doubles. |
| Transactional emails and reminders | P | Branded account mail, notifications, listing and appointment timers. Template tests 34-67; scheduled delivery unverified. |
| Admin operations and launch readiness | T | Admin sign-in, stats, user toggles, queues, status/proof changes and launch checks. Selected API actions and readiness tested 390-403, 513, 860-end. |
| Seed data and maintenance tooling | M | Demo listings, pilot fixtures, admin bootstrap, credential rotation and settlement audit utilities. Not executed; scripts can write real records. |

| Other status | Scope |
|---|---|
| UI | Contact acknowledgement, compare layout, illustrative route lines, marketing cost examples and design-specific mock interactions. Backend validation is separate. |
| Plan | From founder brief, not code commitments: SMS/phone OTP, student ID checks, institutional partnerships, native mobile app, dispute adjudication, roommate matching, promoted listings, subscriptions, review replies, suggested time slots, friend check-in, CRM pipeline and professional capture service. |
| Old | Supabase helpers and earlier type definitions are not the live persistence path. Old dashboard and landing implementations coexist with current pages. Loupe was reverted (23382c1). Legacy deposit initiation is disabled; financial recovery is still active code. |

Conditional WhatsApp controls need a phone field not returned by the public listing projection. This is not an implemented mutual disclosure workflow. A lister can offer a panoramic tour without any 3D reconstruction. Legacy holding logic must not be deleted merely because new deposits are closed.

## Permissions and session model

| Principal | Allowed scope | Important exclusions |
|---|---|---|
| Visitor | Public discovery, guide, active lister profile, recommendations, read reviews, request missing school, public scan on visible listing | No private documents, inbox, listing management or staff access. Token links grant only a specific action. |
| Student | Own bookmarks, interests, alerts, inquiries, proof requests, viewing requests/cancellation, eligible review intent, own reservation history | Not listing creation, lister proof reply, admin or new deposits. |
| Landlord | Owned supply, identity submission, media, lister demand counts, participant chat, viewing decisions, payout destination | Cannot approve self, edit another owner or request agent pilot. |
| Agent | Lister permissions plus the constrained in-person route and pilot application | No automatic waiver; only one global winning listing. |
| Admin | Staff router, verification evidence, status and moderation actions, specified settlement interventions, media upload | No public admin signup and no blanket access to participant-only conversations. |
| Worker / provider | In-process workers operate on persisted predicates. Webhook uses signed raw bytes and provider-specific checks. | A redirect, browser role or event body alone does not establish payment. |

Signup allows only student, landlord and agent. Email verification and account login are separate. Passwords use bcrypt cost 12. JWT sessions expire in seven days. The browser stores a cached user and token, synchronizes across tabs and clears on a matching session rejection. Protected requests reread current role, activity and session version. Reset consumes an expiring link and increments the version. Verification links last 24h and reset links one hour. Inactive users get 403; invalid sessions 401. UI route guards are not authorization. SWR cache boundaries are keyed by account. Disabled access is distinct from verification status.

## Database and domain

MongoDB through Mongoose. No ordered migration runner identified. References are application-managed, not relational foreign keys. Transactions need a suitable Mongo topology. The directory combines 807 bundled Nigerian institutions in server/src/data/schools.json with approved additions. School code strings connect listings, the picker and subscriptions. A missing guide is not a missing school.

- **User** holds unique email, signed-session version, role, activity, saved listing IDs, verification, alert-related identity and payout details. **VerificationFile** stores private evidence bytes and the applicant ID. Public profiles must omit private identity, document and payout fields.
- **Listing** is the supply aggregate, with owner ID (landlord_id also covers agents), yearly rent in naira, move-in fees, stock, dates, pin, media, flags, proof and first publication marker. States: pending, active, rented, expired, flagged. **PhotoCheck** temporarily caches staged owner/URL detections with expiry. **PilotWaiver** has one globally reserved slot.
- **School** stores suggestions and approved additions. **SchoolInterest** uniquely links a student to a code and preferences. **RoomAlert** is unique by student and listing, with separate read and email-due state.
- **Conversation** embeds messages, participant read timestamps and private photo identifiers. **Viewing** tracks participants, requested instant and a sparse unique active pair. **Review** is unique by listing and student with optional link to a viewing. **Report** records targets, moderation state and references to reported chat attachments.
- **Payment** is a listing fee with unique provider reference and sparse active checkout lock. **Reservation** is an older student deposit with stock consequences, separate refund and payout state machines, stable provider references and reconciliation timestamps. Released is not paid.
- Local-only **RoomScan** tracks one model per room label and listing. **ScanBudget** counts daily submissions. GridFS roomScans stores binary models in file and chunk collections. No customer records are included here.

- Public search is different from owner reads. Public inventory requires active status, verified active lister, positive stock and sufficient distinct photos. Publication validation uses HTTPS origin and path, while the public query checks distinct stored strings. Verify fee success or the waiver when activating real supply. Demo inventory can fill empty search results; live-only and certain other surfaces exclude it. Do not call sample rooms confirmed pilot supply.
- Annual rent plus agency, agreement, caution, service and other fees gives move-in total. Transport is separate. Copilot is deterministic parsing and scoring, not an LLM conversation. It can relax constraints and scores at most 30 retrieved options before returning up to five. Verified browse order is recomputed within the retrieved page, not globally.
- **ProofRank** is a bounded 0-100 heuristic, not a safety guarantee. Base 18; thresholds 50 Needs Review, 70 Strong, 85 High Trust; lower is Risky. Identity, freshness, costs, media, staff proof and visits, reports and history contribute. Model evidence counts each valid area once: bedroom 3, bathroom 3, kitchen 2, entrance 2, water source 3, meter 2. Self-ticked room_proof is not verified evidence. A private chat proof reply is not public listing proof.
- **Freshness** varies by purpose: owner attention at ten days, trust/readiness around 14, reminder after 25, stale demotion after 30, read-triggered expiry after 60 days. Markers without a recorded pin may be estimates based on campus and walking time. A route illustration is not navigation.
- **Publication** is an event as well as a state. First publication writes a timestamp and unprocessed marker. Workers fan out to matching pre-existing interests and recheck visibility and consent before mail. Reconfirming availability must not resend a first publication.
- **Pilot** means a constrained manual identity option and a separate one-time listing fee waiver. It is not a free plan for every agent. An identity check does not verify every room.
- **Splat** means a reconstructed 3D scene. It differs from a spherical panorama, a linked tour and the studio sample. Local work extracts JPEGs from a 12-65s clip, requires 20-60 consented frames, stores a validated PLY up to 96 MiB, then requires owner preview and a published pose before public viewing. The test used a fake provider archive.

## HTTP architecture

88 method-path pairs including public GET /api/health. Prefix the groups below with /api/. Relative paths follow the group; (base) means no suffix. No Next server-action or Next API layer identified. Express 5 accepts JSON or multipart, saves raw JSON for webhook verification, strips unsafe body keys, and applies route-specific limits and authorization. Some routes use inline controllers. Most failures have message bodies; distinguish 409 conflicts, 429 throttling and unavailable providers. Health is DB connectivity, not end-to-end service readiness.

- **admin**: `GET stats`, `GET launch-readiness`, `POST seed-pilot`, `GET verifications`, `PATCH verifications/:id`, `GET reports`, `PATCH reports/:id`, `GET users`, `PATCH users/:id/toggle`, `GET listings`, `PATCH listings/:id/pilot`, `PATCH listings/:id/proof`, `POST listings/:id/analyze-proof`, `PATCH listings/:id`.
- **alerts**: `POST unsubscribe`, `GET demand`, `GET preferences`, `PATCH preferences/:code`, `GET (base)`, `PATCH read/:id`.
- **auth**: `POST signup`, `POST login`, `GET verify-email`, `POST resend-verification`, `POST forgot-password`, `POST reset-password`, `GET me`.
- **conversations**: `GET (base)`, `GET :id`, `POST (base)`, `POST :id/messages`, `GET :id/photos/:photo`, `POST :id/photos/:photo/report`, `PATCH :id/read`.
- **copilot**: `POST recommend`.
- **listers**: `GET :id`.
- **listings**: `GET (base)`, `GET mine`, `GET mine/:id`, `GET :id`, `POST (base)`, `PATCH :id/confirm-availability`, `PUT :id`, `DELETE :id`, `GET :id/reviews`, `POST :id/reviews`.
- **payments**: `POST initialize`, `GET verify/:reference`, `POST webhook`.
- **payout**: `GET banks`, `POST resolve`, `POST account`, `GET account`.
- **reports**: `POST (base)`.
- **reservations**: `POST secure`, `GET verify/:reference`, `POST :id/confirm`, `POST :id/refund`, `POST :id/retry-refund`, `POST :id/retry-payout`, `GET mine`, `GET received`.
- **saved**: `GET (base)`, `GET ids`, `POST :id/toggle`.
- **scans**: `GET :listing/manage`, `POST :listing/manage/:room`, `PATCH :listing/manage/:id`, `DELETE :listing/manage/:id`, `GET :listing`, `GET :listing/manage/:id/file`, `GET :listing/:id/file`.
- **schools**: `GET (base)`, `POST requests`, `GET interest`, `PUT interest/:code`, `DELETE interest/:code`, `GET review`, `PATCH review/:id`.
- **upload**: `POST photos`.
- **verification**: `GET status`, `GET documents/:id`, `POST in-person`, `POST submit`.
- **viewings**: `POST (base)`, `GET (base)`, `PATCH :id`.

## Integrations and operations

| Integration | Code and role | Boundary |
|---|---|---|
| MongoDB / Atlas target | config/db.ts, models, Mongoose sessions, GridFS | Transactions require suitable topology. Actual cluster, backups, indexes and health not inspected. |
| Cloudinary | config/cloudinary.ts; services/chat-photos.ts | Public room media versus authenticated chat assets. Private access flows through Express. VerificationFile bytes live in Mongo instead. |
| OpenAI vision | services/ai-proof.service.ts | Structured photo categories for listing evidence and explicit chat requests; provider failure is not proof of absence. Copilot itself uses local rules. |
| KIRI (working tree) | services/scan-provider.ts, room-scans.ts | JPEG frames sent for processing; allowlisted archive host, bounded PLY, owner preview before publication. No confirmed price, quota or real output. |
| YouVerify | controllers/verification.controller.ts | NIN/selfie check with consent, private authority evidence and independent staff decision. |
| Resend | services/email.service.ts | Identity links, notifications and alerts. Configuration or an accepted message is not proof of delivery. |
| Paystack | services/paystack.ts, settlement.ts, controllers/payments.controller.ts and payout.controller.ts | Listing checkout, signed webhook, bank/recipient calls and historical student funds. Do not infer a new deposit product. |
| Map and browser assets | src/lib/campus-geo.ts, next.config.ts, PanoViewer, studio-tour | MapLibre with OpenFreeMap styles, image host patterns, spherical and embedded media, Next fonts and local GPU scenes. A third-party request can reveal viewer network metadata. |

Vercel is the intended Next host and Render the intended server host. The blueprint builds from server, starts the compiled Node app, specifies an API health probe and auto-deploy on commits. Actual host settings, active versions, service accounts, DNS and production data have not been checked. The frontend API helper has a hosted fallback: never assume a local page is isolated. Use offline doubles and a disposable database. The server listens before database connection succeeds, then starts its in-process workers.

| Work | Source under server/src | Timing and limits | Failure semantics |
|---|---|---|---|
| DB startup | config/db.ts:8 | 15s selection timeout, 10s retry delay | Missing connection variable leaves the startup promise pending. Workers wait. |
| Viewing reminders | services/viewing-reminders.service.ts:10,51,79 | Every 10 minutes; 24h and 2h windows with 10m grace either side; up to 50 per window | One sent flag per window, not per recipient. Downtime can skip a window. |
| Availability mail | services/listing-reminders.service.ts:6,12,43 | Every 6h; active older than 25 days; at most 50 per sweep | Previous reminder compared to last confirmation; no global exactly-once guarantee. |
| Room alerts | services/room-alerts.ts:35,64,121 | 30s tick, up to 40 rooms for collection; weekly Monday 07:00 UTC; 5m mail lease | Upsert dedup, preference recheck, provider idempotency key, exponential retry; clears due after 8 failures. Inbox is separate. |
| Finance | controllers/payments.controller.ts:173,198 | 30s after a run; up to 20 iterations; claim advances 60s | Pending charges selected only when created within last 24h. Processing refunds and transfers are separately eligible. All-settled isolates failures. |
| Scans (local) | services/room-scans.ts:59,98 | Configured worker ticks every 15s; one due claim advanced 4m; subsequent polling or backoff | Upload interrupted after 5m; job timeout 48h. Worker depends on provider configuration. |
| Expiry | controllers/listings.controller.ts:32 | Request-driven bulk update, at most once per 10m per process | Not a timer. Old active dated records can persist until a triggering read. |

## Engineering choices

Server paths below are abbreviated relative to server/src. Costs and alternatives are analysis, not historical statements by the team.

| Observed decision | Evidence in code | Reasoning and cost |
|---|---|---|
| Express handles identity and data instead of legacy Supabase helpers | src/lib/api.ts; server/src/index.ts | Inference: one REST boundary serves different clients. Also means cross-origin configuration and two releases. |
| Re-read the user for every protected request | middleware/auth.ts:21-29 | Explicit comment: suspension and role changes need to take effect before token expiry. Extra read per call. |
| Keep raw webhook bytes | server/src/index.ts, services/paystack.ts:58 | Explicit comment: the signature covers exact bytes. Never parse and regenerate for validation. Raw JSON increases request memory. |
| Eligibility before paging | services/publication.ts:39 | Explicit comment: owner suspension must affect visibility before pagination. Building an owner ID set per read has scaling costs. |
| First publication marker and deduplicated inbox | services/publication.ts:52, services/room-alerts.ts | Explicit comment: edits and reconfirmation must not retrigger publication alerts. Requires replay handling if collection stops midway. |
| Admin waiver as singleton | controllers/admin.controller.ts:381 | A fixed document ID plus transaction enforces one winning listing. Inference: useful for a constrained pilot, not a per-agent promotion system. |
| Durable settlement references | services/settlement.ts:33-40 | Explicit comment: timeouts preserve recipient and reference. Ambiguous attempts need reconciliation rather than a new transfer. |
| Photo evidence keyed by image | services/ai-proof.service.ts:182, utils/photoEvidence.ts | Reordering preserves evidence while deduplication limits repeated credit. URL identity still assumes immutable content. |
| App and background work share a process | server/src/index.ts | Inference: fewer deployment units, at the cost of coupling scheduling to API uptime. |
| GridFS for experimental models | services/room-scans.ts:7 | Inference: existing storage and owner-controlled access paths avoid another bucket. Large reads compete with normal database work. |

Git landmarks: e39ff3f introduced reservations, 94350ac addressed security and settlement issues, and 6009669 also introduced the explicit refusal of new deposits despite its map-oriented subject. c3ee9ed covered the one-time pilot. a743a5f and 2b3a58d covered directory expansion and alerts. 9095ae2 and 3a03638 added image-grounded evidence and progressive scoring. 8debfe0 added private chat photos and proof requests. Local scan work has no corresponding baseline commit here.

## Limitations and next work

These are static findings and proposed priorities, not a production incident report or authorization to change code.

- server/src/index.ts:114 mounts reviews with id, but controllers/reviews.controller.ts:25 reads listing_id on POST. GET uses id. The local integration harness does not mount reviews. Do not claim an end-to-end review submission works.
- controllers/admin.controller.ts:309 attempts to restore a flagged listing before persisting report dismissal. utils/reportConsequences.ts:38 still counts the case. controllers/reports.controller.ts:31 also stores reporter details in the staff notes field.
- Account activation toggles are not idempotent and suspension does not itself rotate session_version. Raw recovery tokens, private files and browser-held sessions need careful handling. Never paste real data or historical credentials into a new task.
- Embedded histories returned on each inbox poll can get large. Stale thresholds vary by context. Reminders can miss a window or duplicate after partial delivery. A paid listing can remain pending. Financial recovery requires operator review for aged work and ambiguous provider responses.
- No device or live-provider test proves the local scan workflow, account mail delivery or financial readiness. Browser rendering, map reliability, external retention and backup recovery are not attested.

1. **Close correctness gaps before a real pilot.** Bind the review route consistently, order moderation restoration after disposition, keep reporter evidence separate from staff notes, protect staff toggles against replay and exercise these through the actual mounts.
2. **Protect people and funds.** Obtain operator evidence of credential rotation, access and retention policies, tested restore and historical settlement reconciliation. No secrets or customer data in documentation. Keep new student deposits closed; define custody, dispute, refund and operational controls before any future decision.
3. **Prove one complete isolated journey.** A verified lister creates one non-demo fixture, an approved waiver or mocked charge publishes once, a following student receives the correct alert and private proof reply, attends by scenario, then reviews. Include cancellation, suspension, replay and restart cases.
4. **Make discovery predictable.** Align named freshness policies, paginate after stable ranking, bound inbox reads, handle payment-without-publication and add monitored worker retries. Measure before adding infrastructure.
5. **Treat 3D as a pilot.** Review the uncommitted diff, provider terms, spending controls, consent, retention, archive limits and low-memory device behavior. Keep ordinary photos and panoramas available. No real scan acceptance result yet.

## Evidence and collaboration

Local checks executed for this documentation snapshot on 2026-12-26, in the existing working tree with installed dependencies:

| Command from repository root | Observed result | What it proves |
|---|---|---|
| `npm.cmd --prefix server test` | 10 passed, 0 failed, 0 skipped; about 48.1 seconds | Node test runner including nested subtests, disposable local Mongo replica set, provider doubles. Not ten full product journeys. |
| `node node_modules/typescript/bin/tsc --noEmit --incremental false` | Exit 0 | Frontend type check without emitting files. |
| `node server/node_modules/typescript/bin/tsc -p server/tsconfig.json --noEmit` | Exit 0 | Server source type check. The CJS tests are not covered by this compiler pass. |

Do not read “tested” as production-ready. Tests use the Node runner, synthetic users, local HTTP, a temporary MongoDB replica set and provider doubles. They omit some routers and production middleware. No live accounts, funds, mail, verification provider or rendering checks were used. Future work should inspect the current Git diff and runtime routes, respect unrelated changes and avoid using a shared backend for tests. The founder is comfortable with React and wants to learn backend engineering through concrete requests, storage invariants, failure cases and exercises.
