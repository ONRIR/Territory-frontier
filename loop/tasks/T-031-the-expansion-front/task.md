# T-031 - The expansion front, stage 1: empty ground

**Requester:** the owner, through Main: his review of the project of 2026-12-10 17:41, section 10 (the expansion-front
layer) and section 12 (his staged order, stage 1).
**Approval to write this file:** the owner's, by that review, relayed by Main - `loop/tasks/*/task.md` is a protected path.
The entry says it comes from his document and not from a per-item review of him.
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
   measured at 70 ms at 3,888 hexes on a 1 vCPU server, in section 5 of his review, so a 100 ms tick with a front inside
   it is not free.
6. **The force cap's curve, stated here and calibrated in stage 2.** His instruction of 2026-12-10 17:47: a ceiling that
   grows **slower than area**, around `area^0.6` in his own figure, as a changeable setting rather than a constant, and
   compared against video. Stage 1 states the setting and the shape it takes; stage 2 calibrates it, because the cap is
   stage 2's. The `'area'` mode T-029 built is the **linear baseline this curve has to beat**, not the answer: its ceiling
   is one man per owned tile, which is linear in area, and calling that the area-linked cap would make the work sound
   closer than it is.

## Not in scope

- A second nation, the calibration of the force cap's curve against video, and the two-game comparison: stage 2. The
  curve's shape is stated in stage 1 (item 6 above); only its calibration is stage 2's.
- Rendering changes, the worker, the march and weapons, designed maps and density: stages 3 to 6.
- Any change to the muster's arithmetic, the density, or `MARCH_TICKS_PER_HEX`.

## The licence constraint

OpenFront is AGPL-3.0. No code from it is copied, adapted or translated. The behaviour is implemented from section 9 of
his review, which is his own description in words, and from the rules. A diff that reads like a translation of their file
is a licence problem for a public repo, and it is named before submit rather than after.
