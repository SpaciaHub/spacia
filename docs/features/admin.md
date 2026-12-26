# Admin operations and launch readiness

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · Admin sign-in, stats, user toggles, queues, status/proof changes and launch checks. Selected API actions and readiness tested 390-403, 513, 860-end. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Give operators visibility into pilot readiness and controlled ways to intervene.

## 1. Architecture and rationale

**In plain English:** Sign in as staff. Check current role. Read queues and readiness. Apply targeted changes and refresh.

**Engineering lens:** role-based authorization, projections, health signals.

**Inferred rationale:** Aggregating configuration and inventory checks helps identify blockers beyond HTTP health.

```mermaid
flowchart LR
  A["Staff member"] --> B["Admin router and handlers"]
  B --- D["User and moderation collections"]
  B --- C0["admin.routes · admin-only guard"]
  B --- C1["login page · shared login with role gate"]
  B --- C2["users page · user operations"]
  B --- C3["listings page · listing decisions"]
  B --- C4["verifications page · verification queue"]
  B --- C5["reports page · case triage"]
```

## 2. Files and dependencies

- [src/app/(admin)/admin/launch/page.tsx](../../src/app/%28admin%29/admin/launch/page.tsx) : Related client surface (Fig, Target, LaunchContent).
- [server/src/controllers/admin.controller.ts](../../server/src/controllers/admin.controller.ts#L464) : `toggleUserStatus`; reads the target user and flips its active flag.
- [server/src/routes/admin.routes.ts](../../server/src/routes/admin.routes.ts) : admin-only guard.
- [src/app/(admin)/admin/login/page.tsx](../../src/app/%28admin%29/admin/login/page.tsx) : shared login with role gate.
- [src/app/(admin)/admin/users/page.tsx](../../src/app/%28admin%29/admin/users/page.tsx) : user operations.
- [src/app/(admin)/admin/listings/page.tsx](../../src/app/%28admin%29/admin/listings/page.tsx) : listing decisions.
- [src/app/(admin)/admin/verifications/page.tsx](../../src/app/%28admin%29/admin/verifications/page.tsx) : verification queue.
- [src/app/(admin)/admin/reports/page.tsx](../../src/app/%28admin%29/admin/reports/page.tsx) : case triage.

**Git evidence.** 7042a22 Add launch readiness command center; selected changed files: `server/src/controllers/admin.controller.ts`, `server/src/routes/admin.routes.ts`, `src/app/(admin)/admin/launch/page.tsx`. Inspect with `git show --stat 7042a22`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Staff member
  participant B as Admin router and handlers
  participant C as User and moderation collections
  A->>B: Sign in as staff
  B->>B: Check current role
  B->>C: Read queues and readiness
  C-->>B: Result or failure
  B-->>A: Apply targeted changes and refresh
```

**Read lines 464-470 in [server/src/controllers/admin.controller.ts](../../server/src/controllers/admin.controller.ts#L464):**

```ts
export async function toggleUserStatus(req: AuthRequest, res: Response) {
  try {
    const user = await User.findById(req.params.id)
    if (!user) return res.status(404).json({ message: 'User not found' })
    user.is_active = !user.is_active
    await user.save()
    res.json({ is_active: user.is_active })
```

The command reads and inverts instead of setting a requested state. Repeating it after an ambiguous failure has a different effect.

## 4. Persistence and queries

Admin is a User role. getLaunchReadiness combines database counts and configuration presence. Stats, filtered paginated users and listings, proof flags, verification, moderation and pilot decisions operate on the original collections. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/admin.controller.ts](../../server/src/controllers/admin.controller.ts#L464) and the dependencies above). toggleUserStatus flips a value rather than setting a desired state. Retrying a lost response may reverse a suspension; there is no self-target guard in this handler. Use an explicit audited state command and last-admin protection.

## 6. Permissions and privacy

The admin client cannot grant privileges. Every admin router operation uses authenticate and requireRole. Sensitive decisions need actor and timestamp, including controls without a separate history.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** With fake principals compare missing credentials, student and admin on a read-only queue. Model ambiguous double-submit of a suspension on paper. Compare readiness and health under missing provider configuration. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** Separate read-only operations and privileged review roles limit blast radius but add policy and staffing complexity.

## Check your understanding

1. What is the problem with retrying the same toggle after an ambiguous response?
2. Why is admin sign-in not the same as authorization on a staff route?
3. What does a green database health check leave untested?
4. How could you test replay without disabling a real administrator?
5. How would you protect the final active administrator?
