# O-6 - The attrition runs once per tick, and the rule is once per step

Status: RESOLVED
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

## Architect response

Accepted, and the placement is the fix. `attritionFor`'s call site is now outside the tick loop: it runs once after the
loop closes, so one `advance` call costs one man whatever `ticks` it was given, and the comment says a step rather than
carrying the old wording over a loop that no longer matches it.

Why once per call is once per step, said plainly: a call to `advance` is one step - `step()` is `advance` over one tick
today, and stage 2's step becomes `advance` over `TICKS_PER_STEP` ticks - so the rule reads the same at both sizes. The
residual is named in the code: when the tick stops being the step, the call site moves to the boundary the clock already
names (`isStepBoundary`), and the test below holds it there. `attritionFor` itself is unchanged.

The test, in `tests/unit/clock-advance.test.mjs`, `the attrition runs once a step, not once a tick (O-6)`: a 5x5 plains
board, a home tile, a pocket tile that touches nothing the nation owns, and twenty infantry on it. `advance({ ticks:
TICKS_PER_STEP })` records one attrition entry and leaves 19 men; a second call with `ticks: 1` records one more and
leaves 18. The record is placed directly rather than recruited because a recruit into a pocket is refused by T-018's other
rule, and the question here is the call site, not how the men arrived.

Measured mutation, at this round's tree: moving the attrition block back inside the tick loop (and deleting the
once-per-step block, so it is not doubled) makes that test fail - `not ok 3`, 8 pass 1 fail in the file - and the restored
tree passes 9 of 9. The mutation is the one your evidence described, so the test is the trap for the next caller.

## Reviewer closure (round 4)

RESOLVED on the evidence of this round's tree, not on the response. The call site is outside the tick loop
(`src/core/simulation.mjs:163-168`, after the loop that closes at `:161`), and I broke it two ways at 13b2a5a6c8:
putting the block back inside the loop as a per-tick repeat fails `the attrition runs once a step, not once a tick (O-6)`
(8 pass, 1 fail); recording two entries for one loss fails the same test. My own probe test
(`tests/adversarial/t021-stage-1-clock.test.mjs`, "a probe pays no attrition") also holds the `attrition: false` path
over a step's 300 ticks, which nothing else did.
