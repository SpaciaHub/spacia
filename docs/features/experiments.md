# Design gallery and demo tours

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**M** · Six landing variants, mock rooms, standalone panorama samples, local furnished studio and licensed splat comparison. Not capture output.

**Purpose.** Compare creative directions and interaction quality before paying to process a room.

## 1. Architecture and rationale

**In plain English:** Open demonstration. Select variant or studio. Load sample assets. Inspect camera interaction.

**Engineering lens:** route isolation, GPU resource lifetime, camera transforms.

**Inferred rationale:** Separate pages let experiments share components without replacing the selected homepage.

```mermaid
flowchart LR
  A["Reviewer"] --> B["Next demo routes"]
  B --- D["Static sample assets"]
  B --- C0["test-tour page · standalone panorama demo"]
  B --- C1["ScanTour · sample splat renderer"]
  B --- C2["Tour · studio scene"]
```

## 2. Files and dependencies

- [src/app/studio-tour/page.tsx](../../src/app/studio-tour/page.tsx) : Standalone demo (separate from the index) (StudioTour).
- [src/app/designs/page.tsx](../../src/app/designs/page.tsx#L12) : `DesignsIndex`; renders links to the six comparison directions, not the production route selector.
- [src/app/test-tour/page.tsx](../../src/app/test-tour/page.tsx) : standalone panorama demo.
- [src/app/studio-tour/ScanTour.tsx](../../src/app/studio-tour/ScanTour.tsx) : sample splat renderer.
- [src/app/studio-tour/Tour.tsx](../../src/app/studio-tour/Tour.tsx) : studio scene.

**Git evidence.** 59fc57c Add landing design variants and sub-final; selected changed files: `src/app/designs/page.tsx`. Inspect with `git show --stat 59fc57c`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Reviewer
  participant B as Next demo routes
  participant C as Static sample assets
  A->>B: Open demonstration
  B->>B: Select variant or studio
  B->>C: Load sample assets
  C-->>B: Result or failure
  B-->>A: Inspect camera interaction
```

**Read lines 12-15 in [src/app/designs/page.tsx](../../src/app/designs/page.tsx#L12):**

```tsx
// Index of landing page directions to compare. Not linked from the site.
export default function DesignsIndex() {
  return (
    <main className="min-h-screen bg-[#f4f2ec] px-6 py-16 text-[#141412]">
```

The comment distinguishes discoverability from access control. The route still exports a page.

## 4. Persistence and queries

No authoritative listing or scan write. The gallery is a constant list of six routes. A bundled or remote sample does not establish that RoomScan publishing works. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [src/app/designs/page.tsx](../../src/app/designs/page.tsx#L12) and the dependencies above). A crisp sample can be mistaken for a successful phone reconstruction. Mark provenance and measure frame time and resource cleanup on repeated visits.

## 6. Permissions and privacy

Unlinked routes are reachable. Never place private captures in public assets. Check attribution and block external asset calls in local tests.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Stub texture and model requests with local fixtures. Compare unsupported WebGL and working renderer branches, verify route changes free resources and inspect the source of each asset. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. Do not infer end-to-end coverage from related backend tests.

## 8. Alternative design

**Proposal, not current behavior.** A separate preview build avoids shipping demo routes but can drift from production styling.

## Check your understanding

1. What proves that a displayed splat came from the reconstruction pipeline?
2. Which component would you inspect to tell the studio from a saved listing tour?
3. How could you compare frame time on a cold load and a second visit?
4. What happens to the demo if remote assets are unavailable?
5. How would you detect GPU resources retained after leaving a demo?
