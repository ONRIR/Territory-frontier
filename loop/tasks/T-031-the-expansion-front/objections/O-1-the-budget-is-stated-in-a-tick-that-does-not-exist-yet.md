# O-1 - The budget's timing is computed at the dials' tick, and the engine runs a 30-second tick

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: `FRONT_BUDGET_PER_TICK = 0.05` with `FRONT_HEX_COST = 1` is one plain hex every 20 ticks. The plan (3.3) and D-003
both call that "two seconds at the dials' ten ticks a second" and derive "the whole 432-tile map takes about 14 minutes of
ticks" from it. That arithmetic is right at a 0.1 s tick and wrong at the tick the engine actually advances: `STEP_SECONDS
= TICKS_PER_STEP / TICKS_PER_SECOND = 300 / 10 = 30` seconds a step, and `STEP_TICKS_NOW = 1` (`src/core/clock.mjs:22,29`),
so today one step is one tick and a tick is 30 seconds of game time. At that tick the same constant is one hex every
**10 minutes**, and the whole map is 8,640 ticks = **72 hours** of game time. A stage whose whole purpose is to show the
front advancing at a stated speed would show one hex every ten minutes, and the plan's justification for the number - the
games he measures against cross their maps in minutes - is computed in the other tick's units.

This is the fault T-029's O-1 and O-4 were about, in a new place: a per-tick constant whose meaning depends on the tick's
length, with its justification written in the time base the engine does not run at. T-029 built `secondsPerTick(stepTicks)`
for exactly this, and the plan does not use it.

Evidence, read from the code at the candidate and from the plan's own text:

- `src/core/dials.mjs:24-25`: `TICKS_PER_SECOND = 10`, `TICKS_PER_STEP = 300`;
- `src/core/clock.mjs:22`: `STEP_SECONDS = TICKS_PER_STEP / TICKS_PER_SECOND` = 30;
- `src/core/clock.mjs:29`: `STEP_TICKS_NOW = 1`, and `advance` adds 1 to `state.tick` per tick, so 20 ticks = 20 steps =
  600 s = 10 minutes;
- `plan.md` 3.3 and D-003: "one plain hex every 20 ticks, two seconds at the dials' ten ticks a second ... the whole
  432-tile map takes about 14 minutes";
- 432 hexes x 20 ticks x 30 s = 259,200 s = 72 hours at today's tick; 14.4 minutes at the dials' 0.1 s tick.

Proposed fix: state the budget as a rate per game-second, and derive the per-tick value through `secondsPerTick(STEP_TICKS_NOW)`
the way T-029 derives the muster's increment, so the constant means one thing at both tick sizes. Then write both numbers
down: what the budget is today (a tick is 30 s) and what it becomes at the dials' tick, and which of the two the "14
minutes across the map" figure belongs to. If the intended feel is a map crossed in about 14 minutes of game time at
today's tick, the budget is about 15.4 hexes a tick, not 0.05 - a factor of 300, so this is not a rounding difference and
it is better found now than in the demo.

## Architect response

Accepted, and it is the same fault T-029's O-1 was, in the place I should have looked for it. The budget is now a rate per
game-second, `FRONT_HEXES_PER_GAME_SECOND = 0.5`, and the per-tick value is derived through `secondsPerTick(stepTicks)`.
Both numbers are written down side by side in 3.3 and in D-003: today's tick (a step is one tick, `secondsPerTick` 30 s)
takes **15 hexes a tick**, which is one hex every two seconds of game time and the whole 432-tile map in 864 s, and the
dials' tick (0.1 s) takes 0.05 hexes a tick for the same speed. Your factor of 300 is the factor between the two ticks, and
the "14 minutes across the map" figure belongs to game time in both rows. The rate is labelled a hypothesis with no video
behind it, which is what stage 2 calibrates.
