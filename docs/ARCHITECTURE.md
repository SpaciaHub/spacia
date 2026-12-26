# System architecture

2026-12-26 | main | HEAD 8debfe023354b35e9018e1099bb0d88bdcf273c9 + local working tree (including uncommitted scan work)

Two independently built TypeScript applications in one repository share Mongo-backed product concepts. This is a modular Express application with in-process workers, not separate services for search, mail and settlement.

```mermaid
flowchart TB
  Visitor --> Next["Next App Router and React"]
  Next --> Browser["AuthContext, SWR, API wrapper"]
  Browser -->|JSON or multipart| Express["Express 5 middleware and routers"]
  Express --> Domain["Controllers, services and policy utilities"]
  Domain --> Data["Mongoose and MongoDB"]
  Data --- Grid["GridFS for local scan feature"]
  Workers["Timers in API process"] --> Domain
  Domain --> Media["Cloudinary, OpenAI, KIRI"]
  Domain --> External["YouVerify, Resend, Paystack"]
  External -->|Payment events only| Express
  Next --> Tiles["Map styles, images and panorama assets"]
```

## Trace from the component tree

- [Root layout](../src/app/layout.tsx) mounts ThemeProvider and AuthProvider. Next route groups organize layouts without adding URL segments. The home page selects SubFinalLanding; /designs preserves alternate compositions. The UI mixes Tailwind, scoped and route CSS, reusable app chrome, motion and per-page clients. Inspect imports before changing an older similarly named component.
- [Main layout](../src/app/%28main%29/layout.tsx) supplies app chrome, mobile tabs, transitions and TabDataProvider. [Admin layout](../src/app/%28admin%29/layout.tsx) has its own header. An admin layout is not an authorization boundary. [Session context](../src/context/AuthContext.tsx) restores a cached profile; [API wrapper](../src/lib/api.ts) sends bearer requests and handles parse/network failures. SWR is used for recurring tab reads, not every page.
- [Browser evidence helper](../src/lib/photoEvidence.ts) reexports a pure server utility. This is a real cross-build dependency; a Node-only import there could break the frontend. Older Supabase adapters have no identified live call path. No mounted Next backend routes or server actions found. Client requests reach Express directly.
- [API entry](../server/src/index.ts) handles origins, raw JSON, body sanitization, rate limits, route registration, health, errors and startup. Some routers delegate to named controllers, others implement operations inline. Services encapsulate providers and background work; utilities score and apply policy. See [88 route contracts](API_REFERENCE.md).
- [Database](DATABASE.md): models own field shape and indexes, controllers own many state transitions, and workers use the same collections as durable work markers. This avoids a separate broker but couples throughput and scheduling to the web process. Cloud assets, private verification bytes, and GridFS models have different access paths.
- [Rendering](features/media.md): photos and spherical images, iframe tours, a local furnished scene and rendered splat files are different paths. A map pin can be saved or estimated. A schematic line does not call a routing engine.

## Page registry

46 page files. Brackets are dynamic segments. Reachability does not imply public access, a visible menu link or provider configuration.

| URL pattern | Source |
|---|---|
| `/` | [src/app/page.tsx](../src/app/page.tsx) |
| `/admin` | [src/app/(admin)/admin/page.tsx](../src/app/%28admin%29/admin/page.tsx) |
| `/admin/launch` | [src/app/(admin)/admin/launch/page.tsx](../src/app/%28admin%29/admin/launch/page.tsx) |
| `/admin/listings` | [src/app/(admin)/admin/listings/page.tsx](../src/app/%28admin%29/admin/listings/page.tsx) |
| `/admin/login` | [src/app/(admin)/admin/login/page.tsx](../src/app/%28admin%29/admin/login/page.tsx) |
| `/admin/reports` | [src/app/(admin)/admin/reports/page.tsx](../src/app/%28admin%29/admin/reports/page.tsx) |
| `/admin/schools` | [src/app/(admin)/admin/schools/page.tsx](../src/app/%28admin%29/admin/schools/page.tsx) |
| `/admin/users` | [src/app/(admin)/admin/users/page.tsx](../src/app/%28admin%29/admin/users/page.tsx) |
| `/admin/verifications` | [src/app/(admin)/admin/verifications/page.tsx](../src/app/%28admin%29/admin/verifications/page.tsx) |
| `/check-email` | [src/app/(auth)/check-email/page.tsx](../src/app/%28auth%29/check-email/page.tsx) |
| `/copilot` | [src/app/(main)/copilot/page.tsx](../src/app/%28main%29/copilot/page.tsx) |
| `/dashboard` | [src/app/(main)/dashboard/page.tsx](../src/app/%28main%29/dashboard/page.tsx) |
| `/dashboard/alerts` | [src/app/(main)/dashboard/alerts/page.tsx](../src/app/%28main%29/dashboard/alerts/page.tsx) |
| `/dashboard/demand` | [src/app/(main)/dashboard/demand/page.tsx](../src/app/%28main%29/dashboard/demand/page.tsx) |
| `/dashboard/listings` | [src/app/(main)/dashboard/listings/page.tsx](../src/app/%28main%29/dashboard/listings/page.tsx) |
| `/dashboard/listings/[id]/edit` | [src/app/(main)/dashboard/listings/[id]/edit/page.tsx](../src/app/%28main%29/dashboard/listings/%5Bid%5D/edit/page.tsx) |
| `/dashboard/listings/[id]/scans` | [src/app/(main)/dashboard/listings/[id]/scans/page.tsx](../src/app/%28main%29/dashboard/listings/%5Bid%5D/scans/page.tsx) |
| `/dashboard/listings/new` | [src/app/(main)/dashboard/listings/new/page.tsx](../src/app/%28main%29/dashboard/listings/new/page.tsx) |
| `/dashboard/listings/payment-callback` | [src/app/(main)/dashboard/listings/payment-callback/page.tsx](../src/app/%28main%29/dashboard/listings/payment-callback/page.tsx) |
| `/dashboard/payout` | [src/app/(main)/dashboard/payout/page.tsx](../src/app/%28main%29/dashboard/payout/page.tsx) |
| `/dashboard/saved` | [src/app/(main)/dashboard/saved/page.tsx](../src/app/%28main%29/dashboard/saved/page.tsx) |
| `/dashboard/secured` | [src/app/(main)/dashboard/secured/page.tsx](../src/app/%28main%29/dashboard/secured/page.tsx) |
| `/dashboard/verify` | [src/app/(main)/dashboard/verify/page.tsx](../src/app/%28main%29/dashboard/verify/page.tsx) |
| `/dashboard/viewings` | [src/app/(main)/dashboard/viewings/page.tsx](../src/app/%28main%29/dashboard/viewings/page.tsx) |
| `/designs` | [src/app/designs/page.tsx](../src/app/designs/page.tsx) |
| `/designs/moment` | [src/app/designs/moment/page.tsx](../src/app/designs/moment/page.tsx) |
| `/designs/open-house` | [src/app/designs/open-house/page.tsx](../src/app/designs/open-house/page.tsx) |
| `/designs/original` | [src/app/designs/original/page.tsx](../src/app/designs/original/page.tsx) |
| `/designs/sub-final` | [src/app/designs/sub-final/page.tsx](../src/app/designs/sub-final/page.tsx) |
| `/designs/viewfinder` | [src/app/designs/viewfinder/page.tsx](../src/app/designs/viewfinder/page.tsx) |
| `/designs/wayfinder` | [src/app/designs/wayfinder/page.tsx](../src/app/designs/wayfinder/page.tsx) |
| `/forgot-password` | [src/app/(auth)/forgot-password/page.tsx](../src/app/%28auth%29/forgot-password/page.tsx) |
| `/listers/[id]` | [src/app/(main)/listers/[id]/page.tsx](../src/app/%28main%29/listers/%5Bid%5D/page.tsx) |
| `/listings` | [src/app/(main)/listings/page.tsx](../src/app/%28main%29/listings/page.tsx) |
| `/listings/[id]` | [src/app/(main)/listings/[id]/page.tsx](../src/app/%28main%29/listings/%5Bid%5D/page.tsx) |
| `/login` | [src/app/(auth)/login/page.tsx](../src/app/%28auth%29/login/page.tsx) |
| `/messages` | [src/app/(main)/messages/page.tsx](../src/app/%28main%29/messages/page.tsx) |
| `/privacy` | [src/app/privacy/page.tsx](../src/app/privacy/page.tsx) |
| `/reset-password` | [src/app/(auth)/reset-password/page.tsx](../src/app/%28auth%29/reset-password/page.tsx) |
| `/schools` | [src/app/(main)/schools/page.tsx](../src/app/%28main%29/schools/page.tsx) |
| `/schools/[slug]` | [src/app/(main)/schools/[slug]/page.tsx](../src/app/%28main%29/schools/%5Bslug%5D/page.tsx) |
| `/signup` | [src/app/(auth)/signup/page.tsx](../src/app/%28auth%29/signup/page.tsx) |
| `/studio-tour` | [src/app/studio-tour/page.tsx](../src/app/studio-tour/page.tsx) |
| `/test-tour` | [src/app/test-tour/page.tsx](../src/app/test-tour/page.tsx) |
| `/unsubscribe` | [src/app/(main)/unsubscribe/page.tsx](../src/app/%28main%29/unsubscribe/page.tsx) |
| `/verify-email` | [src/app/verify-email/page.tsx](../src/app/verify-email/page.tsx) |

## Change impact exercise

Suppose you add a bathroom category to proof requests. Trace the shared area keys, structured provider output, Conversation enum, chat composer, reply handler, listing evidence reindex, public score, legacy data and tests. A change in one React dropdown cannot update this whole contract. In contrast, replacing an editorial hero should not touch MongoDB.
