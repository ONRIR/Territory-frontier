# D-003 - The budget is a rate per game-second, derived per tick, and the front runs inside the tick

Status: PROPOSED
Decided by: architect

Reason, the unit: a per-tick budget is a constant whose meaning changes when the tick's length changes, and this engine has
two tick sizes - today a step is one tick of 30 s (`STEP_SECONDS = TICKS_PER_STEP / TICKS_PER_SECOND = 30`, `STEP_TICKS_NOW
= 1`), and the dials describe ten ticks a second. So the budget is a **rate per game-second**,
`FRONT_HEXES_PER_GAME_SECOND`, and the per-tick value is derived through the clock the way T-029 derives the muster's
increment:

```
budgetPerTick = FRONT_HEXES_PER_GAME_SECOND * secondsPerTick(stepTicks)
```

With `FRONT_HEXES_PER_GAME_SECOND = 0.5` and `FRONT_HEX_COST = 1`, one plain hex costs two seconds of game time at either
tick size, and the per-tick numbers differ by the factor the ticks differ by:

| tick in force | `secondsPerTick` | budget per tick | the 432-tile map in |
| --- | --- | --- | --- |
| today, `STEP_TICKS_NOW = 1` | 30 s | 15 hexes | 864 s = 14.4 game-minutes |
| the dials' tick, 10 a second | 0.1 s | 0.05 hexes | 864 s = 14.4 game-minutes |

Today's tick takes fifteen hexes at once because it is thirty seconds long. That is the row the demo shows, and a plan that
quoted only 0.05 would be describing a tick the engine does not run.

The rate is a starting hypothesis: no video exists for it, two seconds a hex is where stage 1 starts, and stage 2 calibrates
it against video.

Reason, the placement: inside `advance`'s tick loop, after the tick's commands and beside the muster. T-029's O-6 is the
precedent and the reason: a rule written per tick and run per step is green only while a step is one tick.

Measured, so the placement is a decision and not a hope (this box, 2026-12-10, `front-probe-tick.mjs`, five runs, committed
output): a tick with the AI's own orders for both nations at the current density costs a p95 of 2.927 ms at the median of
five runs (values 5.422, 2.927, 2.693, 3.030, 2.671) and a worst of 7.694 to 14.809 ms. A front's whole map of queue work
is 0.033 ms (D-002), so the front's own addition is microseconds, and the budget that is actually tight is the drawing - his
70 ms at 3,888 hexes, measured on a 1 vCPU server - in stage 3.

Alternatives considered: **(a) the front in its own scheduler beside the tick** - rejected: two clocks in one engine is the
divergence T-021's clock work exists to prevent, and the measurement says one clock can afford it; **(b) a per-tick constant
with a comment saying which tick it means** - rejected: that is the fault this decision exists to close, and T-029's O-1 and
O-4 were the same fault in the same place.

Consequences: the rate and the costs are dials in `src/core/dials.mjs`; the per-tick value is computed through
`secondsPerTick(STEP_TICKS_NOW)` and never written as a literal; and the numbers in this decision are the ones stage 2
replaces.
