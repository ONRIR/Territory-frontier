# O-1 - The integer counter cannot hold the larger tick's increment

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: D-001 and the plan fix the pool as an integer of tile-seconds and forbid flooring it per tick. The growth is
`ownedTiles * secondsPerTick()` a tick, and at the tick size A1 is about - the dials' 0.1 s tick - a nation with fewer
than ten tiles grows by a fraction of a tile-second a tick. An integer counter cannot hold that: it either floors to zero,
and a one-tile nation never raises a man at all, or it stores a float, which is the alternative D-001 rejected by name. It
works today only because `secondsPerTick()` is 30, so every increment is a multiple of 30.

Evidence:

- `plan.md:25-31`: "`state.muster[playerId]` counts **tile-seconds**, an integer. Each tick it grows by `ownedTiles *
  secondsPerTick()`", and "Nothing is floored per tick".
- `decisions/D-001-the-tick-carries-its-own-game-seconds.md`: "The counter is an integer of tile-seconds and the man is
  taken at `TILE_SECONDS_PER_MAN`, so the remainder below a man is kept by construction rather than by a float that could
  lose it", with "(b) a float accumulator of men - rejected".
- The arithmetic, from the tree: `src/core/dials.mjs` has `TICKS_PER_SECOND = 10`, `TICKS_PER_STEP = 300`,
  `TILE_SECONDS_PER_MAN = 300`; `src/core/clock.mjs` has `STEP_SECONDS = 30` and `TICK_SECONDS = 0.1`. At the dials' tick,
  one owned tile adds 0.1 tile-seconds a tick, so 1 to 9 owned tiles add a fraction, and at the start of a match a nation
  owns one or two tiles - the case that matters most.
- The acceptance criterion this breaks: A1's "the fraction below a man is carried rather than floored away" and "A test
  fails if the pool is floored each tick". With a fractional increment the plan can satisfy one of those and not the other.

Proposed fix: keep the counter integral by counting in a unit small enough that every increment is a whole number - units
of `1 / TICKS_PER_SECOND` tile-seconds (tile-tenths):

- threshold `TILE_SECONDS_PER_MAN * TICKS_PER_SECOND` = 3000 units for one man;
- growth `ownedTiles * TICKS_PER_SECOND * secondsPerTick()` units a tick, which is `300 * ownedTiles` today and
  `ownedTiles` at the dials' tick - an integer at both sizes, and a step still adds `ownedTiles * 300` units, which is
  `ownedTiles * STEP_SECONDS` tile-seconds;
- and one line in `muster-rate.test.mjs` that fails if the per-tick increment is not an integer at either size.

That keeps D-001's decision (integer counter, no float) and makes it hold at the size the decision exists for.
