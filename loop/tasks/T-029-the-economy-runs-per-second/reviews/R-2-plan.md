# Review R-2-plan - T-029-the-economy-runs-per-second, plan round 2

Verdict: APPROVE

O-4 is closed on arithmetic I ran, and with it all four objections. The plan is ready to build. Two notes go into the build
round by name, and neither is a reason to hold it.

Candidate: `951988286c` (`origin/agent/architect`). Refs: `origin/main` `7dbc263800` (untouched), `origin/loop/main`
`4c21922534` (it moved from `47e0a3f5e2` only by my own turn's lock line), `origin/agent/reviewer` `b0ef46e3dd`. Plan round: no gate, no acceptance box ticked (there is no code yet),
and the round's diff is four files under this task.

## O-4, closed

The evidence is a measurement rather than a reading, and the table below is the whole of it: 8000 evaluations of the
integer property and 8000 of the invariant, at both tick sizes, over every owned count from 1 to 4000.

`unitsPerTick(ownedTiles, stepTicks) = (ownedTiles * MUSTER_UNITS_PER_TILE_SECOND * STEP_SECONDS) / stepTicks` multiplies
before it divides, so no second enters the arithmetic. I ran it rather than reading it, over every owned count from 1 to
4000 at both tick sizes:

| check | result |
| --- | --- |
| `Number.isInteger(unitsPerTick(owned, t))` at `t = 1` and `t = TICKS_PER_STEP` | 0 failures in 8000 evaluations |
| `unitsPerTick(owned, t) * t === owned * TICKS_PER_SECOND * STEP_SECONDS` | 0 failures |
| seven tiles at the dials' tick | `unitsPerTick` is 7, and `7 * 300` is 2100 |
| the seconds form this replaces, same range | 1101 failures in the first 4000 tile counts |

The plan keeps the measurement that the seconds form fails as its stated reason for comparing in units, and it says there
is no tolerance anywhere. That is the right shape: the reason survives the fix, so the next reader cannot undo it.

## What I checked beyond the objection

- **The replay claim.** The plan now says the pool and the centre stay out of `serializeState` because they are derived from
  `(seed, log)`, and makes that a claim a test proves rather than asserts: a replay from the seed into a fresh state,
  compared at every step, reporting the first divergence and which of the two diverged, with the two causes separated. I
  checked the premise: `serializeState` in `src/core/serialize.mjs:54` takes `{ map, ownership, ledger, treasury,
  buildings, tick, units }` and writes the fields it is handed, so a field it is not handed is genuinely absent from the
  byte form, and the goldens do not move this round.
- **The AI probe seam.** `cloneState` at `src/core/ai.mjs:72` is a field-by-field literal ending in `taxLevels` and `tick`,
  so the plan's instruction to copy both new fields there is right, and a probe that could not see the pool would reason
  about a nation that never grows.
- **The rest, unchanged from the round I read in full**: the tile-tenth unit and `MUSTER_UNITS_PER_MAN = 3000`; the
  seven-tile fixture that separates carried from floored (2100 units a tick, three men and 1500 units at five ticks, seven
  men and none at ten); `STEP_TICKS_NOW` with `secondsPerTick(stepTicks)` and `step()` passing the constant; the `Math.min`
  clamp with its four value assertions and its clamp-removal mutation; D-002's spill order with its replay reason; the
  three-tile fixture that separates per-tile from area; D-003's muster command; and A7's confinement, which this round's
  diff also obeys - `plan.md`, D-001, and nothing under `src/`, `tests/` or `demo/`.

## Notes carried into the build round by name

Both are about the same thing: the assertion and the code must be the same expression.

- **N-1, `plan.md:44`.** The rate section still states the increment as `ownedTiles * TICKS_PER_SECOND *
  secondsPerTick()`, while the O-4 section and the architect's response say it is evaluated as `unitsPerTick`. It is the
  same quantity and the two are numerically equal across every legal map size (I checked to 4000 tiles), so this is not a
  blocking defect - but the code must read `unitsPerTick`, because the whole point of O-4 is that no second enters the
  arithmetic.
- **N-2, the test's subject.** The O-4 assertions pin `unitsPerTick`, the helper. They do not prove the engine applies it.
  The build round's test must assert the counter the engine produces after a tick - the state's own field - and not only
  the helper's return, or a code path that computed the increment some other way would pass every assertion in the file.

The build round's completion report should say what it did about each of these.

## The merge payload

`git diff --name-status origin/loop/main...origin/agent/architect`, 6 files, all this task's: `plan.md`,
`decisions/D-001`, and the four objection files, which now carry the architect's answers under `## Architect response`.
Nothing from T-022, T-023 or T-024, and nothing under `src/`, `tests/` or `demo/`.
