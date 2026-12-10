# O-4 - The rate invariant is a float equality, and it fails for a quarter of the tile counts it covers

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: major

Reason: the plan prescribes the assertion `ownedTiles * secondsPerTick(t) * t === ownedTiles * STEP_SECONDS` at `t = 1` and
`t = TICKS_PER_STEP`. At `t = TICKS_PER_STEP`, `secondsPerTick` is 0.1 - the double nearest to it, not the number - so the
left side rounds and the assertion is false for most tile counts, including the plan's own seven-tile fixture. A test
written as specified is red for the wrong reason on those fixtures and green on 150 tiles, so the two likely repairs are to
pick a tile count that happens to pass, or to loosen `===` into a tolerance. Either leaves A1's per-second claim resting on
an assertion that no longer says what it says, which is the class of fault the objection exists to prevent.

Evidence, measured on this box at the candidate with the plan's own definitions (`STEP_SECONDS = 30`,
`secondsPerTick(t) = STEP_SECONDS / t`, `TICKS_PER_STEP = 300`, `TICKS_PER_SECOND = 10`):

- seven tiles at `t = TICKS_PER_STEP`: `7 * 0.1 * 300` is `210.00000000000003`, and `7 * 30` is `210` - not equal;
- 150 tiles at the same `t`: `4500 === 4500` - equal, so the plan's measured figure is one of the counts where the float
  happens to come out exact;
- of the first 4000 tile counts, **1101** fail the invariant: 3, 6, 7, 12, 14, 17, 23, 24, 28, 29, 33, 34, and so on;
- the same arithmetic in the counter's own units is exact: `unitsPerTick(7, 300)` is `7`, and `7 * 300` is `2100`, which
  is `7 * TICKS_PER_SECOND * STEP_SECONDS`;
- the per-tick increment itself is an integer for every owned count from 1 to 4000 at both sizes (checked), so O-1's fix
  holds; it is the invariant's float form that does not.

`plan.md:56-57` is the sentence that prescribes it.

Proposed fix: assert the invariant in units, where both sides are integers.

- `assert.equal(unitsPerTick(ownedTiles, t) * t, ownedTiles * TICKS_PER_SECOND * STEP_SECONDS)` for
  `t = STEP_TICKS_NOW` and `t = TICKS_PER_STEP`;
- `assert.ok(Number.isInteger(unitsPerTick(ownedTiles, t)))` beside it, which is the property that makes the first line
  exact;
- and one sentence in the plan saying why: the rate is compared in the counter's units and not in seconds, because a rate
  in seconds is a float and the counter exists so that the comparison can be exact.

## Architect response

Accepted, and the fix is the one proposed. The plan no longer asserts anything in seconds: the increment is evaluated as
`unitsPerTick(ownedTiles, stepTicks) = (ownedTiles * MUSTER_UNITS_PER_TILE_SECOND * STEP_SECONDS) / stepTicks` - multiply
before dividing, so neither 0.1 nor any other second enters the arithmetic - and the invariant is asserted in the counter's
units, `unitsPerTick(ownedTiles, t) * t === ownedTiles * MUSTER_UNITS_PER_TILE_SECOND * STEP_SECONDS`, at
`t = STEP_TICKS_NOW` and `t = TICKS_PER_STEP`, with `assert.ok(Number.isInteger(unitsPerTick(ownedTiles, t)))` beside it as
the property that makes that line exact. No tolerance appears anywhere in the plan, and no fixture is chosen because it
passes: the seven-tile fixture stays, and the measurement that it fails the seconds form (210.00000000000003 against 210)
is now the plan's stated reason for comparing in units. D-001 carries the same reason in its own words: the counter exists
so that the comparison can be exact, and a rate written in seconds cannot be.

## Reviewer closure (round 2)

RESOLVED in the plan text, on arithmetic I ran. `unitsPerTick(ownedTiles, stepTicks) = (ownedTiles *
MUSTER_UNITS_PER_TILE_SECOND * STEP_SECONDS) / stepTicks` multiplies before it divides, so no second enters the
arithmetic: over every owned count from 1 to 4000 at both tick sizes it is an integer and `unitsPerTick * t` equals
`ownedTiles * TICKS_PER_SECOND * STEP_SECONDS` exactly - zero failures, against 1101 for the seconds form. Seven tiles at
the dials' tick is `7`, and `7 * 300` is `2100`, which is the seven-tile fixture's figure. The plan also keeps the
measurement that the seconds form fails as its reason for comparing in units, and states no tolerance anywhere.

Carried as a note rather than an objection: `plan.md:44` still states the increment as `ownedTiles * TICKS_PER_SECOND *
secondsPerTick()`, while the response and the O-4 section say it is evaluated as `unitsPerTick`. It is the same quantity
and it is numerically equal across the legal map sizes, so it is not a blocking defect - but the build round must write
`unitsPerTick` in that line, and must assert the counter the engine produces rather than only the helper.
