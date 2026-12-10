# T-029 - the economy runs per second, and the army musters

**Round 0.** The design is the arc plan's (`loop/tasks/T-021-the-feel-of-the-two-games/plan.md`, 2.3 and 7); this document
places it in this task and does not reopen it. Stage 1 landed the clock and the dials at `829ddac`; a step is one tick
today and `step()` is `advance` over one tick.

## Understanding

Three things are missing and they are one mechanism. A nation has no way to say where its army grows; nothing grows it
over time; and there is no ceiling on how much one tile may hold. The owner's rule is that forces grow with territory and
resources over time, his cap is one raised man a tile, and he asked to compare that with an area ceiling he can play
against it. All three dials already exist in `src/core/dials.mjs` and are held by a guard test; this task is the first that
reads them.

## The clock's game time, stated once

A tick is a step today, and a step is 30 seconds of game time: `TICKS_PER_STEP / TICKS_PER_SECOND = 300 / 10`. When the
tick becomes the 100 ms tick (stage 4) a tick is 0.1 s and a step is still 30 s. So the engine needs one number - how much
game time one tick is - and it belongs in the clock, not in the economy, or the rate changes meaning the day the tick
changes size. `src/core/clock.mjs` gains `secondsPerTick()`: 30 today, 0.1 when the tick is the dials' tick, and every per-second
rate in the engine reads it.

## The rate

`state.muster[playerId]` counts **tile-seconds**, an integer. Each tick it grows by `ownedTiles * secondsPerTick()`. At
`TILE_SECONDS_PER_MAN = 300` a nation raises one man and pays the recruit price through the same `spend`. At the measured
150 tiles that is 15 men a step, 0.5 a second: the arc plan's own figure, and it is the arithmetic the dials guard already
asserts (`150 / TILE_SECONDS_PER_MAN === 0.5`).

The remainder is kept **by construction**: the counter is an integer of tile-seconds and the man is taken at 300, so what
is left below 300 stays in the counter. Nothing is floored per tick, and the figure the round reports is what the counter
would have lost if it were.

## The muster point, the spill, the cap

- **The command.** `{ type: 'muster', playerId, tile }` names one owned land tile as the nation's centre. Sending it again
  moves the centre. It is a command like any other, so it validates, it round-trips through the log's text line, and a
  replay reproduces it. A tile the nation does not own, or water, is refused by the rule that applies it, in its own words.
- **The spill.** The man is raised at the first tile with room in a breadth-first walk outward from the centre over the
  nation's own land, ordered by hex distance from the centre and then by tile key `q,r`. Fixed order, so a replay
  reproduces it, and a full centre tile never throttles the army.
- **The cap, his.** `GARRISON_CAP_PER_TILE = 1`: a tile holds at most one raised man. With `GARRISON_CAP_MODE = 'area'` the
  nation's ceiling is `ceil(ownedTiles * GARRISON_CAP_TOTAL_PER_TILE)` men in total and any one tile may hold up to
  `GARRISON_CAP_STACK_PER_TILE`. Same ceiling, different distribution, one branch over three constants.
- **No banked burst.** When every owned tile is full the counter stops at one man's worth (300) and the fraction below it
  stays where it is; the moment a tile frees, the banked man is placed there and the count resumes from zero.

## Where the AI comes in

A nation that never sends `muster` never grows, so the harness would measure nothing. `decide` sends `muster` once, on the
tile it starts from, as an ordinary order in the same list as its expands and recruits - which means a match's growth is
reproducible from `(seed, log)` like everything else, and A6 has something to compare.

## What is measured, and against what

A6 compares the whole match, not a final number: the net gold per step and per second at a fixed seed, before and after,
on this box, with the treasury never negative at any step. The figures come from the same harness run that produces the
comparison, so a reader can reproduce them with one command, and the evidence file records the box and the command.

## Files

Every path this plan would write, all inside the architect's write scope:

- `src/core/clock.mjs` - `secondsPerTick()`, and the window arithmetic it already holds
- `src/core/muster.mjs` (new) - the rate, the spill, the two cap modes: one home for the rule, so `src/core/army.mjs`
  keeps the recruit path it owns
- `src/core/simulation.mjs` - the muster step at the tick, inside the clock's loop
- `src/core/commands.mjs` - the `muster` type: `COMMAND_TYPES`, `KEYS`, `COMMAND_TOKENS`, `commandLine`,
  `parseCommandLine`, and the refusal for a tile that is not the nation's
- `src/core/ai.mjs` - the one `muster` order a nation sends
- `tests/unit/muster-rate.test.mjs` (new) - A1, A5
- `tests/unit/muster-point.test.mjs` (new) - A2, A3
- `tests/unit/muster-cap.test.mjs` (new) - A4, both modes and the three-tile fixture
- `tests/unit/muster-match.test.mjs` (new) - A6, the whole-match comparison
- `demo/index.html` - regenerated by the demo's own build script (`demo/build.mjs`) in the round that changes `src/`
- `loop/tasks/T-029-the-economy-runs-per-second/plan.md` and `loop/tasks/T-029-the-economy-runs-per-second/decisions/` -
  this document and D-001 to D-003
- `loop/tasks/T-029-the-economy-runs-per-second/evidence/` - the runs behind every figure

## Risks

- **The rate is the one number that can quietly change the game.** It is measured per second and compared per step, and
  the counter is integer tile-seconds, so a rate that drifts shows up as a changed figure rather than as a slow leak.
- **A cap of one binds before gold does.** At 150 tiles the muster fills every tile in about five minutes and stops. That
  is his rule and the arc plan already says so; this round must not paper over it with a banked pool.
- **The spill order is the replay's order.** A walk that used map order or insertion order would pass today and fail on a
  different seed, so the order is asserted directly, not only through a total.

## Acceptance mapping

| criterion | where it is proved |
| --- | --- |
| A1 rate per second, remainder kept | `tests/unit/muster-rate.test.mjs`, and the counter's own figures in the evidence |
| A2 the muster point, and moving it | `tests/unit/muster-point.test.mjs` |
| A3 the spill, and a full centre | `tests/unit/muster-point.test.mjs` |
| A4 his cap, and the area alternative | `tests/unit/muster-cap.test.mjs`, both modes, the three-tile fixture |
| A5 no banked burst | `tests/unit/muster-rate.test.mjs` |
| A6 the whole-match comparison | `tests/unit/muster-match.test.mjs` and the evidence file |
| A7 confined | the round's diff against this list; density 24x18 and `MARCH_TICKS_PER_HEX` untouched |
