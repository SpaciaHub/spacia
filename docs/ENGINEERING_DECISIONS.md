# Decision record reconstructed from evidence

2026-12-26 | main | HEAD 8debfe023354b35e9018e1099bb0d88bdcf273c9 + local working tree (including uncommitted scan work)

This is not a record of private design meetings. Commit subjects and comments are documentary evidence. The costs and options below are engineering analysis. Server directories below are relative to server/src. Each [feature chapter](FEATURE_INVENTORY.md) includes a narrower Git anchor, a hypothesis about the design and a proposed alternative.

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

## History worth reading

Selected changed paths, not exhaustive diffs or a chronological release log. Read a commit with `git show --stat <short-hash>`, then restrict the diff to a non-sensitive source file. Never paste historical config, seeds or credentials into a handoff.

| Commit | Actual subject | Selected changed paths |
|---|---|---|
| `560c358` | feat: saved listings, Paystack payments, forgot/reset password, 360 tour viewer | `package.json`, `server/seed.ts`, `server/src/controllers/auth.controller.ts` |
| `50c3f99` | Enforce listing payment before activation | `server/src/controllers/listings.controller.ts` |
| `e39ff3f` | Add Secure this space deposit + escrow reservations | `server/src/controllers/reservations.controller.ts`, `server/src/index.ts`, `server/src/models/Reservation.ts` |
| `111a69a` | Harden refunds/payouts: status tracking, retry, lister refund | `server/src/controllers/reservations.controller.ts`, `server/src/models/Reservation.ts`, `server/src/routes/reservations.routes.ts` |
| `94350ac` | Fix backend security holes, escrow races and startup hang | `server/src/controllers/reservations.controller.ts`, `server/package.json`, `server/scripts/create-admin.js` |
| `9b9d21d` | Make deposits and payouts recoverable, enforce listing verification and harden authentication | `server/src/controllers/reservations.controller.ts`, `server/ROLLOUT.md`, `server/package.json` |
| `4326f8a` | Demote stale listings instead of hiding; add re-confirm reminders | `server/src/controllers/listings.controller.ts`, `server/src/index.ts`, `server/src/models/Listing.ts` |
| `6009669` | Dashboard: Map room with real listing pins | `server/src/controllers/reservations.controller.ts`, `package.json`, `server/src/controllers/admin.controller.ts` |
| `c3ee9ed` | Complete pilot agent verification, one-time listing waiver and lead flow | `server/src/controllers/admin.controller.ts`, `server/src/controllers/listers.controller.ts`, `server/src/controllers/listings.controller.ts` |
| `7b47964` | Make sub-final the homepage | `src/app/designs/original/page.tsx`, `src/app/designs/page.tsx`, `src/app/designs/sub-final/page.tsx` |
| `23382c1` | Revert "Redesign dashboard + listings as "Loupe": light-table/darkroom inspection UI" | `src/app/(main)/dashboard/page.tsx`, `src/app/(main)/listings/page.tsx`, `src/components/dashboard/DashboardShell.tsx` |
| `a743a5f` | Open school selection across Spacia with national directory, admin approvals and student demand | `server/src/controllers/auth.controller.ts`, `server/src/controllers/copilot.controller.ts`, `server/src/controllers/listings.controller.ts` |
| `2b3a58d` | Deliver school room alerts, student inbox and campus demand for listers | `server/src/controllers/admin.controller.ts`, `server/src/controllers/listings.controller.ts`, `server/src/controllers/payments.controller.ts` |
| `9095ae2` | Use photo-level AI evidence for listing checks and ProofRank | `server/src/controllers/copilot.controller.ts`, `server/src/controllers/listings.controller.ts`, `server/src/controllers/upload.controller.ts` |
| `6d5be2b` | Report photo scan failures to admins without changing listing evidence | `server/src/controllers/admin.controller.ts`, `server/src/services/ai-proof.service.ts`, `server/test/backend.test.cjs` |
| `1c72b7f` | Recover dashboard reads after outages and handle rejected sessions | `src/app/(auth)/login/page.tsx`, `src/app/(main)/dashboard/saved/page.tsx`, `src/app/(main)/dashboard/secured/page.tsx` |
| `3a03638` | Score individual photo detections and improve verification, emails and signed-in navigation | `server/src/controllers/copilot.controller.ts`, `server/src/services/email.service.ts`, `server/src/utils/photoEvidence.ts` |
| `8debfe0` | Add private chat photos and AI-checked proof requests, and space listing actions | `server/package.json`, `server/src/controllers/messages.controller.ts`, `server/src/models/Conversation.ts` |

## Three lessons in evidence

**Find the disabling change.** The subject of 6009669 mentions dashboard pins. A search by introduced string, `git log -S"Online deposits are unavailable" -- server/src/controllers/reservations.controller.ts`, also identifies that commit. The live-in-code reason for refusal is an unconditional 403 at lines 14-16. The subject alone does not establish why the founder disabled it.

**Separate superseded designs from active code.** Reverts 4d99cb3, 4c87a79, 08bb32c and 23382c1 include browse, detail and dashboard experiments. Use the current page imports, not screenshots or old redesign handbooks, to decide which surface a change affects. The six design comparisons still have routes.

**Use the right baseline.** The current working tree includes server/ROOM-SCANS.md, local scan services and routes, a studio page and new dependencies absent from the recorded HEAD. Their test results describe this working tree. Do not invent a shipped feature or Git commit for them.

## Write the next decision yourself

For a proposal such as moving reminders into a queue, record: current failure evidence, alternatives, invariant, measured baseline, owning process, rollout test with disposable data, rollback and operational cost. Explicitly mark a proposal as proposed until a reviewed change and acceptance evidence exist.
