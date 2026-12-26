# Database field guide

2026-12-26 | main | HEAD 8debfe023354b35e9018e1099bb0d88bdcf273c9 + local working tree (including uncommitted scan work)

Mongoose model metadata inspected locally without opening a connection. The 16 schemas below are declarations, not an assertion about deployed collections, indexes, encryption, versions or record counts. "Required" describes schema validation, not fields a client must supply: defaults, middleware, conditional rules and controller checks are separate. MongoDB supplies an _id index independently. No ordered migration runner found; scripts and seed endpoints are not migrations.

```mermaid
erDiagram
  User ||--o{ Listing : owns
  Listing ||--o{ Payment : checkout
  Listing ||--o| PilotWaiver : mayUse
  Listing ||--o{ RoomScan : rooms
  User ||--o{ PhotoCheck : stages
  User ||--o{ VerificationFile : submits
  User ||--o{ SchoolInterest : follows
  SchoolInterest ||--o{ RoomAlert : matches
  Listing ||--o{ RoomAlert : triggers
  Listing ||--o{ Viewing : schedules
  Viewing ||--o| Review : qualifies
  Listing ||--o{ Reservation : holds
  Listing ||--o{ Conversation : concerns
  User ||--o{ Conversation : participates
  Conversation o|--o{ Report : evidence
```

Edges describe intent, not database-enforced foreign keys. The diagram omits secondary roles and optional links. School codes and budget buckets are logical keys. GridFS uses file and chunk documents (see server/src/services/room-scans.ts). References alone do not delete children. Deleting a listing can leave historical chat, saved IDs, financial references and notifications.

## How to reason about a change

1. Start with the controller predicate, not the schema. A verified owner may still have pending, flagged, rented or zero-stock rooms.
2. Compare independent reads versus an atomic conditional update. For example, status + updatedAt on listing edits prevents many stale overwrites. Payment and waiver changes spanning models use sessions; tests need a replica set.
3. On synthetic records only, compare execution statistics for a school/status sort and an unanchored search. Record scanned/returned ratio, sort stage and owner-ID list size before proposing a compound index.
4. Proposed evolution: support old and new shapes on reads, backfill in restartable batches, detect duplicates before building uniqueness, verify counts, then tighten validation. Define rollback before dropping any field. Do not run seed or repair tools as a migration.

## Conversation

`server/src/models/Conversation.ts` · collection `conversations`

One thread per pair key. Student and lister IDs control reads; messages and proof replies embed together. Sparse uniqueness cannot deduplicate old missing keys. Each new message grows one document.

Declared indexes (keys, then options):

- `{"pair":1}` `unique: true` `sparse: true`

| Path | Type | Required | Relationship / allowed values |
|---|---|---|---|
| `listing_id` | ObjectId | yes | ref Listing |
| `student_id` | ObjectId | yes | ref User |
| `landlord_id` | ObjectId | yes | ref User |
| `messages` | Array of documents | - | - |
| `messages[].sender_id` | ObjectId | yes | ref User |
| `messages[].content` | String | yes | - |
| `messages[].created_at` | Date | - | - |
| `messages[].photos` | Array&lt;String&gt; | - | - |
| `messages[].proof_request` | String | - | bedroom, bathroom, kitchen, entrance, water_source, meter |
| `messages[].proof_reply_to` | String | - | - |
| `messages[].proof_result` | String | - | matched, not_detected, unavailable |
| `messages[].proof_photo` | Number | - | - |
| `messages[]._id` | ObjectId | - | - |
| `pair` | String | - | - |
| `student_read_at` | Date | - | - |
| `landlord_read_at` | Date | - | - |
| `last_message_at` | Date | - | - |
| `_id` | ObjectId | - | - |
| `createdAt` | Date | - | - |
| `updatedAt` | Date | - | - |
| `__v` | Number | - | - |

## Listing

`server/src/models/Listing.ts` · collection `listings`

Supply, prices in naira per year and one-time fees, pin, proof, inventory, publication and alert state. University is a string code, not a School FK. Read visibility also depends on the owner. Never treat the status index as proof of coverage for a regex search.

Declared indexes (keys, then options):

- `{"nearest_university":1,"status":1}`
- `{"published_at":1}` `partialFilterExpression: {"alerts_processed":false}`
- `{"price_per_year":1}`
- `{"total_move_in_cost":1}`
- `{"distance_minutes":1}`
- `{"lister_type":1}`
- `{"availability_confirmed_at":-1}`

| Path | Type | Required | Relationship / allowed values |
|---|---|---|---|
| `landlord_id` | ObjectId | yes | ref User |
| `title` | String | yes | - |
| `property_type` | String | yes | single_room, self_contain, mini_flat, flat, shared_room |
| `address` | String | yes | - |
| `nearest_university` | String | yes | - |
| `nearest_gate` | String | - | - |
| `transport_cost` | Number | - | - |
| `route_note` | String | - | - |
| `location` | Embedded document | - | - |
| `location.lat` | Number | yes | - |
| `location.lng` | Number | yes | - |
| `distance_minutes` | Number | yes | - |
| `price_per_year` | Number | yes | - |
| `agency_fee` | Number | - | - |
| `agreement_fee` | Number | - | - |
| `caution_fee` | Number | - | - |
| `service_charge` | Number | - | - |
| `other_fees` | Number | - | - |
| `total_move_in_cost` | Number | - | - |
| `lister_type` | String | - | direct_owner, landlord, agent |
| `availability_date` | Date | yes | - |
| `min_stay_months` | Number | - | - |
| `rooms_available` | Number | yes | - |
| `bathroom_type` | String | yes | shared, private |
| `furnishing` | String | yes | furnished, semi_furnished, unfurnished |
| `gender_policy` | String | - | mixed, female_only, male_only |
| `utilities` | Array&lt;String&gt; | - | - |
| `amenities` | Array&lt;String&gt; | - | - |
| `house_rules` | String | - | - |
| `room_proof.bedroom` | Boolean | - | - |
| `room_proof.bathroom` | Boolean | - | - |
| `room_proof.kitchen` | Boolean | - | - |
| `room_proof.entrance` | Boolean | - | - |
| `room_proof.water_source` | Boolean | - | - |
| `room_proof.meter` | Boolean | - | - |
| `photos` | Array&lt;String&gt; | - | - |
| `has_360_tour` | Boolean | - | - |
| `tour_photos` | Array&lt;String&gt; | - | - |
| `tour_url` | String | - | - |
| `video_url` | String | - | - |
| `status` | String | - | active, pending, rented, expired, flagged |
| `views` | Number | - | - |
| `inquiries` | Number | - | - |
| `availability_confirmed_at` | Date | - | - |
| `published_at` | Date | - | - |
| `alerts_processed` | Boolean | - | - |
| `reconfirm_reminder_sent_at` | Date | - | - |
| `proof_verified` | Boolean | - | - |
| `visited_by_spacia` | Boolean | - | - |
| `pilot_status` | String | - | requested, approved, declined |
| `is_demo` | Boolean | - | - |
| `suspicious` | Boolean | - | - |
| `ai_proof.score` | Number | - | - |
| `ai_proof.status` | String | - | not_run, pass, review, fail |
| `ai_proof.provider` | String | - | openai, heuristic |
| `ai_proof.evidence` | Array of documents | - | - |
| `ai_proof.evidence[].photo` | Number | - | - |
| `ai_proof.evidence[].detected` | Array&lt;String&gt; | - | - |
| `ai_proof.detected` | Array&lt;String&gt; | - | - |
| `ai_proof.missing` | Array&lt;String&gt; | - | - |
| `ai_proof.matched_amenities` | Array&lt;String&gt; | - | - |
| `ai_proof.unverified_amenities` | Array&lt;String&gt; | - | - |
| `ai_proof.warnings` | Array&lt;String&gt; | - | - |
| `ai_proof.summary` | String | - | - |
| `ai_proof.analyzed_at` | Date | - | - |
| `_id` | ObjectId | - | - |
| `createdAt` | Date | - | - |
| `updatedAt` | Date | - | - |
| `__v` | Number | - | - |

## Payment

`server/src/models/Payment.ts` · collection `payments`

Listing purchase only. Reference correlates gateway events. A sparse checkout lock only works if released by unsetting, not storing null. Reconciliation is time-indexed.

Declared indexes (keys, then options):

- `{"reference":1}` `unique: true`
- `{"checkout_for":1}` `unique: true` `sparse: true`
- `{"reconcile_at":1}`

| Path | Type | Required | Relationship / allowed values |
|---|---|---|---|
| `listing_id` | ObjectId | yes | ref Listing |
| `user_id` | ObjectId | yes | ref User |
| `reference` | String | yes | - |
| `amount` | Number | yes | - |
| `checkout_for` | ObjectId | - | - |
| `checkout_url` | String | - | - |
| `mode` | String | - | live, test |
| `paid_at` | Date | - | - |
| `reconcile_at` | Date | - | - |
| `status` | String | - | pending, success, failed |
| `_id` | ObjectId | - | - |
| `createdAt` | Date | - | - |
| `updatedAt` | Date | - | - |
| `__v` | Number | - | - |

## PhotoCheck

`server/src/models/PhotoCheck.ts` · collection `photochecks`

Temporary owner + URL evidence. TTL is asynchronous; expiry is not a precise deletion deadline. Evidence copied onto listings has a separate lifetime.

Declared indexes (keys, then options):

- `{"expiresAt":1}` `expireAfterSeconds: 0`
- `{"owner":1,"url":1}` `unique: true`

| Path | Type | Required | Relationship / allowed values |
|---|---|---|---|
| `owner` | ObjectId | yes | - |
| `url` | String | yes | - |
| `detected` | Array&lt;String&gt; | yes | - |
| `expiresAt` | Date | yes | - |
| `_id` | ObjectId | - | - |
| `__v` | Number | - | - |

## PilotWaiver

`server/src/models/PilotWaiver.ts` · collection `pilotwaivers`

Fixed application ID arbitrates the first free publication globally. No implicit cascade if the listing is removed.

No additional schema index declared.

| Path | Type | Required | Relationship / allowed values |
|---|---|---|---|
| `_id` | String | - | - |
| `listing_id` | ObjectId | yes | ref Listing |
| `landlord_id` | ObjectId | yes | ref User |
| `approved_by` | ObjectId | yes | ref User |
| `createdAt` | Date | - | - |
| `updatedAt` | Date | - | - |
| `__v` | Number | - | - |

## Report

`server/src/models/Report.ts` · collection `reports`

Open moderation case may target a user, listing or chat photo. Evaluate indexes for status and reported listing before volume grows.

No additional schema index declared.

| Path | Type | Required | Relationship / allowed values |
|---|---|---|---|
| `reporter_id` | ObjectId | yes | ref User |
| `reported_user_id` | ObjectId | - | ref User |
| `reported_listing_id` | ObjectId | - | ref Listing |
| `conversation_id` | ObjectId | - | ref Conversation |
| `message_id` | ObjectId | - | - |
| `photo_number` | Number | - | - |
| `details` | String | - | - |
| `reason` | String | yes | scam, misleading, harassment, fake_listing, hidden_fee, wrong_location, already_rented, unsafe_agent, price_changed, photos_dont_match, other |
| `evidence_url` | String | - | - |
| `notes` | String | - | - |
| `status` | String | - | pending, reviewing, resolved, dismissed |
| `action_taken` | String | - | - |
| `reviewed_by` | ObjectId | - | ref User |
| `_id` | ObjectId | - | - |
| `createdAt` | Date | - | - |
| `updatedAt` | Date | - | - |
| `__v` | Number | - | - |

## Reservation

`server/src/models/Reservation.ts` · collection `reservations`

Historical student deposit. Hold state, refund and transfer status are different axes. Reconcile by stable reference; a reference index alone does not guarantee exactly-once transfer.

Declared indexes (keys, then options):

- `{"reference":1}` `unique: true`
- `{"reconcile_at":1}`
- `{"student_id":1,"createdAt":-1}`
- `{"listing_id":1,"status":1}`

| Path | Type | Required | Relationship / allowed values |
|---|---|---|---|
| `listing_id` | ObjectId | yes | ref Listing |
| `student_id` | ObjectId | yes | ref User |
| `landlord_id` | ObjectId | yes | ref User |
| `reference` | String | yes | - |
| `deposit_amount` | Number | yes | - |
| `platform_fee` | Number | - | - |
| `landlord_amount` | Number | - | - |
| `status` | String | - | pending, held, released, refunding, refunded, cancelled, processing |
| `expires_at` | Date | yes | - |
| `payout_status` | String | - | none, pending, processing, paid, failed |
| `payout_reference` | String | - | - |
| `payout_recipient` | String | - | - |
| `reconcile_at` | Date | - | - |
| `settlement_version` | Number | - | - |
| `refund_status` | String | - | none, processing, done, failed |
| `refund_reference` | String | - | - |
| `_id` | ObjectId | - | - |
| `createdAt` | Date | - | - |
| `updatedAt` | Date | - | - |
| `__v` | Number | - | - |

## Review

`server/src/models/Review.ts` · collection `reviews`

One review per student per listing, even with two qualifying viewings. The linked appointment provides eligibility, not proof of attendance.

Declared indexes (keys, then options):

- `{"listing_id":1,"student_id":1}` `unique: true`

| Path | Type | Required | Relationship / allowed values |
|---|---|---|---|
| `listing_id` | ObjectId | yes | ref Listing |
| `landlord_id` | ObjectId | yes | ref User |
| `student_id` | ObjectId | yes | ref User |
| `viewing_id` | ObjectId | - | ref Viewing |
| `rating` | Number | yes | - |
| `accuracy_rating` | Number | yes | - |
| `responsiveness_rating` | Number | yes | - |
| `value_rating` | Number | yes | - |
| `safety_rating` | Number | yes | - |
| `comment` | String | yes | - |
| `hidden_fees_reported` | Boolean | - | - |
| `room_matched_photos` | Boolean | - | - |
| `safe_area` | Boolean | - | - |
| `_id` | ObjectId | - | - |
| `createdAt` | Date | - | - |
| `updatedAt` | Date | - | - |
| `__v` | Number | - | - |

## RoomAlert

`server/src/models/RoomAlert.ts` · collection `roomalerts`

Inbox record and email work item. Student + listing deduplicates fan-out; due and interest support scheduled work. Recheck visibility before delivery.

Declared indexes (keys, then options):

- `{"student":1,"listing":1}` `unique: true`
- `{"student":1,"read":1,"createdAt":-1}`
- `{"due":1}` `sparse: true`
- `{"interest":1,"due":1}`

| Path | Type | Required | Relationship / allowed values |
|---|---|---|---|
| `student` | ObjectId | yes | - |
| `interest` | ObjectId | yes | - |
| `listing` | ObjectId | yes | - |
| `code` | String | yes | - |
| `read` | Boolean | - | - |
| `due` | Date | - | - |
| `failures` | Number | - | - |
| `emailed` | Date | - | - |
| `_id` | ObjectId | - | - |
| `createdAt` | Date | - | - |
| `updatedAt` | Date | - | - |
| `__v` | Number | - | - |

## RoomScan

`server/src/models/RoomScan.ts` · collection `roomscans`

Metadata and pose per listing and room. The model bytes are in GridFS, not in the document. A provider serial is internal.

Declared indexes (keys, then options):

- `{"listing":1,"room":1}` `unique: true`
- `{"state":1,"pollAt":1}`

| Path | Type | Required | Relationship / allowed values |
|---|---|---|---|
| `listing` | ObjectId | yes | ref Listing |
| `owner` | ObjectId | yes | ref User |
| `room` | String | yes | Bedroom, Living room, Kitchen, Bathroom, Entrance, Compound |
| `state` | String | yes | uploading, processing, failed, ready, published |
| `serial` | String | - | - |
| `reason` | String | - | - |
| `pollAt` | Date | - | - |
| `bytes` | Number | - | - |
| `pose` | Array&lt;Number&gt; | - | - |
| `_id` | ObjectId | - | - |
| `createdAt` | Date | - | - |
| `updatedAt` | Date | - | - |
| `__v` | Number | - | - |

## ScanBudget

`server/src/models/RoomScan.ts` · collection `scanbudgets`

Time-bucket counter for the scan cap. TTL cleanup is separate from enforcement. Defined alongside RoomScan.

Declared indexes (keys, then options):

- `{"expires":1}` `expireAfterSeconds: 0`

| Path | Type | Required | Relationship / allowed values |
|---|---|---|---|
| `_id` | String | - | - |
| `used` | Number | - | - |
| `expires` | Date | - | - |
| `__v` | Number | - | - |

## School

`server/src/models/School.ts` · collection `schools`

Pending/dismissed suggestions and approved additions only. Canonical codes from JSON live outside these constraints, so uniqueness against both sources needs application checks.

Declared indexes (keys, then options):

- `{"key":1}` `unique: true`
- `{"code":1}` `unique: true` `sparse: true`

| Path | Type | Required | Relationship / allowed values |
|---|---|---|---|
| `key` | String | yes | - |
| `name` | String | yes | - |
| `city` | String | yes | - |
| `country` | String | - | - |
| `code` | String | - | - |
| `kind` | String | - | - |
| `status` | String | - | pending, approved, dismissed |
| `reviewedBy` | ObjectId | - | ref User |
| `_id` | ObjectId | - | - |
| `createdAt` | Date | - | - |
| `updatedAt` | Date | - | - |
| `__v` | Number | - | - |

## SchoolInterest

`server/src/models/School.ts` · collection `schoolinterests`

Student-campus edge with mail preference, token and lease. The stable code spans static and approved schools. Defined alongside School.

Declared indexes (keys, then options):

- `{"code":1,"student":1}` `unique: true`

| Path | Type | Required | Relationship / allowed values |
|---|---|---|---|
| `student` | ObjectId | yes | ref User |
| `frequency` | String | - | off, instant, weekly |
| `maxRent` | Number | - | - |
| `roomType` | String | - | - |
| `emailSince` | Date | - | - |
| `unsubscribeToken` | String | - | - |
| `mailLease` | Date | - | - |
| `code` | String | yes | - |
| `_id` | ObjectId | - | - |
| `createdAt` | Date | - | - |
| `updatedAt` | Date | - | - |
| `__v` | Number | - | - |

## User

`server/src/models/User.ts` · collection `users`

Identity, authorization, saved IDs, verification, payout and recovery state share a record. Select fields per use case. Never serialize a raw user to a client or log it.

Declared indexes (keys, then options):

- `{"email":1}` `unique: true`

| Path | Type | Required | Relationship / allowed values |
|---|---|---|---|
| `full_name` | String | yes | - |
| `email` | String | yes | - |
| `phone` | String | yes | - |
| `password` | String | yes | - |
| `session_version` | Number | - | - |
| `role` | String | yes | student, landlord, agent, admin |
| `avatar_url` | String | - | - |
| `university` | String | - | - |
| `level` | String | - | - |
| `student_id` | String | - | - |
| `business_name` | String | - | - |
| `nin` | String | - | - |
| `cac_number` | String | - | - |
| `verification_docs` | Array&lt;String&gt; | - | - |
| `verification_note` | String | - | - |
| `verification_method` | String | - | in_person, automated |
| `verification_id_checked` | Boolean | - | - |
| `verification_authority_checked` | Boolean | - | - |
| `verification_consent_at` | Date | - | - |
| `verification_reviewed_at` | Date | - | - |
| `verification_reviewed_by` | ObjectId | - | ref User |
| `email_verified` | Boolean | - | - |
| `email_verification_token` | String | - | - |
| `email_verification_expires` | Date | - | - |
| `password_reset_token` | String | - | - |
| `password_reset_expires` | Date | - | - |
| `saved_listings` | Array&lt;ObjectId&gt; | - | ref Listing |
| `verification_status` | String | - | unverified, pending, verified, suspended |
| `universities` | Array&lt;String&gt; | - | - |
| `is_active` | Boolean | - | - |
| `bank_code` | String | - | - |
| `bank_name` | String | - | - |
| `bank_account_number` | String | - | - |
| `bank_account_name` | String | - | - |
| `payout_recipient_code` | String | - | - |
| `_id` | ObjectId | - | - |
| `createdAt` | Date | - | - |
| `updatedAt` | Date | - | - |
| `__v` | Number | - | - |

## VerificationFile

`server/src/models/VerificationFile.ts` · collection `verificationfiles`

Restricted binary attachment for an applicant. Addressable by ID but the controller also checks applicant or admin. Deletion and retention need explicit policy.

Declared indexes (keys, then options):

- `{"applicant":1}`

| Path | Type | Required | Relationship / allowed values |
|---|---|---|---|
| `applicant` | ObjectId | yes | - |
| `mime` | String | yes | - |
| `bytes` | Buffer | yes | - |
| `_id` | ObjectId | - | - |
| `createdAt` | Date | - | - |
| `updatedAt` | Date | - | - |
| `__v` | Number | - | - |

## Viewing

`server/src/models/Viewing.ts` · collection `viewings`

Student-listing appointment. A partial lifetime key prevents simultaneous active requests when populated. Past pending/confirmed rows are handled at rebooking.

Declared indexes (keys, then options):

- `{"active_pair":1}` `unique: true` `sparse: true`

| Path | Type | Required | Relationship / allowed values |
|---|---|---|---|
| `listing_id` | ObjectId | yes | ref Listing |
| `student_id` | ObjectId | yes | ref User |
| `landlord_id` | ObjectId | yes | ref User |
| `requested_date` | Date | yes | - |
| `active_pair` | String | - | - |
| `message` | String | - | - |
| `status` | String | - | pending, confirmed, declined, cancelled |
| `reminder_24h_sent` | Boolean | - | - |
| `reminder_2h_sent` | Boolean | - | - |
| `_id` | ObjectId | - | - |
| `createdAt` | Date | - | - |
| `updatedAt` | Date | - | - |
| `__v` | Number | - | - |

See [journeys](DATA_FLOWS.md), [access rules](AUTHENTICATION.md) and [feature chapters](FEATURE_INVENTORY.md).
