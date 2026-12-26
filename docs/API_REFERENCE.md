# HTTP contract map

2026-12-26 | main | HEAD 8debfe023354b35e9018e1099bb0d88bdcf273c9 + local working tree (including uncommitted scan work)

88 method/path pairs. [Entry point](../server/src/index.ts) mounts all routes; each row links to Express registration, then named handler where separate. No Next API or server action layer found in src/app. This is a static map of expected requests and effects, not a provider-tested OpenAPI contract.

**GET /api/health** (public, [L124](../server/src/index.ts#L124)): 200 when Mongoose is connected, otherwise 503. Returns status, db, optional release prefix and email/photos configuration flags. Not a delivery or payment probe. The root path is not a health route.

Auth = authenticated active account, Lister = agent or landlord, Owner = owning lister, Party = relevant student or lister, Link = possession of a valid token, Signed = provider signature. Permissions include controller filters, not just route middleware. Authentication uses Authorization: Bearer followed by a session token. Use JSON except for multipart uploads; do not set a multipart boundary manually. IDs are Mongo IDs except explicit code, room, reference, special read-all path and photo keys. A prefixed ? marks query parameters. Response descriptions summarize, not exhaustive validation rules.

## Listing inputs

- Search: search, university, nearest_gate, min_price, max_price, property_type, max_total_cost, max_distance, gender_policy, amenities, direct_owner_only, live_only, page, limit (12 default, 50 max), sort (verified, newest, price_asc, price_desc, total_cost_asc, closest). See [getListings](../server/src/controllers/listings.controller.ts#L89). Rent is annual, not monthly. The move-in total excludes travel.
- Writes: title, property_type, address, nearest_university, nearest_gate, distance_minutes, optional location, price_per_year, fees, rooms_available, availability_date, stay and accommodation details, utilities, amenities, photos and tour fields. See [schema](DATABASE.md#listing) and [write allowlist](../server/src/controllers/listings.controller.ts#L50). Creation may include pilot_request. Owner, proof, final price total and publication are server concerns.
- Local fixture example: `GET /api/listings?university=UNILAG&max_distance=15&live_only=true&page=1`. Expect a page envelope even if empty. A detail GET is not side-effect free.

## Failure conventions

400 malformed/invalid or bad credentials; 401 missing, expired or revoked token; 403 suspended or forbidden; 404 missing or inaccessible; 409 duplicate/conflict; 413 size limit; 429 throttled; 5xx unexpected or upstream/configuration failure. Individual controllers vary. Most errors use a message; rate limiters may return text. Inspect the actual status and content type. Never log bodies, token query strings, signed payloads or private media. Do not automatically retry a toggle, send or money action.

## admin

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `GET /api/admin/stats` | Admin | account and listing counts | [L13](../server/src/routes/admin.routes.ts#L13) [getStats](../server/src/controllers/admin.controller.ts#L18) |
| `GET /api/admin/launch-readiness` | Admin | configuration and data readiness checks | [L14](../server/src/routes/admin.routes.ts#L14) [getLaunchReadiness](../server/src/controllers/admin.controller.ts#L41) |
| `POST /api/admin/seed-pilot` | Admin | seed pilot fixtures (writes; do not use as health check) | [L15](../server/src/routes/admin.routes.ts#L15) [seedPilotData](../server/src/controllers/admin.controller.ts#L32) |
| `GET /api/admin/verifications` | Admin | verification queue | [L16](../server/src/routes/admin.routes.ts#L16) [getVerificationQueue](../server/src/controllers/admin.controller.ts#L244) |
| `PATCH /api/admin/verifications/:id` | Admin | status; manual method, submitted_at, id_checked, authority_checked -> decision | [L17](../server/src/routes/admin.routes.ts#L17) [updateVerification](../server/src/controllers/admin.controller.ts#L256) |
| `GET /api/admin/reports` | Admin | moderation queue | [L18](../server/src/routes/admin.routes.ts#L18) [getReports](../server/src/controllers/admin.controller.ts#L287) |
| `PATCH /api/admin/reports/:id` | Admin | status, notes -> reviewed case | [L19](../server/src/routes/admin.routes.ts#L19) [updateReport](../server/src/controllers/admin.controller.ts#L300) |
| `GET /api/admin/users` | Admin | ?role, verification_status, page, limit -> users, total | [L20](../server/src/routes/admin.routes.ts#L20) [getUsers](../server/src/controllers/admin.controller.ts#L325) |
| `PATCH /api/admin/users/:id/toggle` | Admin | invert active flag | [L21](../server/src/routes/admin.routes.ts#L21) [toggleUserStatus](../server/src/controllers/admin.controller.ts#L464) |
| `GET /api/admin/listings` | Admin | ?status, page, limit -> listings, total | [L22](../server/src/routes/admin.routes.ts#L22) [getAllListings](../server/src/controllers/admin.controller.ts#L345) |
| `PATCH /api/admin/listings/:id/pilot` | Admin | decision, updatedAt -> status and pilot_status | [L23](../server/src/routes/admin.routes.ts#L23) [decidePilot](../server/src/controllers/admin.controller.ts#L364) |
| `PATCH /api/admin/listings/:id/proof` | Admin | proof_verified, visited_by_spacia, is_demo, suspicious -> listing | [L24](../server/src/routes/admin.routes.ts#L24) [updateListingProof](../server/src/controllers/admin.controller.ts#L426) |
| `POST /api/admin/listings/:id/analyze-proof` | Admin | recheck listing photos -> listing and possible scan_error | [L25](../server/src/routes/admin.routes.ts#L25) [analyzeListingProof](../server/src/controllers/admin.controller.ts#L450) |
| `PATCH /api/admin/listings/:id` | Admin | status -> listing | [L26](../server/src/routes/admin.routes.ts#L26) [adminUpdateListing](../server/src/controllers/admin.controller.ts#L402) |

## alerts

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `POST /api/alerts/unsubscribe` | Link | token -> stop mail | [L15](../server/src/routes/alerts.routes.ts#L15) |
| `GET /api/alerts/demand` | Lister | aggregate counts | [L28](../server/src/routes/alerts.routes.ts#L28) |
| `GET /api/alerts/preferences` | Student | preferences + verified | [L41](../server/src/routes/alerts.routes.ts#L41) |
| `PATCH /api/alerts/preferences/:code` | Student | frequency, roomType, maxRent -> updated preference | [L50](../server/src/routes/alerts.routes.ts#L50) |
| `GET /api/alerts` | Student | ?count=true or before=ObjectId -> unread or unread, items, more | [L74](../server/src/routes/alerts.routes.ts#L74) |
| `PATCH /api/alerts/read/:id` | Student | id or all -> mark read | [L95](../server/src/routes/alerts.routes.ts#L95) |

## auth

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `POST /api/auth/signup` | Public | full_name, email, phone, password, role; optional university, level, business_name -> 201 token, user, verification_email | [L7](../server/src/routes/auth.routes.ts#L7) [signup](../server/src/controllers/auth.controller.ts#L36) |
| `POST /api/auth/login` | Public | email, password -> token + user | [L8](../server/src/routes/auth.routes.ts#L8) [login](../server/src/controllers/auth.controller.ts#L118) |
| `GET /api/auth/verify-email` | Link | ?token -> consume verification link | [L9](../server/src/routes/auth.routes.ts#L9) [verifyEmail](../server/src/controllers/auth.controller.ts#L82) |
| `POST /api/auth/resend-verification` | Auth | request verification mail | [L10](../server/src/routes/auth.routes.ts#L10) [resendVerification](../server/src/controllers/auth.controller.ts#L102) |
| `POST /api/auth/forgot-password` | Public | email -> generic acknowledgement | [L11](../server/src/routes/auth.routes.ts#L11) [forgotPassword](../server/src/controllers/auth.controller.ts#L143) |
| `POST /api/auth/reset-password` | Link | token, password -> change password and invalidate sessions | [L12](../server/src/routes/auth.routes.ts#L12) [resetPassword](../server/src/controllers/auth.controller.ts#L163) |
| `GET /api/auth/me` | Auth | current profile | [L13](../server/src/routes/auth.routes.ts#L13) [getMe](../server/src/controllers/auth.controller.ts#L188) |

## copilot

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `POST /api/copilot/recommend` | Public | prompt -> summary, preferences, recommendations, suggested_questions | [L6](../server/src/routes/copilot.routes.ts#L6) [recommendListings](../server/src/controllers/copilot.controller.ts#L154) |

## listers

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `GET /api/listers/:id` | Public | public profile + trust and listings | [L6](../server/src/routes/listers.routes.ts#L6) [getListerProfile](../server/src/controllers/listers.controller.ts#L8) |

## listings

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `GET /api/listings` | Public | filters below -> listings, total, page, pages | [L10](../server/src/routes/listings.routes.ts#L10) [getListings](../server/src/controllers/listings.controller.ts#L89) |
| `GET /api/listings/mine` | Owner | own listings + fee_paid | [L11](../server/src/routes/listings.routes.ts#L11) [getMyListings](../server/src/controllers/listings.controller.ts#L331) |
| `GET /api/listings/mine/:id` | Owner | editable record | [L12](../server/src/routes/listings.routes.ts#L12) [getOwnedListing](../server/src/controllers/listings.controller.ts#L208) |
| `GET /api/listings/:id` | Public | visible listing; increments views | [L13](../server/src/routes/listings.routes.ts#L13) [getListing](../server/src/controllers/listings.controller.ts#L190) |
| `POST /api/listings` | Lister | listing fields below -> pending listing | [L14](../server/src/routes/listings.routes.ts#L14) [createListing](../server/src/controllers/listings.controller.ts#L214) |
| `PATCH /api/listings/:id/confirm-availability` | Owner | refresh availability | [L15](../server/src/routes/listings.routes.ts#L15) [confirmAvailability](../server/src/controllers/listings.controller.ts#L344) |
| `PUT /api/listings/:id` | Owner | allowlisted fields -> edited record | [L16](../server/src/routes/listings.routes.ts#L16) [updateListing](../server/src/controllers/listings.controller.ts#L250) |
| `DELETE /api/listings/:id` | Owner | delete if guards allow | [L17](../server/src/routes/listings.routes.ts#L17) [deleteListing](../server/src/controllers/listings.controller.ts#L315) |

## messages

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `GET /api/conversations` | Auth | participant inbox | [L13](../server/src/routes/messages.routes.ts#L13) [getConversations](../server/src/controllers/messages.controller.ts#L14) |
| `GET /api/conversations/:id` | Party | thread | [L14](../server/src/routes/messages.routes.ts#L14) [getConversation](../server/src/controllers/messages.controller.ts#L31) |
| `POST /api/conversations` | Student | listing_id, content or message -> start or reuse | [L15](../server/src/routes/messages.routes.ts#L15) [startConversation](../server/src/controllers/messages.controller.ts#L49) |
| `POST /api/conversations/:id/messages` | Party | content, proof_request or proof_reply_to; optional multipart photos (up to 5) | [L26](../server/src/routes/messages.routes.ts#L26) [sendMessage](../server/src/controllers/messages.controller.ts#L101) |
| `GET /api/conversations/:id/photos/:photo` | Party | ?preview=1 or full -> image bytes | [L36](../server/src/routes/messages.routes.ts#L36) [getPhoto](../server/src/controllers/messages.controller.ts#L188) |
| `POST /api/conversations/:id/photos/:photo/report` | Recipient | reason, details -> moderation report | [L37](../server/src/routes/messages.routes.ts#L37) [reportPhoto](../server/src/controllers/messages.controller.ts#L201) |
| `PATCH /api/conversations/:id/read` | Party | last_message_at -> watermark | [L39](../server/src/routes/messages.routes.ts#L39) [markRead](../server/src/controllers/messages.controller.ts#L222) |

## payments

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `POST /api/payments/initialize` | Auth/owner | listing_id -> authorization_url, reference | [L7](../server/src/routes/payments.routes.ts#L7) [initializePayment](../server/src/controllers/payments.controller.ts#L16) |
| `GET /api/payments/verify/:reference` | Auth/owner | reference -> processing (202), failed, paid or live | [L8](../server/src/routes/payments.routes.ts#L8) [verifyPayment](../server/src/controllers/payments.controller.ts#L127) |
| `POST /api/payments/webhook` | Signed | raw Paystack event + signature -> provider acknowledgement | [L9](../server/src/routes/payments.routes.ts#L9) [paystackWebhook](../server/src/controllers/payments.controller.ts#L141) |

## payout

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `GET /api/payout/banks` | Lister | bank choices | [L13](../server/src/routes/payout.routes.ts#L13) [listBanks](../server/src/controllers/payout.controller.ts#L8) |
| `POST /api/payout/resolve` | Lister | bank_code, account_number -> resolved account | [L14](../server/src/routes/payout.routes.ts#L14) [resolveAccount](../server/src/controllers/payout.controller.ts#L23) |
| `POST /api/payout/account` | Lister | bank_code, bank_name, account_number -> registered destination | [L15](../server/src/routes/payout.routes.ts#L15) [savePayoutAccount](../server/src/controllers/payout.controller.ts#L41) |
| `GET /api/payout/account` | Lister | stored account view | [L16](../server/src/routes/payout.routes.ts#L16) [getPayoutAccount](../server/src/controllers/payout.controller.ts#L99) |

## reports

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `POST /api/reports` | Auth | reported_listing_id or reported_user_id, reason, details -> case | [L7](../server/src/routes/reports.routes.ts#L7) [createReport](../server/src/controllers/reports.controller.ts#L7) |

## reservations

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `POST /api/reservations/secure` | Auth | disabled; 403, no new hold | [L16](../server/src/routes/reservations.routes.ts#L16) [secureSpace](../server/src/controllers/reservations.controller.ts#L14) |
| `GET /api/reservations/verify/:reference` | Student owner | verify historical reference | [L17](../server/src/routes/reservations.routes.ts#L17) [verifyReservation](../server/src/controllers/reservations.controller.ts#L65) |
| `POST /api/reservations/:id/confirm` | Student owner | held -> start release | [L18](../server/src/routes/reservations.routes.ts#L18) [confirmMoveIn](../server/src/controllers/reservations.controller.ts#L78) |
| `POST /api/reservations/:id/refund` | Party/admin | request refund subject to state | [L19](../server/src/routes/reservations.routes.ts#L19) [refundReservation](../server/src/controllers/reservations.controller.ts#L97) |
| `POST /api/reservations/:id/retry-refund` | Party/admin | retry failed refund | [L20](../server/src/routes/reservations.routes.ts#L20) [retryRefund](../server/src/controllers/reservations.controller.ts#L154) |
| `POST /api/reservations/:id/retry-payout` | Lister owner/admin | retry failed transfer | [L21](../server/src/routes/reservations.routes.ts#L21) [retryPayout](../server/src/controllers/reservations.controller.ts#L163) |
| `GET /api/reservations/mine` | Auth | records scoped to student_id | [L22](../server/src/routes/reservations.routes.ts#L22) [myReservations](../server/src/controllers/reservations.controller.ts#L119) |
| `GET /api/reservations/received` | Nonstudent | records scoped to landlord_id | [L23](../server/src/routes/reservations.routes.ts#L23) [receivedReservations](../server/src/controllers/reservations.controller.ts#L136) |

## reviews

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `GET /api/listings/:id/reviews` | Public | reviews, avg, total | [L7](../server/src/routes/reviews.routes.ts#L7) [getListingReviews](../server/src/controllers/reviews.controller.ts#L7) |
| `POST /api/listings/:id/reviews` | Auth + eligible | Intended: ratings, comment and flags. Blocker: controller reads listing_id rather than mounted id; see [review](features/reviews.md) | [L8](../server/src/routes/reviews.routes.ts#L8) [createReview](../server/src/controllers/reviews.controller.ts#L23) |

## saved

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `GET /api/saved` | Student | visible saved listings | [L7](../server/src/routes/saved.routes.ts#L7) [getSaved](../server/src/controllers/saved.controller.ts#L7) |
| `GET /api/saved/ids` | Student | saved identifiers | [L8](../server/src/routes/saved.routes.ts#L8) [getSavedIds](../server/src/controllers/saved.controller.ts#L53) |
| `POST /api/saved/:id/toggle` | Student | invert saved status | [L9](../server/src/routes/saved.routes.ts#L9) [toggleSaved](../server/src/controllers/saved.controller.ts#L27) |

## scans

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `GET /api/scans/:listing/manage` | Owner | rooms, scans, eligible and configured flags | [L38](../server/src/routes/scans.routes.ts#L38) |
| `POST /api/scans/:listing/manage/:room` | Eligible owner | multipart frames (20-60 JPEG), consent=yes -> 202 processing | [L44](../server/src/routes/scans.routes.ts#L44) |
| `PATCH /api/scans/:listing/manage/:id` | Owner | publish boolean and pose for publish (eligibility rechecked) | [L81](../server/src/routes/scans.routes.ts#L81) |
| `DELETE /api/scans/:listing/manage/:id` | Owner | delete terminal scan | [L96](../server/src/routes/scans.routes.ts#L96) |
| `GET /api/scans/:listing` | Public | published metadata on visible listing | [L112](../server/src/routes/scans.routes.ts#L112) |
| `GET /api/scans/:listing/manage/:id/file` | Owner | ready/published preview bytes | [L134](../server/src/routes/scans.routes.ts#L134) |
| `GET /api/scans/:listing/:id/file` | Public | published file on visible listing | [L135](../server/src/routes/scans.routes.ts#L135) |

## schools

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `GET /api/schools` | Public | directory with counts | [L14](../server/src/routes/schools.routes.ts#L14) |
| `POST /api/schools/requests` | Public | name, city -> suggestion | [L20](../server/src/routes/schools.routes.ts#L20) |
| `GET /api/schools/interest` | Student | followed codes | [L36](../server/src/routes/schools.routes.ts#L36) |
| `PUT /api/schools/interest/:code` | Student | follow code idempotently | [L39](../server/src/routes/schools.routes.ts#L39) |
| `DELETE /api/schools/interest/:code` | Student | unfollow code | [L50](../server/src/routes/schools.routes.ts#L50) |
| `GET /api/schools/review` | Admin | pending and demand | [L55](../server/src/routes/schools.routes.ts#L55) |
| `PATCH /api/schools/review/:id` | Admin | status; approval code, name, city, kind | [L63](../server/src/routes/schools.routes.ts#L63) |

## upload

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `POST /api/upload/photos` | Lister/admin | multipart photos (up to 20), optional media=tour -> urls, non-tour ai_proof | [L8](../server/src/routes/upload.routes.ts#L8) [uploadPhotos](../server/src/controllers/upload.controller.ts#L5) |

## verification

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `GET /api/verification/status` | Auth | status and pilot availability | [L9](../server/src/routes/verification.routes.ts#L9) [getMyVerificationStatus](../server/src/controllers/verification.controller.ts#L123) |
| `GET /api/verification/documents/:id` | Applicant/admin | private document bytes | [L15](../server/src/routes/verification.routes.ts#L15) [getDocument](../server/src/controllers/verification.controller.ts#L144) |
| `POST /api/verification/in-person` | Agent | consent boolean -> manual review request | [L16](../server/src/routes/verification.routes.ts#L16) [requestInPerson](../server/src/controllers/verification.controller.ts#L49) |
| `POST /api/verification/submit` | Lister | multipart documents (up to 3), nin, consent, selfie, optional cac_number -> submission | [L17](../server/src/routes/verification.routes.ts#L17) [submitVerification](../server/src/controllers/verification.controller.ts#L69) |

## viewings

| Request | Access | Inputs and effect | Route / handler |
|---|---|---|---|
| `POST /api/viewings` | Student | listing_id, future requested_date with zone, message -> request | [L7](../server/src/routes/viewings.routes.ts#L7) [requestViewing](../server/src/controllers/viewings.controller.ts#L13) |
| `GET /api/viewings` | Auth | participant history; student review eligibility | [L8](../server/src/routes/viewings.routes.ts#L8) [getMyViewings](../server/src/controllers/viewings.controller.ts#L53) |
| `PATCH /api/viewings/:id` | Party | status only; no date change | [L9](../server/src/routes/viewings.routes.ts#L9) [updateViewingStatus](../server/src/controllers/viewings.controller.ts#L83) |

See [identity](AUTHENTICATION.md), [worker semantics](INFRASTRUCTURE.md) and [tests](TESTING.md).
