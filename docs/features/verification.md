# Lister identity and authority

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · YouVerify NIN/selfie branch mocked, private documents, in-person pilot and admin decision. Tests 358-403 and 570-585. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Check lister identity and authority before publishing real inventory.

## 1. Architecture and rationale

**In plain English:** Verify mailbox and consent. Perform automated check or request manual pilot. Store pending application. Admin reviews evidence and changes status.

**Engineering lens:** multifactor evidence, atomic document replacement, finite states.

**Inferred rationale:** Separating private evidence from a public verification flag narrows normal listing reads.

```mermaid
flowchart LR
  A["Lister and staff"] --> B["Verification handlers"]
  B --- D["YouVerify, User and private files"]
  B --- C0["verification.routes · multipart and role checks"]
  B --- C1["verifications page · review queue"]
  B --- C2["admin.controller · updateVerification applies decisions"]
  B --- C3["verificationLevels · public summaries"]
```

## 2. Files and dependencies

- [src/app/(main)/dashboard/verify/page.tsx](../../src/app/%28main%29/dashboard/verify/page.tsx) : Related client surface (StatusBadge, SelfieCapture, VerifyContent).
- [server/src/controllers/verification.controller.ts](../../server/src/controllers/verification.controller.ts#L96) : `submitVerification`; validates automated identity evidence and records a pending submission.
- [server/src/routes/verification.routes.ts](../../server/src/routes/verification.routes.ts) : multipart and role checks.
- [src/app/(admin)/admin/verifications/page.tsx](../../src/app/%28admin%29/admin/verifications/page.tsx) : review queue.
- [server/src/controllers/admin.controller.ts](../../server/src/controllers/admin.controller.ts) : updateVerification applies decisions.
- [server/src/utils/verificationLevels.ts](../../server/src/utils/verificationLevels.ts) : public summaries.

**Git evidence.** c3ee9ed Complete pilot agent verification, one-time listing waiver and lead flow; selected changed files: `server/src/controllers/admin.controller.ts`, `server/src/controllers/verification.controller.ts`, `server/src/routes/verification.routes.ts`, `server/src/utils/verificationLevels.ts`. Inspect with `git show --stat c3ee9ed`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Lister and staff
  participant B as Verification handlers
  participant C as YouVerify, User and private files
  A->>B: Verify mailbox and consent
  B->>B: Perform automated check or request manual pilot
  B->>C: Store pending application
  C-->>B: Result or failure
  B-->>A: Admin reviews evidence and changes status
```

**Read lines 96-105 in [server/src/controllers/verification.controller.ts](../../server/src/controllers/verification.controller.ts#L96):**

```ts
    const saved = await mongoose.connection.transaction(async session => {
      const docs = files.map(file => new VerificationFile({
        applicant: req.user!.id, mime: documentType(file.buffer), bytes: file.buffer,
      }))
      const user = await User.findOneAndUpdate(eligible, {
        verification_method: 'automated', verification_id_checked: false, verification_authority_checked: false,
        nin: '*******' + nin.slice(-4), cac_number,
        verification_docs: docs.map(doc => doc.id), verification_status: 'pending',
        verification_consent_at: new Date(),
      }, { session })
```

Documents and a pending identity decision share a session. The NIN value kept on the account is masked.

## 4. Persistence and queries

Automated path validates NIN and selfie with YouVerify; transaction replaces VerificationFile bytes and stores masked NIN on User. In-person agent path checks PilotWaiver and consent; manual approval requires both checks and submitted timestamp. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/verification.controller.ts](../../server/src/controllers/verification.controller.ts#L96) and the dependencies above). Controller lines 96-108 replace prior evidence but do not specify a final retention deadline. Define access auditing, purge dates and appeal rules to reduce exposure and support disputes.

## 6. Permissions and privacy

Applicant or admin only for document reads. Up to three JPEG/PNG documents. Do not use real IDs in tests. Identity matching is not proof of property authority.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Stub face success and mismatch, test non-owner document denial and replay a stale in-person approval after resubmission. Inspect consent timestamp and pending state, never image bytes. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** An external evidence vault reduces database sensitivity but adds vendor dependency and a separate permission and deletion lifecycle.

## Check your understanding

1. Why must the agent's authorization still be checked after a good face match?
2. What is sent to the identity provider versus saved in MongoDB?
3. What prevents another applicant from fetching an uploaded document?
4. How does the manual review timestamp protect against stale decisions?
5. What should survive a rejection and what should be destroyed?
