# T-031 (the expansion front, stage 1) - prepared and unapplied, 2026-12-10

Main ordered the front registered as the next stage task at 17:42 EET, from the owner's review of 17:41. `task.md` and
`acceptance.md` are `protectedPaths`, so the owner's approval is relayed by Main; this holds the exact text, nothing
applied. Same path as T-030 (A-126).

Also in the same operator commit, per Main: the sentence that labels T-029's A6 figures, written where the numbers live in
`loop/tasks/T-029-the-economy-runs-per-second/evidence/t029-build-round-2026-12-10.md`, under the A6 table:

> These figures are a snapshot of the economy before the expansion front, not a target for it. They were measured against
> the gold-bought, tile-by-tile expansion the front replaces; the front changes what a tile may hold and how a hex is
> lost, so a later measurement will differ without either one being wrong.

---

## File 1: `loop/tasks/T-031-the-expansion-front/task.md`

# T-031 - The expansion front, stage 1: empty ground

**Requester:** the owner, through Main: his review of the project of 2026-12-10 17:41, section 10 (the expansion-front
layer) and section 12 (his staged order, stage 1).
**Approval to write this file:** the owner's, relayed by Main - `loop/tasks/*/task.md` is a protected path. The entry says
it comes from his document and not from a per-item review of him.
**Depends on:** T-029 (the per-second economy the front spends against) and T-021 stage 1 (the clock and the dials).
**Position:** stage 1 of the six he set on 2026-12-10. Stage 0 (the test build and the pending merge) is his and is not
this task.

## Why this task exists

Expansion is bought tile by tile with gold, and a won fight zeroes a tile's whole defence. His review replaces both: an
attack order is a target plus a force ratio, and the front advances by itself through a priority queue over the shared
border, with a per-tick budget and a loss per hex instead of a zeroed tile. That is the acquisition model of the games he
is measuring against, and it is what the muster's per-second men exist to be spent on.

Stage 1 is the front alone, on empty ground: one nation, no opponent, no cap curve, no march. A front that cannot take
empty ground at a stated speed is not worth measuring against a second nation, so the opponent, the area-linked cap and
the calibration against video are stage 2.

## In scope

1. **The attack order.** A target and a force ratio, as a command with its log line and its replay, like every other order
   in this engine.
2. **The front advances by itself.** A priority queue over the hexes on the shared border, drained by a per-tick budget,
   with the neighbours of a captured hex joining the queue. Priority follows his section 9 description adapted to six
   neighbours: the number of the hex's neighbours already ours, the terrain cost, and the current tick. The coefficients
   are calibrated by measurement, not copied.
3. **A loss per hex, not a zeroed tile.** Capturing a hex costs the attacker men in proportion to the defence it meets;
   the defender loses men rather than its whole defence at once.
4. **The queue's implementation, measured.** A binary heap over typed arrays. Priority is quantised only if the heap
   measures as the bottleneck, and the measurement is what says so.
5. **The budget and where the front runs, decided and stated in the plan.** Whether the front's work is inside the
   simulation tick or its own, and what the per-tick budget is, with the measurement behind the choice. Drawing was
   measured at 70 ms at 3,888 hexes on the architect's box, so a 100 ms tick with a front inside it is not free.

## Not in scope

- A second nation, the area-linked force cap curve, and calibration against video of the two games: stage 2.
- Rendering changes, the worker, the march and weapons, designed maps and density: stages 3 to 6.
- Any change to the muster's arithmetic, the density, or `MARCH_TICKS_PER_HEX`.

## The licence constraint

OpenFront is AGPL-3.0. No code from it is copied, adapted or translated. The behaviour is implemented from section 9 of
his review, which is his own description in words, and from the rules. A diff that reads like a translation of their
file is a licence problem for a public repo, and it is named before submit rather than after.

---

## File 2: `loop/tasks/T-031-the-expansion-front/acceptance.md`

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
  the worst tick.

- [ ] **A7. No OpenFront code.** The behaviour is implemented from section 9 of his 2026-12-10 review and from the rules;
  nothing in the diff is a translation of their source, and any file that could read like one is named before submit.

- [ ] **A8. The change is confined.** The hexes, the economy, the units and weapons, the loop and the tests stay as they
  are; the muster's arithmetic is untouched; `MARCH_TICKS_PER_HEX` stays 17.
