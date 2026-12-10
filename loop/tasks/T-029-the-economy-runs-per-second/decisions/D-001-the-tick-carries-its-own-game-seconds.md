# D-001 - the tick carries its own game time, and the rate is measured in it

Status: PROPOSED
Decided by: architect

Reason: the owner's rule is a rate per second, and the engine's tick is not a second. Today one tick is one step, and a
step is 30 seconds of game time (`TICKS_PER_STEP / TICKS_PER_SECOND`); in stage 4 a tick becomes 0.1 s and a step stays
30 s. A rate written against the tick would therefore change meaning the day the tick changes size - 300 times too fast -
and nothing in the suite would notice, which is the same class of fault as the attrition that ran per tick instead of per
step (T-021's O-6).

So the clock owns the conversion: `secondsPerTick()` returns how much game time one tick is, 30 today and 0.1 when the
tick is the dials' tick, and the muster reads it. The counter is an integer of tile-seconds and the man is taken at
`TILE_SECONDS_PER_MAN`, so the remainder below a man is kept by construction rather than by a float that could lose it.

Alternatives considered: **(a) count tile-seconds per tick** - rejected, it is the O-6 fault with a different name;
**(b) a float accumulator of men** - rejected: a float remainder is a rounding question that has to be re-argued every
time a rate changes, and the arc plan's own figure (4.3% of the income lost to flooring) is the reason to keep the
counter integral; **(c) put the conversion in the economy module** - rejected: the economy would then know what a tick
is, and stage 4's split would have to find every place that assumed it.

Consequences: `src/core/clock.mjs` grows one function that every future per-second rate reads, and stage 4 changes that function
rather than the rates.
