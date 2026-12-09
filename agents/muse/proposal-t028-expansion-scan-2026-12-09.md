# Draft registration for the expansion-scan task: T-028

**Status: DRAFT, not registered.** `loop/tasks/*/task.md` and `acceptance.md` are protected paths and Main asked for the
registration as a draft for his confirmation, not for a task run inside T-027. Nothing is added to `loop/state/board.json`
by this commit, so the picker cannot take it.

**The owner's words, 03:03 EET, through Main:** "Write the plan for the expansion-candidate scan once its cost is known,
without changing the expansion rules or the AI's behaviour."

**Why it is its own task.** The cost is now measured (`t020c-profile-where-the-time-goes.md`, `b0c920a`): **66.2% of a
`decide()` call is the expansion candidate scan, the same 66.2% at 4,096, 8,000 and 16,000 cells.** It is not T-021's
work, no stage of T-021's arc claims it, and it must not be done inside T-027 (whose scope is the income path). It is a
performance task with one hard constraint: the decisions must not change.

## Proposed `task.md`

```markdown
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
```

## Proposed `acceptance.md`

```markdown
# T-028 - Acceptance

**A1. Every decision is identical.** On fixed fixtures at 4,000, 8,000 and 16,000 cells, at least three seeds, both
nations, the orders `decide()` returns after the change equal the orders the pre-change build returned, element for
element, and the comparison is a test, not a reading.

**A2. The scan stops repeating.** The plan names the site and the change; `git grep` shows the expand rung no longer
rescans the whole map per accepted order, and the profile's self time for `ownedTiles` and `parseKey` in the scan
collapses (before/after profile figures, same script, same box).

**A3. The cost falls by a measured amount.** A ten-rep median for one decision at 4,000 and 8,000 cells, before and
after, on the same box, both figures in the record with the box and its speed relative to the 2026-12-07 box named. The
plan states its target and the floor below which the task has failed.

**A4. The rules are the same expressions.** The candidate filter, the score, the tie-break, the budget and the rung
order are unchanged; a fixture with deliberate ties pins the chosen tile, so a tie-break that silently changed order
turns the suite red.

**A5. A refused candidate still leaves the state byte-identical.** T-020c's A13 holds: the canonical state before and
after a refused candidate is the same bytes.

**A6. The change is confined.** No rate, no rule, no resource, no UI copy, no second key format; nothing under `docs/`,
`README.md`, `loop/state/`, `tests/adversarial/`; the gate is green on the same suite size plus the new tests.
```

## What Main is being asked

To confirm the id and the two texts, or to change them. If confirmed, registering it is one board commit (the shape
T-027 used, A-115) plus the two files. It is not started by registering it - the picker only takes it when the board is
idle and the owner's ordered list is done.

**One thing the owner should know before this is registered:** it is the work that makes the 3.8 s wait shorter. T-021's
worker (priced in `t021-ai-off-thread-cost-2026-12-09.md`) keeps the page drawing during the wait; this task is what
shortens the wait itself.
