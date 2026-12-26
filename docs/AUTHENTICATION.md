# Identity, sessions and authorization

2026-12-26 | main | HEAD 8debfe023354b35e9018e1099bb0d88bdcf273c9 + local working tree (including uncommitted scan work)

| Principal | Allowed scope | Important exclusions |
|---|---|---|
| Visitor | Public discovery, guide, active lister profile, recommendations, read reviews, request missing school, public scan on visible listing | No private documents, inbox, listing management or staff access. Token links grant only a specific action. |
| Student | Own bookmarks, interests, alerts, inquiries, proof requests, viewing requests/cancellation, eligible review intent, own reservation history | Not listing creation, lister proof reply, admin or new deposits. |
| Landlord | Owned supply, identity submission, media, lister demand counts, participant chat, viewing decisions, payout destination | Cannot approve self, edit another owner or request agent pilot. |
| Agent | Lister permissions plus the constrained in-person route and pilot application | No automatic waiver; only one global winning listing. |
| Admin | Staff router, verification evidence, status and moderation actions, specified settlement interventions, media upload | No public admin signup and no blanket access to participant-only conversations. |
| Worker / provider | In-process workers operate on persisted predicates. Webhook uses signed raw bytes and provider-specific checks. | A redirect, browser role or event body alone does not establish payment. |

## What is verified?

1. [Signup](../server/src/controllers/auth.controller.ts#L36) normalizes email, validates the public role allowlist, phone, name, minimum six-character password and optional known campus. It hashes with bcrypt cost 12, allocates an ID and signs before persisting. A unique email index resolves races. Signup returns a session and mail status, not a verified identity.
2. [Login](../server/src/controllers/auth.controller.ts#L118) compares the password and checks is_active. Unverified users can log in. Admin sign-in calls the same endpoint, then checks the role. Tokens include ID, role, email and version with seven-day expiry; treat payloads as readable and bearer tokens as secrets.
3. [AuthProvider](../src/context/AuthContext.tsx#L37) restores user and token from local storage, handles storage events and clears local state on logout. It does not validate every restore through /me. [apiResponse](../src/lib/api.ts#L29) sends the token and expires only the matching current session on 401; 403 is not automatic logout. A malformed success body is surfaced as a read error. Local logout does not revoke other copies.
4. [authenticate](../server/src/middleware/auth.ts#L9) verifies the signature and reads User again. Missing, invalid, expired, nonexistent or version-mismatched accounts return 401. Inactive is 403. requireRole is a second gate. A route may also scope a query by owner, participant, state and time. A 404 can be deliberate non-disclosure.
5. [Verification and reset](../server/src/controllers/auth.controller.ts#L82) use separate random expiring links. Verification lasts 24 hours; resend reuses a sufficiently fresh link. Forgotten-password responses avoid confirming whether an account exists. Reset lasts one hour, consumes the token and increments session_version. This invalidates older signed tokens on their next protected request. Account suspension uses another flag.
6. [Lister identity](features/verification.md) is stricter than mailbox verification. The automated route receives consent, NIN, selfie and authority evidence. Successful face checks lead to pending, not verified. The in-person agent path is gated on pilot availability. [Staff decisions](../server/src/controllers/admin.controller.ts#L256) require pending and active status, the correct method, a verified mailbox for approval and evidence or the two manual acknowledgements. Verification suspension is not identical to disabling login.

## Trust boundaries to remember

| Operation | Where to look | Easy mistake |
|---|---|---|
| Edit room | listings.controller.ts:252,303 | Trusting the submitted owner or a stale form. |
| Read chat image | messages.controller.ts:188 and routes/messages.routes.ts | Authorizing by photo ID rather than thread participant. |
| Read authority document | verification.controller.ts:144 | Treating a document URL as a public asset. |
| Verify a payment | payments.controller.ts:127 and services/paystack.ts | Trusting a redirect or merely checking the event name. |
| Approve pilot | admin.controller.ts:364 | Assuming identity approval also grants a waiver. |
| Unsubscribe | routes/alerts.routes.ts:16 | Confusing possession of a scoped email capability with a full login. |

## Hardening proposals, not changes

Prefer explicit response allowlists, audit sensitive staff decisions, define revocation when re-enabling accounts and consider rotating sessions in HttpOnly cookies with CSRF defenses. Local storage, raw link fields and personal data in shared user records deserve a threat model. Origin checks and the JSON operator cleaner are not substitutes for per-field validation or resource ownership. Do not reuse a production session to test denials.

**Lab:** draw a 401/403/404/409 matrix for the same synthetic viewing as an anonymous caller, another student, the student, another agent and the owner. Vary current status separately. Check [viewings](features/viewings.md) against that prediction.
