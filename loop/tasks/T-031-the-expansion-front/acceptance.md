# T-031 - Acceptance

- [ ] **A1. An attack order is a target plus a force ratio, and the front moves without a further order.** A test pins the
  order's shape, its log round trip and a replay that reproduces the front from the seed and the log, as every other order
  in this engine does.

- [ ] **A2. The queue is a binary heap over typed arrays, and priority is quantised only if measured.** A test pins the
  heap's order and that a captured hex's border neighbours join the queue. The evidence states what the heap measured and
  therefore whether quantisation was applied, with the script, its output, the device and the date - a queue quantised
  because it might be slow is a number without a script.

- [ ] **A3. A per-tick budget and a loss per hex, not a zeroed tile.** A test pins the budget's exhaustion mid-queue, so a
  budget of one takes more than one cheap hex and fewer than that when the hexes are dear, and pins the men the attacker
  loses per hex against the defence it met.

- [ ] **A4. Stage 1 is empty ground.** A test pins the front running with one nation and no opponent, and the diff carries
  nothing from stages 2 to 6: no area cap curve, no second nation, no march, no weapons.

- [ ] **A5. The budget and where the front runs are decided in the plan and measured.** The plan states the per-tick budget
  and whether the front's work is inside the simulation tick or its own, with the measurement behind the choice, against
  the drawing figure already measured on the architect's box (70 ms at 3,888 hexes).

- [ ] **A6. Stage 1 ends with a video on his Realme 10 and measured numbers.** A screen recording of the front advancing on
  his phone, and the figures the recording and the harness produce - hexes per second in the first minute and the last,
  the worst tick and the p95 - each figure with its script, its output, the device and the date. No average stands in for
  the worst tick. When the code, the gate and the numbers are ready and the only thing missing is his recording, the stage
  reports itself as ready-and-waiting: it does not close itself, does not go idle, and does not start stage 2.

- [ ] **A7. No OpenFront code.** The behaviour is implemented from section 9 of his 2026-12-10 review and from the rules;
  nothing in the diff is a translation of their source, and any file that could read like one is named before submit.

- [ ] **A8. The change is confined.** The hexes, the economy, the units and weapons, the loop and the tests stay as they
  are; the muster's arithmetic is untouched; `MARCH_TICKS_PER_HEX` stays 17.
