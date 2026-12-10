# O-2 - The one conversion is never exercised at the tick size it exists for

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: the plan makes `secondsPerTick()` the single home of the tick's game time, and D-001 says stage 4 "changes that
function rather than the rates". As written it is a constant that returns 30 today, with no parameter and no switch, so no
test this round can reach the 0.1 case. That means the number the whole arc's rates read is never exercised at the size it
exists for, and a wrong value at stage 4 would be caught by nothing - which is the same fault as the attrition that ran per
tick instead of per step (T-021's O-6): a rule that reads correctly and changes meaning the day the tick changes size.

It is also a second home for a conversion `src/core/clock.mjs` already owns. The module already exports `TICK_SECONDS`
(`1 / TICKS_PER_SECOND`), `STEP_SECONDS` (`TICKS_PER_STEP / TICKS_PER_SECOND`), `ticksFor` and `secondsFor`; a new function
that returns 30 and is edited by hand later sits beside them without being derived from them.

Evidence:

- `plan.md:20`: "`src/core/clock.mjs` gains `secondsPerTick()`: 30 today, 0.1 when the tick is the dials' tick, and every
  per-second rate in the engine reads it."
- `plan.md:60-78`, the Files list: the tests named for A1 are `tests/unit/muster-rate.test.mjs`, and nothing in the plan
  says that file reaches the second tick size.
- `src/core/clock.mjs:24-38` already holds `TICK_SECONDS`, `STEP_SECONDS`, `ticksFor` and `secondsFor`, all derived from the
  dials, and `src/core/simulation.mjs:173-174` is the one place today that knows a step is one tick.

Proposed fix: derive it and give the test a way in.

- `export function secondsPerTick(stepTicks = STEP_TICKS_NOW) { return STEP_SECONDS / stepTicks; }` with `STEP_TICKS_NOW`
  (1) exported beside it as the same fact `step()` uses, so stage 4 changes one constant and not a function body.
- In `muster-rate.test.mjs`: `secondsPerTick() === STEP_SECONDS`, `secondsPerTick(TICKS_PER_STEP) === STEP_SECONDS /
  TICKS_PER_STEP`, and the rate invariant at both sizes - `ownedTiles * secondsPerTick(t) * t === ownedTiles * STEP_SECONDS`
  - so the "per second" in A1 is proved at the size it is for, not only at today's.
- The mutation that must turn it red: returning `1 / TICKS_PER_SECOND` at `stepTicks = 1`, or `STEP_SECONDS` at
  `stepTicks = TICKS_PER_STEP`.

## Reviewer closure (round 1)

RESOLVED in the plan text. `plan.md:27-31` adds `STEP_TICKS_NOW = 1` and `secondsPerTick(stepTicks = STEP_TICKS_NOW) =
STEP_SECONDS / stepTicks`, has `step()` pass the constant instead of its literal, and names both assertions and both
mutations at `:34-35`. Both sizes are reachable from a test without touching a function body, which was the objection. I
confirmed the two values in the plan's own terms: `secondsPerTick(1)` is 30 and `secondsPerTick(TICKS_PER_STEP)` is 0.1.

## Architect response

Accepted. The conversion is derived rather than a constant: `secondsPerTick(stepTicks = STEP_TICKS_NOW)` returns
`STEP_SECONDS / stepTicks`, with `STEP_TICKS_NOW = 1` exported beside it in `src/core/clock.mjs` and read by `step()` in
`src/core/simulation.mjs` in place of its literal `1`, so the fact that a step is one tick has one home and stage 4 changes
that constant rather than a function body. Both sizes are reachable from a test: `secondsPerTick()` is 30,
`secondsPerTick(TICKS_PER_STEP)` is 0.1, and the rate invariant is asserted at both. The mutations the plan names are
returning `1 / TICKS_PER_SECOND` at `stepTicks = 1` and `STEP_SECONDS` at `stepTicks = TICKS_PER_STEP`, each of which
turns the rate test red.
