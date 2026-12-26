# Runtime, configuration and operations

2026-12-26 | main | HEAD 8debfe023354b35e9018e1099bb0d88bdcf273c9 + local working tree (including uncommitted scan work)

## Repository contract, not a production inspection

- Root package: Next App Router. Development script serves port 3001; build uses Next, start serves the compiled output, lint invokes ESLint. next.config.ts restricts Next Image remote patterns; that is not a general network or iframe policy. Root and server have separate package locks and TypeScript configurations.
- [Render blueprint](../render.yaml): Node web service rooted at server, install then TypeScript build, start via npm start (dist/index.js), health path /api/health, commit-triggered deployment configured. [Rollout notes](../server/ROLLOUT.md) describe Vercel for the frontend. These are intended targets, not evidence of current releases or dashboard settings. No deployment, environment read, CI invocation or remote check was performed.
- Server development uses ts-node-dev transpile-only. The separate type check matters. Production compilation uses strict TypeScript, CommonJS, resolveJsonModule, src to dist. A backend-only build will not check frontend imports from the backend. No repository-hosted CI workflow or separate queue service identified.
- Express trusts one proxy hop. CORS combines hardcoded origins, configured origins, no-origin clients and a Vercel hostname pattern. This is broader than proof of ownership of a preview. JSON is limited to 5 MB with a raw copy for webhook verification. Multipart has independent limits. A body-key sanitizer precedes the routes. Authentication is still mandatory where specified.
- Shared rate limiter instances in index.ts cover authentication, checkout, payout and upload (30/15m) and sensitive submissions (10/h); conversation POSTs have 30/min, with additional media, school and scan limits. These are process-local by default. Deployment behind extra proxies or multiple replicas changes practical enforcement.

## Configuration map

Names only. Never put private service settings into a browser bundle, links, tickets or documentation.

| Names | Consumer and missing-setting behavior |
|---|---|
| NEXT_PUBLIC_API_URL | Browser API base including API prefix. A frontend build pointed at the wrong backend can look like an account outage. |
| NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY | Legacy helpers, not required for the identified Express login path. |
| MONGO_URI, JWT_SECRET | Database bootstrap and session signing. Missing signing secret throws before listen; missing DB leaves degraded service. |
| PORT, NODE_ENV, RENDER_GIT_COMMIT | Bind port, production validations, optional release prefix. |
| CLIENT_URL | Allowed origins and canonical email/checkout links. Check canonical ordering and scheme. |
| CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET | Storage and authenticated photo access. Presence only is reflected in health. |
| OPENAI_API_KEY, OPENAI_VISION_MODEL | Vision access and optional model choice. Manual/unavailable paths must remain usable. |
| KIRI_API_KEY, KIRI_DOWNLOAD_HOSTS, KIRI_DAILY_LIMIT | Local scan submission, allowed download hosts and global daily budget. A budget is not a provider price. |
| YOUVERIFY_API_KEY | Automated lister verification; manual pilot is a separate eligibility decision. |
| RESEND_API_KEY, EMAIL_FROM | Branded mail; production validation includes sender and link checks. |
| PAYSTACK_SECRET_KEY | Backend payment mode, verification, provider requests and webhook validation. |
| DISABLE_VIEWING_REMINDERS, DISABLE_LISTING_REMINDERS, DISABLE_ROOM_ALERTS | Independent scheduling controls. They do not disable other workers or transactional calls. |
| PILOT_SEED_PASSWORD, ADMIN_EMAIL, ADMIN_PASSWORD, SEED_PASSWORD | Privileged bootstrap/fixture settings vary by script; never use these to test health. |
| SPACIA_TEST_MONGOD | Test-only path to a local executable, not a database connection string. |

## Process lifecycle

[Entry point](../server/src/index.ts) starts listening before database success. Health reports 503 until connected, then 200 even if a provider is unavailable. After connection it starts five worker loops. Some use local busy flags, others conditional database claims. An API host that sleeps interrupts timers; scaling horizontally can duplicate work not protected by durable claims.

| Work | Source under server/src | Timing and limits | Failure semantics |
|---|---|---|---|
| DB startup | config/db.ts:8 | 15s selection timeout, 10s retry delay | Missing connection variable leaves the startup promise pending. Workers wait. |
| Viewing reminders | services/viewing-reminders.service.ts:10,51,79 | Every 10 minutes; 24h and 2h windows with 10m grace either side; up to 50 per window | One sent flag per window, not per recipient. Downtime can skip a window. |
| Availability mail | services/listing-reminders.service.ts:6,12,43 | Every 6h; active older than 25 days; at most 50 per sweep | Previous reminder compared to last confirmation; no global exactly-once guarantee. |
| Room alerts | services/room-alerts.ts:35,64,121 | 30s tick, up to 40 rooms for collection; weekly Monday 07:00 UTC; 5m mail lease | Upsert dedup, preference recheck, provider idempotency key, exponential retry; clears due after 8 failures. Inbox is separate. |
| Finance | controllers/payments.controller.ts:173,198 | 30s after a run; up to 20 iterations; claim advances 60s | Pending charges selected only when created within last 24h. Processing refunds and transfers are separately eligible. All-settled isolates failures. |
| Scans (local) | services/room-scans.ts:59,98 | Configured worker ticks every 15s; one due claim advanced 4m; subsequent polling or backoff | Upload interrupted after 5m; job timeout 48h. Worker depends on provider configuration. |
| Expiry | controllers/listings.controller.ts:32 | Request-driven bulk update, at most once per 10m per process | Not a timer. Old active dated records can persist until a triggering read. |

## External contracts

Server paths below are relative to server/src unless prefixed src/.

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

## Diagnostic order for a local simulation

1. Classify connection failure, CORS rejection, HTTP status, missing route or malformed JSON. Verify the intended API prefix in a mock build. Inspect only status and redacted error category.
2. Distinguish no listener from listener with degraded DB, using a local harness only. Do not resolve an authentication failure by broadly relaxing network access.
3. Compare 401, 403, ownership-filtered 404 and conflict 409. Check whether the browser is showing cached data with a refresh failure.
4. Separate transaction commit, provider acknowledgement, worker state and eventual visibility. Track age of oldest due item, retries, queue depth and delivery acceptance as proposed metrics. Do not log account details or payment payloads.
5. Before any future rollout, require a reviewed release diff, tested restoration path and staging evidence for each enabled external service. The rollout notes call for credential rotation and historical settlement review. These are operator tasks, not steps run by this review.

## Direct package inventory

From package.json and corresponding package-lock.json, not a runtime audit or a recommendation to upgrade. Some type packages are runtime-manifest entries on the server.

### Root

| Package | Requested | Resolved | Manifest group |
|---|---|---|---|
| @photo-sphere-viewer/core | `^5.14.1` | 5.14.1 | run |
| @sparkjsdev/spark | `^2.4.0` | 2.4.0 | run |
| @supabase/ssr | `^0.10.3` | 0.10.3 | run |
| @supabase/supabase-js | `^2.105.4` | 2.105.4 | run |
| clsx | `^2.1.1` | 2.1.1 | run |
| framer-motion | `^12.38.0` | 12.38.0 | run |
| lenis | `^1.3.30` | 1.3.30 | run |
| lucide-react | `^1.14.0` | 1.14.0 | run |
| maplibre-gl | `^5.24.2` | 5.24.2 | run |
| next | `16.2.6` | 16.2.6 | run |
| react | `19.2.4` | 19.2.4 | run |
| react-dom | `19.2.4` | 19.2.4 | run |
| swr | `^2.5.1` | 2.5.1 | run |
| tailwind-merge | `^3.6.0` | 3.6.0 | run |
| three | `^0.184.0` | 0.184.0 | run |
| @tailwindcss/postcss | `^4` | 4.3.0 | dev |
| @types/node | `^20` | 20.19.40 | dev |
| @types/react | `^19` | 19.2.14 | dev |
| @types/react-dom | `^19` | 19.2.3 | dev |
| @types/three | `^0.184.1` | 0.184.1 | dev |
| eslint | `^9` | 9.39.4 | dev |
| eslint-config-next | `16.2.6` | 16.2.6 | dev |
| tailwindcss | `^4` | 4.3.0 | dev |
| typescript | `^5` | 5.9.3 | dev |

### Server

| Package | Requested | Resolved | Manifest group |
|---|---|---|---|
| @types/bcryptjs | `^2.4.6` | 2.4.6 | run |
| @types/cors | `^2.8.19` | 2.8.19 | run |
| @types/express | `^5.0.6` | 5.0.6 | run |
| @types/jsonwebtoken | `^9.0.10` | 9.0.10 | run |
| @types/multer | `^2.1.0` | 2.1.0 | run |
| @types/node | `^25.6.2` | 25.6.2 | run |
| @types/yauzl | `^3.4.0` | 3.4.0 | run |
| bcryptjs | `^3.0.3` | 3.0.3 | run |
| cloudinary | `^1.41.3` | 1.41.3 | run |
| cors | `^2.8.6` | 2.8.6 | run |
| dotenv | `^17.4.2` | 17.4.2 | run |
| express | `^5.2.1` | 5.2.1 | run |
| express-rate-limit | `^7.5.1` | 7.5.1 | run |
| jsonwebtoken | `^9.0.3` | 9.0.3 | run |
| mongoose | `^8.23.1` | 8.24.15 | run |
| multer | `^2.1.1` | 2.5.0 | run |
| multer-storage-cloudinary | `^4.0.0` | 4.0.0 | run |
| resend | `^6.12.3` | 6.12.3 | run |
| sharp | `0.34.5` | 0.34.5 | run |
| typescript | `^6.0.3` | 6.0.3 | run |
| yauzl | `^3.4.0` | 3.4.0 | run |
| fflate | `^0.8.4` | 0.8.4 | dev |
| ts-node-dev | `^2.0.0` | 2.0.0 | dev |
