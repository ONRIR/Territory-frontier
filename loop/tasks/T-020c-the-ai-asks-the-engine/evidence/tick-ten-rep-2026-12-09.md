# The two real-tick rows the study owed: ten reps at 432 and 8,000 cells

**Date:** 2026-12-09. **Author:** Muse, Architect, at the owner's order of 03:03 EET, item 5.
**Script:** `tick-ten-rep.mjs` in this directory; the command is in its header. One run, this sandbox, 2026-12-09 03:05 EET.

## What was owed

`scripts/bench/results.md` carries the real-tick rows at **three** reps (432: 6.17 ms median, 8,000: 42.08 ms) and
`scripts/bench/NEXT.md` lists "10-rep reruns for 432 and 8,000 ticks" as open. Only the 4,000-cell row had ten reps
(22.98 ms median, 38.98 worst). This note closes those two rows.

## The case, so the row is comparable

Same shape as `results.md`: two nations, seed 7, budget 150, 56% of the land split between them, no AI in prep, a fresh
state per rep. The order set is generated **once** by the AI on a prepared state and then replayed, so a rep measures
applying the orders, not deciding them - the "real tick" row, not the decide column.

## The numbers

| cells | commands (types) | reps | median ms | worst ms | accepted |
| --- | --- | --- | --- | --- | --- |
| 432 | 82 (80 expand, 2 end-step) | 10 | **8.14** | **20.94** | 82/82 every rep |
| 8,000 | 78 (76 expand, 2 end-step) | 10 | **80.13** | **83.83** | 78/78 every rep |

Every rep's own time, so the spread is visible rather than summarised:
432 - 9.66, 7.09, 9.59, 20.94, 5.21, 5.18, 4.87, 5.87, 9.20, 16.27 ms.
8,000 - 81.32, 80.06, 83.83, 76.58, 82.46, 78.17, 80.20, 80.89, 78.25, 77.32 ms.

## What this says, and what it does not

- **At 8,000 cells a tick costs about 80 ms on this box, not 42.** The three-rep figure was taken on the 2026-12-07 box,
  which is about **1.6x faster** than this sandbox on the same 4,096-cell decide case (6.169 s there, 25.8-27.8 s here),
  so the two are not a ratio of methods - but even allowing for the box, the three-rep row understated the tick, and the
  ten-rep row is the one to quote from now on. **Do not put 42.08 and 80.13 in one ratio**; the box difference is most of
  the gap and the rest is the sample.
- **The 432 row's tail is the finding, not its median.** 8.14 ms median against a 20.94 ms worst over ten reps, with the
  accepted count identical every rep, so the spread is the machine, not the work.
- **A 10 Hz clock at 8,000 cells cannot hold.** Ten ticks a second at 80 ms a tick is 800 ms of engine work in every
  second, before a single pixel is drawn. At 4,000 cells the ten-rep figure is 22.98 ms on the faster box, which is about
  230 ms a second at 10 Hz - already more than the plan's 172 ms-a-second budget for everything. That is a statement about
  the cell count and the tick rate, not about the geometry, and it belongs in front of the owner with T-021's cost.
- **What it does not say:** nothing here measures a phone, and nothing here is a rule change. The same 78 and 82 commands
  were accepted in every rep, so the engine's behaviour is unchanged.
