# D-001 - the tick carries its own game time, and the rate is measured in it

Status: PROPOSED
Decided by: architect
Revised in round 1 after O-1 and O-2, and again in round 2 after O-4. The decision is unchanged - the clock owns the
conversion and the counter is integral - and what the revisions make exact is how the conversion is derived, what unit the
counter counts in, and where the rate is compared: in the counter's units, never in seconds.

Reason: the owner's rule is a rate per second, and the engine's tick is not a second. Today one tick is one step, and a
step is 30 seconds of game time (`TICKS_PER_STEP / TICKS_PER_SECOND`); in stage 4 a tick becomes 0.1 s and a step stays
30 s. A rate written against the tick would therefore change meaning the day the tick changes size - 300 times too fast -
and nothing in the suite would notice, which is the same class of fault as the attrition that ran per tick instead of per
step (T-021's O-6).

So the clock owns the conversion, derived from what it already holds: `secondsPerTick(stepTicks = STEP_TICKS_NOW)` returns
`STEP_SECONDS / stepTicks`, with `STEP_TICKS_NOW = 1` the fact that a step is one tick today. `src/core/clock.mjs` already
exports `STEP_SECONDS`, `TICK_SECONDS`, `ticksFor` and `secondsFor` from the dials, so the new function is a derivation
beside them rather than a second home. Stage 4 changes the constant, not a function body and not a rate, and both sizes are
reachable from a test today: 30 at `stepTicks = 1`, 0.1 at `stepTicks = TICKS_PER_STEP`.

The counter's unit is a tenth of a tile-second (`MUSTER_UNITS_PER_TILE_SECOND = TICKS_PER_SECOND`, ten of them to the
tile-second), so a man is 3000 units and the growth each tick, `ownedTiles * TICKS_PER_SECOND * secondsPerTick()`, is a
whole number at both tick sizes. In whole tile-seconds it is not: at the dials' tick a nation owning one to nine tiles
adds a fraction a tick, and one or two tiles is how every match opens, so the pool would either floor to zero and never
raise a man or hold a float - which is the alternative rejected below by name. The remainder below a man is kept by
construction rather than by a float that could lose it, and the tile-tenth is what makes that true at both sizes instead
of only at today's.

One consequence of counting in units is that the comparison has to be made there too. `secondsPerTick` at the dials' tick
is the double nearest 0.1, so `ownedTiles * secondsPerTick(t) * t === ownedTiles * STEP_SECONDS` is false for 1101 of the
first 4000 tile counts - the seven-tile fixture among them, at 210.00000000000003 against 210 - and true at 150 only
because that count is one where the rounding lands (O-4). A tolerance would make the assertion stop meaning what it says,
and a tile count chosen because it passes would be a test of the fixture. So the increment is evaluated as
`(ownedTiles * MUSTER_UNITS_PER_TILE_SECOND * STEP_SECONDS) / stepTicks` - multiply before dividing, so no second enters
the arithmetic - and the invariant is asserted there: `unitsPerTick * t === ownedTiles * MUSTER_UNITS_PER_TILE_SECOND *
STEP_SECONDS`, with `Number.isInteger(unitsPerTick)` beside it. The counter exists so that this comparison can be exact; a
rate written in seconds cannot be.

Alternatives considered: **(a) count tile-seconds per tick** - rejected, it floors at the dials' tick, and the case it
floors on is the opening of every match (O-1); **(b) count men per tick** - rejected, it is the O-6 fault with a different
name: at seven tiles it would be 0.7 men a tick today and a three-hundredth of that at the dials' tick; **(c) a float accumulator of men** - rejected:
a float remainder is a rounding question that has to be re-argued every time a rate changes, and the arc plan's own figure
(4.3% of the income lost to flooring) is the reason to keep the counter integral; **(d) put the conversion in the economy
module** - rejected: the economy would then know what a tick is, and stage 4's split would have to find every place that
assumed it; **(e) a `secondsPerTick()` that returns 30** - rejected, it is a second home for a conversion the clock
derives, and no test could reach the size it exists for (O-2).

Consequences: `src/core/clock.mjs` grows one derived function and one constant that every future per-second rate reads, and
stage 4 changes that constant rather than the rates. Every rate is then written in the counter's unit, so a future rate
takes `MUSTER_UNITS_PER_TILE_SECOND` as its scale instead of choosing its own.
