# O-6 - The attrition runs once per tick, and the rule is once per step

Status: OPEN
Raised by: reviewer
Round: 3
Target: code (stage 1)
Severity: major

Reason: `advance` moved the attrition call site inside its tick loop, so one call with `ticks: n` applies the attrition n
times. The rule is T-018's: a force with no friendly path home loses a man a **step**, and the code's own comment at the
call site still says "a step" while the loop it sits in is per tick. The two numbers are the same today only because a
step is one tick and every caller in the tree passes `ticks: 1`. The moment stage 2 hands `advance` a step's worth of
ticks - which is what `TICKS_PER_STEP = 300` exists for - the same code strips 300 men a step, and nothing in the suite
fails, because no test calls `advance` with a pocketed force and `ticks > 1`.

Evidence: `src/core/simulation.mjs:131` opens `for (let tick = first; tick < last; tick += 1)`; `:156-159` runs
`attritionFor` for every player inside that loop, under the comment at `:152-155` that says "a force with no friendly path
home loses a man a step. One call site, after the commands and before the tick". `src/core/simulation.mjs:173-174` makes
`step()` exactly `advance({ ticks: 1 })`, and `src/core/match.mjs:101-104` plays the harness through `advance` one tick at
a time, so the gate is green on a rule that is per tick.

Measured at the candidate on this box, with a 5x5 board holding three tiles and 20 infantry on a tile that is not adjacent
to either of the other two (`/tmp/pocket.mjs`): `advance({ ticks: 1 })` takes the force from 20 to 19 and records one
attrition entry; a second call with `advance({ ticks: 5 })` takes it from 19 to 14 and records five. One man per tick.

Proposed fix: apply the attrition once per settlement window instead of once per tick - after `state.tick += 1`, inside
`if (isStepBoundary(state.tick))`, or once before the loop for as long as a step is a tick - and pin it with a test that
advances a pocketed force by `TICKS_PER_STEP` and asserts one man lost and one attrition entry, plus the mutation that
makes it per tick red. `attritionFor` itself is unchanged and correct; only its call site moved.
