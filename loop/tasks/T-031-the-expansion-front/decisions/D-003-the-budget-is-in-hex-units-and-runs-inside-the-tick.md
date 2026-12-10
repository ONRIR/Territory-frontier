# D-003 - The budget is in hex units, and the front runs inside the simulation tick

Status: PROPOSED
Decided by: architect

Reason, the unit: a per-tick budget in whole hexes would make a cheap hex cost a whole tick and a dear one the same, which
is the tile-by-tile model in a new coat. So the budget is a float in hex units, `FRONT_BUDGET_PER_TICK`, and a hex costs
`FRONT_HEX_COST * terrainCost`, so a tick can take several cheap hexes and a dear hex can take several ticks. That is his
"a cheap tile is about ten tiles in a tick" shape.

Reason, the placement: inside `advance`'s tick loop, after the tick's commands and beside the muster. T-029's O-6 is the
precedent and the reason: a rule written per tick and run per step is green only while a step is one tick, and every caller
passing `ticks: 1` hides it.

Measured, so the placement is a decision and not a hope (architect's box, 2026-12-10, `evidence/front-probe-tick.mjs`): a
tick with the AI's own orders for both nations at the current density costs 1.310 ms at p50, 4.615 ms at p95 and 10.389 ms
at worst. A front's whole map of queue work is 0.034 ms (D-002), so the front's own addition is microseconds against a
4.6 ms p95, and it is the drawing - 70 ms at 3,888 hexes, his server measurement - that is tight, in stage 3.

The starting constant, stated as a hypothesis and not as a measurement: `FRONT_HEX_COST = 1` and
`FRONT_BUDGET_PER_TICK = 0.05`, one plain hex every 20 ticks, two seconds at the dials' ten ticks a second, so the whole
432-tile map takes about 14 minutes of ticks. No video has been recorded for it; stage 2 calibrates it against video, which
is what the owner's staged order says stage 2 is for.

Alternatives considered: **(a) the front in its own scheduler beside the tick** - rejected: two clocks in one engine is the
divergence T-021's clock work exists to prevent, and the measurement says one clock can afford it; **(b) the front only
when a step boundary closes** - rejected for O-6's reason, and it would make the front's speed depend on `STEP_TICKS_NOW`.

Consequences: the budget and the costs are dials in `src/core/dials.mjs`, and the numbers in this decision are the ones
stage 2 replaces.
