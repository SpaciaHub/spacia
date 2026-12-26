# Registration, sign-in and sessions

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · Role-specific signup, JWT login, profile, suspended accounts, local logout and cross-tab sync. Backend assertions 90-97, 157-204; browser unverified. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Let one account use the correct dashboards while keeping public signup out of administration.

## 1. Architecture and rationale

**In plain English:** Submit credentials. Normalize and verify. Read User and sign JWT. Restore session and authorize next request.

**Engineering lens:** password hashing, signed claims, version invalidation.

**Inferred rationale:** One database check per protected request exchanges some statelessness for immediate suspension enforcement.

```mermaid
flowchart LR
  A["Browser"] --> B["Auth controller and middleware"]
  B --- D["User collection"]
  B --- C0["auth.controller · signup and login issue signed sessions"]
  B --- C1["AuthContext · browser persistence and logout"]
  B --- C2["api · attaches credentials and checks failed token"]
  B --- C3["signup page · role-specific onboarding"]
```

## 2. Files and dependencies

- [src/app/(auth)/login/page.tsx](../../src/app/%28auth%29/login/page.tsx) : Related client surface (LoginPage).
- [server/src/middleware/auth.ts](../../server/src/middleware/auth.ts#L21) : `authenticate`; validates an existing token against the current account; login signs it in the controller.
- [server/src/controllers/auth.controller.ts](../../server/src/controllers/auth.controller.ts) : signup and login issue signed sessions.
- [src/context/AuthContext.tsx](../../src/context/AuthContext.tsx) : browser persistence and logout.
- [src/lib/api.ts](../../src/lib/api.ts) : attaches credentials and checks failed token.
- [src/app/(auth)/signup/page.tsx](../../src/app/%28auth%29/signup/page.tsx) : role-specific onboarding.

**Git evidence.** 94350ac Fix backend security holes, escrow races and startup hang; selected changed files: `server/src/controllers/auth.controller.ts`, `server/src/middleware/auth.ts`. Inspect with `git show --stat 94350ac`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Browser
  participant B as Auth controller and middleware
  participant C as User collection
  A->>B: Submit login
  B->>C: Find normalized email and check active account
  C-->>B: Account with password hash and version
  B->>B: Compare password then sign JWT
  B-->>A: Token and limited profile
  A->>B: Next protected request
  B->>C: Middleware reloads active state, version and role
  C-->>B: Current authorization state
  B-->>A: Protected result or denial
```

**Read lines 21-29 in [server/src/middleware/auth.ts](../../server/src/middleware/auth.ts#L21):**

```ts
    // Re-read the account so suspensions and role changes take effect immediately,
    // not only when the 7-day token expires.
    const user = await User.findById(decoded.id).select('role email is_active session_version')
    if (!user || (decoded.version ?? 0) !== user.session_version) {
      return res.status(401).json({ message: 'Please sign in again' })
    }
    if (!user.is_active) return res.status(403).json({ message: 'Account suspended' })
    req.user = { id: String(user._id), role: user.role, email: user.email }
    next()
```

An otherwise valid signature is insufficient: role and active status come from the current record and a version mismatch is rejected.

## 4. Persistence and queries

Unique User.email arbitrates signup races. Login compares bcrypt hashes. Middleware rereads role, active flag and version by decoded ID. No separate session collection. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/middleware/auth.ts](../../server/src/middleware/auth.ts#L21) and the dependencies above). Admin toggle at admin.controller.ts:468 changes only is_active. Re-enabling may revive an unexpired old session. Increment session_version on suspension and test restore policy.

## 6. Permissions and privacy

Do not infer role from a browser profile. Authenticated is different from verified. A browser script with access to local storage could read the bearer.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** In the disposable fixture sign in, suspend, resume, reset password and reuse the original session after each step. Check for 403 while suspended and 401 after reset. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** Opaque revocable sessions in HttpOnly cookies limit script access but require CSRF design and session storage.

## Check your understanding

1. Can a valid signed token still yield 403 rather than 401?
2. Why is it safe to use the decoded ID but not rely solely on the role claim?
3. Which operation changes session_version today?
4. How would you prove a late rejection cannot end a more recent login?
5. What would need to change for logout to revoke every browser?
