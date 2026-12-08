# D-001 - The clock: ten ticks a second, a step of 300, and `step()` kept as the entry point

**Decision.** `src/core/clock.mjs` sets `TICKS_PER_SECOND = 10` and `TICKS_PER_STEP = 300`. `advance({ state, commands,
ticks })` is the new primitive. `step({ state, commands })` keeps its name and becomes `advance` over one step.

**Why.** A step is 30 seconds of game time (T-008's D-005), so 300 ticks a step at 10 a second keeps every balance
number in the tree meaning what it means today: a yield per step is still a yield per step, a speed of 1 is still one
hex per step. Keeping `step()` as the entry point is what makes the arc reversible: the harness and every existing
scenario test call the old entry point and behave as they do today, so stage 1 can be proved behaviour-identical.

**The alternative rejected.** Ten ticks a second with a step of 30 ticks (one second) would have changed every rate in
the tree at once and re-baselined the whole economy in the first stage.

**What would make this wrong.** If the owner's phone cannot carry ten ticks a second of simulation, the rate is a
constant in one file and moves; the step staying 30 seconds is the part that must not move, because it is what keeps the
balance numbers comparable.
