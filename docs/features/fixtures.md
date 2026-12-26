# Seed data and maintenance tooling

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**M** · Demo listings, pilot fixtures, admin bootstrap, credential rotation and settlement audit utilities. Not executed; scripts can write real records.

**Purpose.** Provide demonstration supply and operational tooling without confusing test records with available homes.

## 1. Architecture and rationale

**In plain English:** Choose maintenance entry point. Resolve target and operation. Match or create fixture records. Review demo visibility and side effects.

**Engineering lens:** deterministic fixtures, upserts, environment isolation.

**Inferred rationale:** Reusable seed helpers avoid manual data entry but are powerful writes.

```mermaid
flowchart LR
  A["Operator"] --> B["Admin seed endpoint"]
  B --- D["Fixture helper and MongoDB"]
  B --- C0["pilotSeed · upserts demonstration data"]
  B --- C1["create-admin · admin provisioning"]
  B --- C2["rotate-account.cjs · credential maintenance"]
  B --- C3["audit-settlements.cjs · historical finance inspection"]
```

## 2. Files and dependencies

- [server/scripts/seed-pilot-listings.js](../../server/scripts/seed-pilot-listings.js) : Maintenance script (separate from the HTTP handler).
- [server/src/controllers/admin.controller.ts](../../server/src/controllers/admin.controller.ts#L32) : `seedPilotData`; calls the shared pilot seed helper from a privileged endpoint.
- [server/src/utils/pilotSeed.ts](../../server/src/utils/pilotSeed.ts) : upserts demonstration data.
- [server/scripts/create-admin.ts](../../server/scripts/create-admin.ts) : admin provisioning.
- [server/scripts/rotate-account.cjs](../../server/scripts/rotate-account.cjs) : credential maintenance.
- [server/scripts/audit-settlements.cjs](../../server/scripts/audit-settlements.cjs) : historical finance inspection.

**Git evidence.** 3c9fc22 Add pilot listing seeding; selected changed files: `server/scripts/seed-pilot-listings.js`, `server/src/controllers/admin.controller.ts`, `server/src/utils/pilotSeed.ts`. Inspect with `git show --stat 3c9fc22`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Operator
  participant B as Admin seed endpoint
  participant C as Fixture helper and MongoDB
  A->>B: Authorized maintenance request
  B->>C: Match demonstration listers
  B->>C: Upsert demonstration rooms
  C-->>B: Counts or failure
  B-->>A: Operation result
```

**Read lines 32-38 in [server/src/controllers/admin.controller.ts](../../server/src/controllers/admin.controller.ts#L32):**

```ts
export async function seedPilotData(req: Request, res: Response) {
  try {
    const result = await seedPilotListings()
    res.json({ message: 'Pilot listings seeded', ...result })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
```

The HTTP handler delegates to the same kind of write-capable helper as a maintenance script. A harmless-looking response is not a dry run.

## 4. Persistence and queries

pilotSeed.ts uses User lookup around line 76 and Listing.updateOne at 115 with demo marking near 163. Scripts use their own connection setup. The settlement audit is distinct from the seed path. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [server/src/controllers/admin.controller.ts](../../server/src/controllers/admin.controller.ts#L32) and the dependencies above). An existing account can be matched and updated by fixture identity. This risks altering real data. Require an explicit disposable environment, separate fixture namespace, dry-run diff and target confirmation.

## 6. Permissions and privacy

Admin seed endpoint and privileged scripts are not safe health checks. Never reuse real addresses, keys or identity evidence. Do not run an unreviewed script against any shared database.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Read the upsert selectors without executing scripts. Draw the result of an empty target, a repeated fixture and a colliding non-demo account. Write a proposed collision assertion using fabricated identifiers. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. Do not infer end-to-end coverage from related backend tests.

## 8. Alternative design

**Proposal, not current behavior.** Per-test factories against a disposable replica set prevent shared-state pollution but do not automatically supply a persistent sales demo.

## Check your understanding

1. What could a fixture upsert do if a matching real account existed?
2. How would a command-line script differ from the guarded HTTP route?
3. Why is a match on an existing email not proof of a fixture?
4. Which state changes should a proposed dry run report?
5. Why should real settlement records never be used as tutorial fixtures?
