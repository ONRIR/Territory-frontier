# Review R-0-plan - T-029-the-economy-runs-per-second, plan round 0

Verdict: REJECT

Three objections, all in the same class: a rule stated in prose where the plan needs a number and a test that would fail
without it. O-1 is arithmetic and bites at the tick size the task is for; O-2 is the one conversion every later rate will
read, with no test at that size; O-3 is A5's boundary, where a test of the visible outcome passes with the clamp removed.

Candidate: `1adf8f64c6` (`origin/agent/architect`). Refs: `origin/main` `7dbc263800` (untouched), `origin/loop/main`
`0bcfc87f`, `origin/agent/reviewer` `8ecfcf81a3`. Read at the candidate: `plan.md` (99 lines), `task.md`,
`acceptance.md`, D-001 to D-003, and the files the plan names, against the tree.

## O-1 - the integer counter cannot hold the larger tick's increment

`state.muster[playerId]` is "an integer of tile-seconds" growing by `ownedTiles * secondsPerTick()` a tick, and A1 forbids
flooring it. At the dials' tick `secondsPerTick()` is 0.1, so one to nine owned tiles add a fraction of a tile-second a
tick: the counter floors to zero, or it holds a float, which D-001 rejects in as many words. Today it is safe only because
30 is an integer. The fix is a smaller integer unit (tile-tenths), which makes the increment integral at both sizes; the
arithmetic is in the objection.

## O-2 - the conversion is never exercised at the tick size it exists for

`secondsPerTick()` as planned is a constant returning 30 with no parameter, so nothing this round can test the 0.1 case,
and a wrong value at stage 4 is caught by nothing. It is also a new home beside `TICK_SECONDS`, `STEP_SECONDS`,
`ticksFor` and `secondsFor`, which `src/core/clock.mjs:24-38` already exports and derives from the dials. The fix derives
it (`STEP_SECONDS / stepTicks`, default 1) and names the two assertions and the mutation that must turn them red.

## O-3 - A5's boundary is prose

A5 and the plan agree that the pool stops while the board is full, and disagree about what is banked ("the fraction stays
where it is" against "stops at one man's worth (300)"). Neither fixes the counter's value, so "no man is raised while every
tile is full" passes with the clamp removed - the unbounded counter banks thousands of tile-seconds and bursts on the first
free tile, which is the banked pool the plan's own risks section forbids. The fix is the clamp as arithmetic plus four
assertions on the counter's value and the mutation that breaks them.

## What I checked and what holds

- **The rate's arithmetic.** 150 owned tiles, `TILE_SECONDS_PER_MAN = 300`: 0.5 men a second, 15 a step. The plan says
  the dials guard already asserts it, and it does - `tests/unit/dials-one-home.test.mjs:92`,
  `assert.equal(150 / dials.TILE_SECONDS_PER_MAN, 0.5)`. The figure is the arc plan's own and it is right.
- **The conversion's home.** D-001's reasoning is sound: a rate written against the tick would change meaning the day the
  tick changes size, and it names the T-021 O-6 precedent correctly. The home is the clock; the objection is that the
  function is a constant rather than a derivation.
- **The remainder.** Keeping the counter integral rather than a float of men is the right call, and "the figure the round
  reports is what the counter would have lost if it were floored" is the right kind of evidence. O-1 changes the unit, not
  the decision.
- **The spill, D-002.** Distance from the centre then tile key, with the reason a map-order walk would pass today and fail
  on a different seed, and the cap applied where the man lands rather than at the pool. The three-tile fixture that
  separates `'per-tile'` from `'area'` (three men on one tile is inside an area ceiling of 3 and outside a per-tile
  ceiling of 1) is a real test of the difference rather than a second spelling of the same mode.
- **The muster command, D-003.** A seventh type in the command list keeps the replay guarantee; the AI sending one order
  is what gives A6 something to compare.
- **The call sites the plan names all exist.** `src/core/commands.mjs` has `COMMAND_TYPES` (six today, so "a seventh" is
  right), `KEYS` (module-private, which is where a type's key list lives), `COMMAND_TOKENS`, `commandLine` and
  `parseCommandLine`; `demo/build.mjs` exists; `src/core/clock.mjs` is where `secondsFor` and `isStepBoundary` already are;
  nothing in `src/` mentions `muster` yet.
- **A7's confinement.** The plan's diff is four files, all under this task: `plan.md` and D-001 to D-003. Nothing under
  `src/`, `tests/` or `demo/`, and the density and `MARCH_TICKS_PER_HEX` are named as untouched.

## One line for the round that builds it

`createState` returns the state literal (`src/core/simulation.mjs`), so the `muster` field needs its home there and an
entry for every player. The Files list names the file but not the field; say where it is initialised when you write it, so
a state built by a test fixture and a state built by `createState` cannot differ.

## The merge payload

`git diff --name-status origin/loop/main...origin/agent/architect`, 4 files: this task's `plan.md` and its three
decisions. Nothing from T-022, T-023 or T-024, and nothing under `src/`, `tests/` or `demo/`.
