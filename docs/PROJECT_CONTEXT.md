# Spacia: founder's field guide

2026-12-26 | main | HEAD 8debfe023354b35e9018e1099bb0d88bdcf273c9 + local working tree (including uncommitted scan work)

Spacia is a Nigerian student-housing marketplace. The promise is that a student can compare real rooms near campus from home, understand move-in costs, inspect evidence and arrange a viewing. A lister is either an agent or a landlord. Spacia also has a staff moderation surface. The working product is strongest in discovery and lister onboarding; do not market it as an always-on deposit service or a guarantee against fraud.

## How to use this repository as a course

Start with [feature inventory](FEATURE_INVENTORY.md) for status and evidence. Pick one chapter and predict its result before following the source links. Then compare the [journey](DATA_FLOWS.md), [endpoint](API_REFERENCE.md), [access rule](AUTHENTICATION.md) and [model](DATABASE.md). Use [testing](TESTING.md) to distinguish what ran from suggested exercises. The [roadmap](LEARNING_ROADMAP.md) builds from familiar React events to distributed failures.

For system design read [architecture](ARCHITECTURE.md), [infrastructure](INFRASTRUCTURE.md), [decision history](ENGINEERING_DECISIONS.md) and [review findings](TECHNICAL_DEBT.md). For a fresh AI conversation use the [standalone handoff](../SPACIA_CONTEXT.md).

## What the product does

1. **Visitor to student.** Search by school, gate, area and budget, or use rules-based Copilot. Open a room, compare total cost with annual rent, inspect images, tour and trust evidence. Sign up as a student to save, follow a school, inquire or request a viewing. Missing supply and a missing school are different problems.
2. **No supply.** An existing school can have zero rooms. Follow it; choose rent, type and optional email frequency. A new real publication can create an inbox item and an instant or weekly email. A missing institution needs a public request and admin approval instead. Listers see counts, not student contact lists.
3. **Student to lister.** A student can start a private conversation on a real public listing, request a specific proof photo and ask for an appointment. The lister can reply, confirm or decline. Change time by cancelling and rebooking. A confirmed past appointment is intended to unlock feedback; review creation has a route-parameter mismatch.
4. **Lister to published room.** Register as a landlord or agent, verify email, submit identity and property authority for review, then create a pending room with stock, rent, fees and at least five distinct photos. The single pilot agent path can use manual in-person checks and a separately approved global fee waiver. Otherwise listing checkout is NGN 10,000. Reconfirm availability and manage enquiries; payment success and public visibility are not equivalent.
5. **Staff.** Admin login uses normal credentials and a separate role check. Staff manage verification, school additions, reports, listing states, proof annotations, AI reanalysis, account access and readiness. The system does not grant arbitrary chat browsing to staff.
6. **Historical funds.** New student deposits return 403. Existing references may still be verified, refunded or released, with payout and refund reconciliation. No live financial readiness is asserted.

## Reading the evidence

- Scope: root Next application and assets, server source, tests, maintenance entry points, dependency manifests and lockfiles, repository configuration, existing handbooks and local Git history. Generated output and installed packages are not treated as authored features. No remote data, production traffic, paid scans, live messages, third-party transactions or deployments.
- Baseline: 125 reachable commits at inspection. The working tree already included modified manifests, listing pages, API client, privacy copy, server files and tests, a deleted custom Three type declaration and untracked studio, scan and asset work. Read local-only findings as a snapshot; a clean checkout of HEAD differs. The new documentation is not part of that hash.
- Evidence hierarchy: mounted code and conditional database queries first, actual local assertions next for exercised behavior, UI and historical notes for intent only. Git subjects establish changes, not motives or deployment. A static risk is not a report that it occurred in production.
- The older PRD is a direction, not the runtime contract. The code uses MongoDB, JWT and Express, not a Supabase backend. Do not infer SMS, subscriptions, payout readiness, successful email receipt or scan realism from a screen. Design notes in the root handbooks coexist with later active pages.
- Guardrails for future work: preserve the distinction between /listings (browse) and /listings/[id] (one room), do not assume the featured campuses are a whitelist, and keep public listing proof separate from private chat. Consult AGENTS.md before coding.

## A worked mental model

A listing with five photos is not necessarily public. Five paths satisfy one validation, not payment, ownership, stock, suspension, honesty or freshness. A paid listing can remain pending. A visible listing may not be eligible for an alert. An alert may have no email due date. Each sentence corresponds to a different predicate: follow [publication](features/availability.md), [checkout](features/fees.md) and [alerts](features/alerts.md) before diagnosing a missing room.
