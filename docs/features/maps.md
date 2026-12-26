# Location pinning and campus maps

[Inventory](../FEATURE_INVENTORY.md) · [Test isolation](../TESTING.md) · [Data dictionary](../DATABASE.md) · [API](../API_REFERENCE.md)

**T** · Pin validation and proof invalidation tested around 220-242. MapLibre rendering, approximate markers and schematic routes not browser-tested. Test numbers refer to lines in server/test/backend.test.cjs.

**Purpose.** Help a student judge proximity without confusing an estimated location with a verified pin.

## 1. Architecture and rationale

**In plain English:** Enter or omit pin. Validate optional coordinates. Use saved point or campus estimate. Draw marker or omit it.

**Engineering lens:** geographic offsets, deterministic hashing, bounded validation.

**Inferred rationale:** A predictable fallback keeps markers stable when a known campus has no listing pin.

```mermaid
flowchart LR
  A["Lister or student"] --> B["PinPicker and campus helpers"]
  B --- D["Listing location and campus data"]
  B --- C0["listings.controller · locationIssue checks coordinates"]
  B --- C1["MapRoom · map overview"]
  B --- C2["SfRoute · schematic campus route"]
```

## 2. Files and dependencies

- [src/components/listings/PinPicker.tsx](../../src/components/listings/PinPicker.tsx) : Related client surface (PinPicker).
- [src/lib/campus-geo.ts](../../src/lib/campus-geo.ts#L78) : `approxSpot`; estimates a point only for a recognized campus when a real pin is unavailable.
- [server/src/controllers/listings.controller.ts](../../server/src/controllers/listings.controller.ts) : locationIssue checks coordinates.
- [src/components/dashboard/map-room/MapRoom.tsx](../../src/components/dashboard/map-room/MapRoom.tsx) : map overview.
- [src/components/listings/sf/SfRoute.tsx](../../src/components/listings/sf/SfRoute.tsx) : schematic campus route.

**Git evidence.** 6009669 Dashboard: Map room with real listing pins; selected changed files: `server/src/controllers/listings.controller.ts`, `src/components/dashboard/map-room/MapRoom.tsx`, `src/components/listings/PinPicker.tsx`, `src/lib/campus-geo.ts`. Inspect with `git show --stat 6009669`. This is related history, not an assertion that every current behavior shipped then.

## 3. Trace the data

Logical sequence, not a packet trace. Roles can be functions in one process; read the review below for exceptions to the intended path.

```mermaid
sequenceDiagram
  participant A as Lister or student
  participant B as PinPicker and campus helpers
  participant C as Listing location and campus data
  A->>B: Enter or omit pin
  B->>B: Validate optional coordinates
  B->>C: Use saved point or campus estimate
  C-->>B: Result or failure
  B-->>A: Draw marker or omit it
```

**Read lines 78-85 in [src/lib/campus-geo.ts](../../src/lib/campus-geo.ts#L78):**

```ts
  const campus = campusFor(place.nearest_university)
  if (!campus) return null
  const [from, to] = campus.town
  const span = (to - from + 360) % 360 || 360
  const base = from + (hash(area.toLowerCase() || 'nearby') % Math.max(1, Math.round(span)))
  const spread = nth === 0 ? 0 : Math.ceil(nth / 2) * 9 * (nth % 2 ? 1 : -1)
  const km = campus.edgeKm + Math.min(place.distance_minutes ?? 10, 45) * KM_PER_MINUTE
  return offset(campus, km, (base + spread + 360) % 360)
```

The offset depends partly on a text hash, not a geocoder. No known campus means no estimate.

## 4. Persistence and queries

Listing.location holds lat and lng. The fallback uses a known campus, area, ordinal and walking minutes in memory. No geospatial route search or distance verification. No feature-specific versioned migration found. See the dictionary for declared indexes, not deployed guarantees.

## 5. Independent implementation review

**Static finding or risk** (trace from [src/lib/campus-geo.ts](../../src/lib/campus-geo.ts#L78) and the dependencies above). The rectangle in listings.controller.ts:60 is not a national boundary. A valid-looking but misleading pin may pass. Distinguish approximate data and add campus-distance review.

## 6. Permissions and privacy

Exact address and pins may identify an occupied home. Decide what precision to publish and what the tile provider can observe.

## 7. Test, debug and practise

**Proposed exercise, not an executed result.** Using local style fixtures compare a real pin, null, out-of-range point and an unknown campus. Calculate the expected offset twice and check the no-campus fallback. Record the first divergence from the expected sequence, with branch and status only. Use local doubles and disposable data. The passing slice above does not establish every edge case here.

## 8. Alternative design

**Proposal, not current behavior.** Geocoding and routing can replace estimates but add usage costs, vendor disclosure and incomplete-address errors.

## Check your understanding

1. Why does a stable dot not prove a room's actual location?
2. What happens if campusFor returns no result?
3. Why does the latitude and longitude check not prove the country?
4. What should happen to verification after moving a pin rather than adding the first one?
5. What information could a map disclose even without exposing an exact pin?
