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
  the drawing figure his own review records, measured on a 1 vCPU server (70 ms at 3,888 hexes) - the device is part of
  the measurement, and this is not a figure from the architect's box.

- [ ] **A6. Stage 1 ends with a video on his Realme 10, and the drawing time and the worst tick are two separate
  numbers.** A screen recording of the front advancing on his phone, and, for the first minute and the last, hexes per
  second and these figures reported apart rather than as one: the drawing time (its worst tick and its p95) and the
  simulation time (its worst tick and its p95), so a frame budget and a simulation budget can be told apart. Each figure
  with its script, its output, the device and the date. No average stands in for the worst tick. When the code, the gate
  and the numbers are ready and the only thing missing is his recording, the stage reports itself as ready-and-waiting: it
  does not close itself, does not go idle, and does not start stage 2.

- [ ] **A7. No OpenFront code.** The behaviour is implemented from section 9 of his 2026-12-10 review and from the rules;
  nothing in the diff is a translation of their source, and any file that could read like one is named before submit.

- [ ] **A8. The change is confined.** The hexes, the economy, the units and weapons, the loop and the tests stay as they
  are; the muster's arithmetic is untouched; `MARCH_TICKS_PER_HEX` stays 17.

- [ ] **A9. The cap position is his, and the file does not read as though the area mode answers it.** The existing
  `'area'` mode is stated as the baseline: under it `garrisonLimits` gives `perTile: 3` and
  `total: ceil(ownedTiles x GARRISON_CAP_TOTAL_PER_TILE)` with that dial at 1, so its ceiling is linear in area. The
  slower-than-area curve is a stage 2 criterion, compared against video; stage 1 carries no cap curve, and nothing in this
  file, the plan or the code comments presents the linear baseline as item 4 of his section 10 answered.
