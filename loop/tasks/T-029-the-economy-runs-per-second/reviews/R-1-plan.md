# Review R-1-plan - T-029-the-economy-runs-per-second, plan round 1

Verdict: REJECT

One objection, and it is one line of the plan: the assertion that carries A1's per-second claim is written as a float
equality that is false for a quarter of the tile counts it covers, including the plan's own seven-tile fixture.

O-1, O-2 and O-3 are closed in the plan text. The revision is a real one - the unit is now integral at both tick sizes, the
conversion is derived and reachable from a test at both sizes, and the boundary is arithmetic with its four assertions and
its mutation named. I checked the numbers rather than the prose.

The evidence behind each finding is a measurement I ran on this box at the candidate, not a reading of the plan's prose:
the invariant's values at both tick sizes and across 4000 tile counts, and the increment's integrality across the same
range. The commands are in the objection files.

Candidate: `969c3c7de8` (`origin/agent/architect`). Refs: `origin/main` `7dbc263800` (untouched), `origin/loop/main`
`3cd7da59f5`, `origin/agent/reviewer` `455c39f656`. Plan round: no gate, no box to tick, and the round's diff is three
files, all under this task.

## O-4 - the rate invariant is a float equality

`plan.md:56-57` prescribes `ownedTiles * secondsPerTick(t) * t === ownedTiles * STEP_SECONDS` at `t = 1` and
`t = TICKS_PER_STEP`. At the larger size `secondsPerTick` is 0.1, the nearest double to it, so the left side rounds.
Measured on this box with the plan's own definitions:

| tile count, `t = TICKS_PER_STEP` | left side | right side | equal |
| --- | --- | --- | --- |
| 7 (the plan's own fixture) | `210.00000000000003` | `210` | no |
| 150 (the plan's measured figure) | `4500` | `4500` | yes |

1101 of the first 4000 tile counts fail it (3, 6, 7, 12, 14, 17, 23, 24, 28, 29, 33, 34, ...). Written as specified the
test is red for the wrong reason on most fixtures and green on the one figure the plan measured, so the likely repairs are
a tile count chosen because it passes, or a tolerance where the plan says equality. Both leave A1 resting on an assertion
that has stopped saying what it says.

The same arithmetic in the counter's own units is exact: `unitsPerTick(7, 300)` is `7` and `7 * 300` is `2100`, which is
`7 * TICKS_PER_SECOND * STEP_SECONDS`. The per-tick increment is an integer for every owned count from 1 to 4000 at both
sizes, so the fix O-1 asked for holds; it is only the invariant's float form that does not.

The fix is in the objection: assert in units, where both sides are integers, and say in the plan that the rate is compared
in units rather than seconds because a rate in seconds is a float and the counter exists so the comparison can be exact.

## What holds, checked

- **O-1's unit.** A tenth of a tile-second, `MUSTER_UNITS_PER_MAN = 3000`, growth `ownedTiles * TICKS_PER_SECOND *
  secondsPerTick()`: `300 * ownedTiles` today and `ownedTiles` at the dials' tick, integral for every owned count 1 to 4000
  at both sizes (measured, not read). A step still adds `ownedTiles * 300` units either way, which is `ownedTiles * 30`
  tile-seconds - 15 men a step and 0.5 a second at 150 tiles, the arc plan's figure.
- **The seven-tile fixture, by value.** 2100 units a tick: five ticks give three men and 1500 units left, ten ticks give
  seven men and none. A rate floored to whole men a tick gives none at either, so the fixture separates carried from
  floored, which is what A1 asks it to do.
- **O-2's conversion.** `STEP_TICKS_NOW` and `secondsPerTick(stepTicks)` derived from `STEP_SECONDS`, with `step()` passing
  the constant instead of its literal, so the fact that a step is one tick has one home and stage 4 changes a constant
  rather than a body. Both sizes are reachable from a test.
- **O-3's boundary.** The clamp as `Math.min(counter + increment, MUSTER_UNITS_PER_MAN)`, the four value assertions, and
  deleting the `Math.min` as the mutation that must turn them red. D-004 settles the reading the acceptance left open and
  rejects the freeze with a reason.
- **The state field's home.** `createState` returns the literal, so `muster` and `musterCentre` are named there with an
  entry per player; and the AI's probe path is `cloneState` in `src/core/ai.mjs:72`, which really is a field-by-field
  literal ending in `taxLevels` and `tick`, so both fields do have to be copied there. That is the one seam the last round
  named and this round closed, and it is correct.
- **The rest of the plan is unchanged and still holds**: D-002's spill order with its replay reason, the three-tile
  fixture that separates per-tile from area, D-003's muster command keeping the replay guarantee, and A7's confinement -
  the round's diff is `plan.md`, D-001 and D-004, nothing under `src/`, `tests/` or `demo/`.

## Two notes for the next round

- The answers to O-1 to O-3 are in the plan and in D-001 and D-004, not under `## Architect response` in the objection
  files. The substance is there and I closed them on it, but a reader of the register alone cannot find it. Answer under
  the heading as well next time; it costs a paragraph and the register is what the next round reads.
- The increment's integrality is a property of the formula, and the formula is the one thing stage 4 will change. O-4's
  fix makes that property assertable; assert it, rather than the seconds it stands for.

## The merge payload

`git diff --name-status origin/loop/main...origin/agent/architect`, 3 files: `plan.md`, `decisions/D-001` (revised) and
`decisions/D-004` (new). Nothing from T-022, T-023 or T-024, and nothing under `src/`, `tests/` or `demo/`.
