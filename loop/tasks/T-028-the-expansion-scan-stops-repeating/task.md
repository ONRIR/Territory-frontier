# T-028 - The expansion scan stops repeating itself

**Requester:** the owner, at 03:03 EET on 2026-12-09, through Main, after the cost was measured.
**Depends on:** T-020c (one settlement per decision) - the profile that found this is T-020c's. Does not depend on T-021.

## Why this task exists

The AI's `decide()` spends **66.2% of its time in the expansion candidate scan** at every size measured, and the
functions that carry it are `ownedTiles()` (30.1% self time at 4,096 cells), `parseKey` (18.3%) and `expansionCost`
(4.5%), with GC at 6.9% and rising to 12.8% at 16,000 cells because `ownedTiles()` allocates a fresh array every call.
At 4,000 cells a decision is 3.794 s (`3ec714b`), so this is most of the time the player waits.

The shape of the cost is visible in `src/core/ai.mjs`:

- the expand rung is a `for (;;)` that **rescans every tile of the map on every pass** (`tilesInOrder(scratch.map)`),
  and there is one pass per accepted expand, so the scan is passes x cells;
- inside that scan `scratch.ownership.ownerOf(tile)` parses a string key per tile per pass, and `neighbors()` plus
  `ownerOf` per candidate;
- `ownedTiles()` walks and allocates the whole tile list and is called at four more places in the same call.

## Scope

- The scan pays once, not once per candidate: an owned-tile index and an unclaimed-frontier index built once per
  decision and updated as orders are accepted, or an equivalent the plan names and measures.
- Tile identity stops being a parsed string on the scan's hot path, if the plan can show the change stays inside the
  engine's own key handling and does not fork a second key format.
- **The expansion rules and the AI's behaviour do not change.** Same candidate filter, same score (`cost * 4 +
  gapTo(tile, enemies)`), same tie-break and seeded generator, same budget, same order of rungs, same orders issued.
- A decision-identity golden: on fixed fixtures at three sizes, several seeds and both nations, the order list is
  identical before and after, and the run that proves it is recorded.
- A measured before/after by the ten-rep method on the same box, both figures reported with the box named.

## Not in scope

Anything that changes what the AI decides; the settlement (2.7% and falling); the clock, the share, the economy, the
drawing (T-021's arc and T-017's); the worker that takes `decide()` off the page thread (T-021's cost report prices it,
and it removes the freeze, not the wait); anything under `docs/`, `README.md`, `loop/state/`, `tests/adversarial/`.
