# Email verification and password recovery

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · Link verification, resend, forgot/reset, welcome and email status. Mocked delivery and token tests 34-67, 157-200, 375-383. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Let students recover access and listers verify a mailbox even if initial delivery fails.

## 1. Architecture and rationale

**In plain English:** Request account mail. Issue expiring link. Consume matching User token. Update verification or revoke old sessions.

**Engineering lens:** one-time capabilities, atomic predicates, enumeration resistance.

**Inferred rationale:** An expiry predicate and token removal in one write avoid a separate check-then-change race.

```mermaid
flowchart LR
  A["Account holder"] --> B["Account recovery handlers"]
  B --- D["User and email adapter"]
  B --- C0["forgot-password page · requests a reset"]
  B --- C1["verify-email page · consumes verification links"]
  B --- C2["email.service · templates and delivery"]
  B --- C3["check-email page · resend and delivery state"]
```

## 2. Files and dependencies

- [src/app/(auth)/reset-password/page.tsx](../../src/app/%28auth%29/reset-password/page.tsx) : Related client surface (ResetPasswordForm, ResetPasswordPage).
- [server/src/controllers/auth.controller.ts](../../server/src/controllers/auth.controller.ts#L172) : `resetPassword`; atomically replaces a password, clears the reset capability and advances the account version.
- [src/app/(auth)/forgot-password/page.tsx](../../src/app/%28auth%29/forgot-password/page.tsx) : requests a reset.
- [src/app/verify-email/page.tsx](../../src/app/verify-email/page.tsx) : consumes verification links.
- [server/src/services/email.service.ts](../../server/src/services/email.service.ts) : templates and delivery.
- [src/app/(auth)/check-email/page.tsx](../../src/app/%28auth%29/check-email/page.tsx) : resend and delivery state.

**Git evidence.** 6ffe6fd Recover from unconfirmed signup emails and validate sender configuration; selected changed files: `server/src/controllers/auth.controller.ts`, `server/src/services/email.service.ts`, `src/app/(auth)/check-email/page.tsx`. Inspect with `git show --stat 6ffe6fd`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Account holder
  participant B as Account recovery handlers
  participant C as User and email adapter
  A->>B: Request recovery by email
  B->>C: Store expiry and send link if eligible
  B-->>A: Generic response
  A->>B: Submit token and new password
  B->>C: Consume valid capability and increment version
  C-->>B: Matched user or no match
  B-->>A: Success or expired link
```

**Read lines 172-179 in [server/src/controllers/auth.controller.ts](../../server/src/controllers/auth.controller.ts#L172):**

```ts
    const user = await User.findOneAndUpdate({
      password_reset_token: token,
      password_reset_expires: { $gt: new Date() },
    }, {
      $set: { password: await bcrypt.hash(password, 12) },
      $unset: { password_reset_token: 1, password_reset_expires: 1 },
      $inc: { session_version: 1 },
    })
```

The write predicate contains both token and expiration. The same operation removes the capability and changes the session generation.

## 4. Persistence and queries

User stores separate expiring verification and reset fields. Verification consumes a link and can trigger welcome mail. Reset replaces the hash and increments session_version. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/auth.controller.ts](../../server/src/controllers/auth.controller.ts#L172) and the dependencies above). A database leak could expose still-usable reset links. Store only a token digest and redact link parameters; design resend separately because verification currently reuses a valid link.

## 6. Permissions and privacy

Forgot-password aims for a generic response. Raw tokens in database fields and links are sensitive. Never paste them into logs, screenshots or issue trackers.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Stub delivery and control time. Compare missing, expired, valid and concurrently consumed tokens. Check modified count, not raw token content, and verify the second call fails. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** Short one-time codes improve device switching but reduce entropy and require attempts limits and replay protection.

## Check your understanding

1. What stops two requests from successfully consuming the same reset link?
2. Which predicate protects against consuming a link after expiry?
3. Why does resetting a password invalidate previous JWTs but local logout does not?
4. How would you test the legacy verification expiry fallback with a fake clock?
5. Why might digest-only verification tokens complicate resend?
