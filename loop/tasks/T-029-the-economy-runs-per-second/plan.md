# T-029 - the economy runs per second, and the army musters

**Round 1.** The design is the arc plan's (`loop/tasks/T-021-the-feel-of-the-two-games/plan.md`, 2.3 and 7); this
document places it in this task and does not reopen it. Round 0 was rejected on three points, all in how the rate is
counted rather than in what it does, and this round answers them: the counter's unit is small enough to be integral at
both tick sizes (O-1), the conversion is derived from the clock and reachable at the dials' tick (O-2), and the pool's
ceiling is arithmetic a test can assert by value (O-3). Stage 1 landed the clock and the dials at `829ddac`; a step is
one tick today and `step()` is `advance` over one tick.

## Understanding

Three things are missing and they are one mechanism. A nation has no way to say where its army grows; nothing grows it
over time; and there is no ceiling on how much one tile may hold. The owner's rule is that forces grow with territory and
resources over time, his cap is one raised man a tile, and he asked to compare that with an area ceiling he can play
against it. All three dials already exist in `src/core/dials.mjs` and are held by a guard test; this task is the first that
reads them.

## The clock's game time, stated once

A tick is a step today, and a step is 30 seconds of game time: `TICKS_PER_STEP / TICKS_PER_SECOND = 300 / 10`. When the
tick becomes the 100 ms tick (stage 4) a tick is 0.1 s and a step is still 30 s. The conversion already has a home:
`src/core/clock.mjs` holds `TICK_SECONDS` (`1 / TICKS_PER_SECOND`), `STEP_SECONDS` (`TICKS_PER_STEP / TICKS_PER_SECOND`),
`ticksFor`, `secondsFor`, `isStepBoundary` and `stepOf`, all derived from the dials. This task adds nothing beside them
that is not derived from them:

```js
export const STEP_TICKS_NOW = 1;                                   // a step is one tick today (T-011 A1)
export function secondsPerTick(stepTicks = STEP_TICKS_NOW) { return STEP_SECONDS / stepTicks; }
```

and `step()` in `src/core/simulation.mjs` passes `STEP_TICKS_NOW` instead of its literal `1`, so the one fact that a step
is one tick has one home. Stage 4 changes that constant and the rates follow; it does not edit a function body or a rate.

`secondsPerTick(1)` is 30 and `secondsPerTick(TICKS_PER_STEP)` is 0.1, and both are reachable from a test - which is
O-2's point: the number every per-second rate reads must be exercised at the size it exists for. The mutation that must
turn the test red is returning `1 / TICKS_PER_SECOND` at `stepTicks = 1`, or `STEP_SECONDS` at `stepTicks = TICKS_PER_STEP`.

## The rate, in a unit that is integral at both sizes

The counter's unit is a tenth of a tile-second, so every increment is a whole number at both tick sizes:

- `MUSTER_UNITS_PER_TILE_SECOND = TICKS_PER_SECOND` (10 units per tile-second);
- `MUSTER_UNITS_PER_MAN = TILE_SECONDS_PER_MAN * MUSTER_UNITS_PER_TILE_SECOND` (3000 units for one man);
- growth each tick: `ownedTiles * TICKS_PER_SECOND * secondsPerTick()`, which is `300 * ownedTiles` today and
  `ownedTiles` at the dials' tick. Integral at both, and a step still adds `ownedTiles * STEP_SECONDS` tile-seconds,
  which is `ownedTiles * 300` units either way - a step is 30 s whatever size its ticks are.

That is O-1's fix. At the dials' tick a nation owning one to nine tiles adds a fraction of a tile-second a tick, and one
or two tiles is the opening of every match, so the pool would either floor to zero and never raise a man or hold a float,
which D-001 rejects. In tile-tenths it holds a whole number in both worlds and D-001's decision stands as written.

At the measured 150 tiles that is 45000 units a step: 15 men a step, 0.5 a second, the arc plan's own figure, and the
arithmetic the dials guard already asserts (`150 / TILE_SECONDS_PER_MAN === 0.5`).

The remainder is kept **by construction**: the counter is integral at both sizes, the man is taken at
`MUSTER_UNITS_PER_MAN`, and nothing is floored per tick. A1's two halves are asserted as values: the rate invariant
`ownedTiles * secondsPerTick(t) * t === ownedTiles * STEP_SECONDS` at `t = 1` and `t = TICKS_PER_STEP`; the increment an
integer at both; and a seven-tile fixture, one man a tile, where the increment is 2100 units a tick, so five ticks raise
three men and leave 1500 units in the counter, and ten ticks raise seven men and leave none. A rate floored to whole men
a tick raises none at five ticks and none at ten, so the fixture separates carried from floored by value.

## The muster point, the spill, the cap, and the pool's ceiling

- **The command.** `{ type: 'muster', playerId, tile }` names one owned land tile as the nation's centre. Sending it again
  moves the centre. It is a command like any other, so it validates, it round-trips through the log's text line, and a
  replay reproduces it. A tile the nation does not own, or water, is refused by the rule that applies it, in its own words.
- **The spill.** The man is raised at the first tile with room in a breadth-first walk outward from the centre over the
  nation's own land, ordered by hex distance from the centre and then by tile key `q,r`. Fixed order, so a replay
  reproduces it, and a full centre tile never throttles the army.
- **The cap, his.** `GARRISON_CAP_PER_TILE = 1`: a tile holds at most one raised man. With `GARRISON_CAP_MODE = 'area'` the
  nation's ceiling is `ceil(ownedTiles * GARRISON_CAP_TOTAL_PER_TILE)` men in total and any one tile may hold up to
  `GARRISON_CAP_STACK_PER_TILE`. Same ceiling, different distribution, one branch over three constants.
- **No banked burst, as arithmetic.** Let `increment = ownedTiles * MUSTER_UNITS_PER_TILE_SECOND * secondsPerTick()`.
  While no owned tile has room, `counter = Math.min(counter + increment, MUSTER_UNITS_PER_MAN)`. On the tick a tile frees,
  one man is raised there and paid for through the same `spend` as a recruit, then `counter = 0`. If that spend fails,
  nothing is placed and the counter stays at `MUSTER_UNITS_PER_MAN`, so an unaffordable man is not deferred into a debt
  that lands later.

A5's reading is settled by that arithmetic: the counter grows to exactly one man's worth and holds there, so a full board
neither banks thousands of tile-seconds nor bursts when a tile frees. "The fraction stays where it is" is the counter not
being reset or floored while the board is full - the alternative, freezing it at whatever it happened to hold when the
board filled, is rejected in D-004 because it pays a nation less for the same ticks.

The assertions are by value, not by outcome: the counter equals `MUSTER_UNITS_PER_MAN` after any number of full ticks and
never more; exactly one man appears on the tick a tile frees; the counter is 0 after that tick; no second man on the tick
after it. The mutation that must turn them red is deleting the `Math.min`, which leaves "no man is raised while full" true
and fails the counter assertion.

## Where the AI comes in

A nation that never sends `muster` never grows, so the harness would measure nothing. `decide` sends `muster` once, on the
tile it starts from, as an ordinary order in the same list as its expands and recruits - which means a match's growth is
reproducible from `(seed, log)` like everything else, and A6 has something to compare.

## The state field's home

`createState` in `src/core/simulation.mjs` returns the state literal, so the two new fields are named there, each with an
entry per player, beside `taxLevels`:

- `muster: { [playerId]: 0 }` - the pool, in tile-tenths;
- `musterCentre: { [playerId]: null }` - the centre tile, or null before a nation sends one.

`src/core/ai.mjs` rebuilds a scratch state for its probes field by field (`src/core/ai.mjs`, the clone that ends in
`taxLevels` and `tick`), so both fields are copied there too: a probe that could not see the pool would reason about a
nation that never grows.

The pool and the centre stay out of the byte form this round. `serializeState` writes the fields it is handed and this
round does not hand it these, for the same reason `mapController` is not in it: both are derived from `(seed, log)` and the
tick, and adding them would rewrite the byte form's goldens, which is a different task. The replay guarantee for them is
carried directly instead - a test replays a log and compares the counter and the centre, not only the bytes.

## What is measured, and against what

A6 compares the whole match, not a final number: the net gold per step and per second at a fixed seed, before and after,
on this box, with the treasury never negative at any step. The figures come from the same harness run that produces the
comparison, so a reader can reproduce them with one command, and the evidence file records the box and the command.

## Files

Every path this plan would write, all inside the architect's write scope:

- `src/core/clock.mjs` - `STEP_TICKS_NOW` and `secondsPerTick(stepTicks)`, derived from the constants already there
- `src/core/muster.mjs` (new) - `MUSTER_UNITS_PER_TILE_SECOND`, `MUSTER_UNITS_PER_MAN`, the rate and its clamp, the
  spill, the two cap modes: one home for the rule, so `src/core/army.mjs` keeps the recruit path it owns
- `src/core/simulation.mjs` - the `muster` and `musterCentre` fields in `createState`, `STEP_TICKS_NOW` in `step()`, and
  the muster tick inside `advance`'s tick loop
- `src/core/commands.mjs` - the `muster` type: `COMMAND_TYPES`, `KEYS`, `COMMAND_TOKENS`, `commandLine`,
  `parseCommandLine`, and the refusal for a tile that is not the nation's
- `src/core/ai.mjs` - the one `muster` order a nation sends, and the two fields in its scratch clone
- `tests/unit/muster-rate.test.mjs` (new) - A1 at both tick sizes, the remainder fixture, A5's values
- `tests/unit/muster-point.test.mjs` (new) - A2, A3
- `tests/unit/muster-cap.test.mjs` (new) - A4, both modes and the three-tile fixture
- `tests/unit/muster-match.test.mjs` (new) - A6, the whole-match comparison, and the replay of the counter and the centre
- `demo/index.html` - regenerated by the demo's own build script (`demo/build.mjs`) in the round that changes `src/`
- `loop/tasks/T-029-the-economy-runs-per-second/plan.md` and `loop/tasks/T-029-the-economy-runs-per-second/decisions/` -
  this document and D-001 to D-004
- `loop/tasks/T-029-the-economy-runs-per-second/evidence/` - the runs behind every figure

## Risks

- **The rate is the one number that can quietly change the game.** It is measured per second and compared per step, and
  the counter is integral tile-tenths at both tick sizes, so a rate that drifts shows up as a changed figure rather than
  as a slow leak.
- **A cap of one binds before gold does.** At 150 tiles the muster fills every tile in about five minutes and stops. That
  is his rule and the arc plan already says so; this round must not paper over it with a banked pool, which is why the
  clamp is arithmetic and asserted by value.
- **The spill order is the replay's order.** A walk that used map order or insertion order would pass today and fail on a
  different seed, so the order is asserted directly, not only through a total.
- **A unit is a unit only if a test says so.** The tile-tenth exists to keep the increment integral; the test that fails
  when the increment is fractional at either tick size is the thing that keeps it, and it is named above rather than
  assumed.

## Acceptance mapping

| criterion | where it is proved |
| --- | --- |
| A1 rate per second, remainder kept | `tests/unit/muster-rate.test.mjs`: the invariant at both tick sizes, the seven-tile remainder fixture, and the counter's own figures in the evidence |
| A2 the muster point, and moving it | `tests/unit/muster-point.test.mjs` |
| A3 the spill, and a full centre | `tests/unit/muster-point.test.mjs` |
| A4 his cap, and the area alternative | `tests/unit/muster-cap.test.mjs`, both modes, the three-tile fixture |
| A5 no banked burst | `tests/unit/muster-rate.test.mjs`, asserted by value on both sides of the boundary |
| A6 the whole-match comparison | `tests/unit/muster-match.test.mjs` and the evidence file |
| A7 confined | the round's diff against this list; density 24x18 and `MARCH_TICKS_PER_HEX` untouched |
