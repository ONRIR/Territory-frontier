# Measurement audit, 2026-12-10 - every number the design documents and the T-021 plan assert as measured

Status: OPEN, for the owner to decide. Raised by the reviewer. **Nothing was fixed and nothing was withdrawn.**
Refs read: `origin/loop/main` at `ebd2c1563f`. Machine for anything I re-ran: AMD EPYC 9655, 1 vCPU, 1,993 MB, Node v22.23.5.

**What I audited, and what I did not.** The class is numbers presented as measured from a run or a device: times, frame
rates, byte sizes, and counts produced by a run. Design constants and arithmetic derived from other numbers (24 hexes x
50 ticks = 120 s, 0.16 orders a tick, 394 men at 393.7 gold) are not in this list, because their inputs are audited
instead. Method: for each figure, every committed script, output file, bench result and evidence note in the tree was
searched for it; where a script existed I ran it.

## A. No record behind the number

| # | where | the claim | what is missing |
| --- | --- | --- | --- |
| 1 | `docs/design/decisions.md:132` | "his Realme 10: canvas at 4,000 is 14.56 ms a frame and 46.9 fps; SVG at 4,000 is 10.7 fps" | no script, no output, no results row. Neither 14.56, 46.9 nor 10.7 appears in any evidence file. The clause also contradicts itself: 14.56 ms a frame is 68.7 fps, and 46.9 fps is 21.3 ms a frame. |
| 2 | `docs/design/study-2026-12-07-where-the-cost-goes.md:49-50` | the same three figures, "canvas at 4,000 land units is 14.56 ms a frame (46.9 fps) and SVG at 4,000 is 10.7 fps in the density experiment" | the density experiment's own committed material carries no fps figure at all. |
| 3 | `study:202` | "Apply **102.57 ms median, 109.34 ms worst** over three reps" | no output carries either figure; they exist only in prose (`study:202`, `T-020c/task.md:204,208`). |
| 4 | `study:204` | draw at 16,000 "**16.29 ms, 34.51 ms worst**" | the 16.29 median and 4,293 cells are in `scripts/bench/results.md:28`; the 34.51 worst is nowhere (that table has medians only). |
| 5 | `study:258-264` | the profile table: decide **6,126 ms** at 4,096 and **19,096 ms** at 8,000; `nationYield` **4,103.2 ms over 4,955 calls (67.0%)**; `nationUpkeep` 1,069.9 (17.5%); `ownedTiles` 1,555.0; step 272.2 (4.4%); `enemyTiles` 2.0 (0.03%) | no profiling output exists in the tree; none of these figures appears in any evidence file. |
| 6 | `study:385-386` | "at 4,096 the expand steps sum to 11.9 ms and the build steps to 262.4 ms ... at 8,000, 26.4 ms and 991.1 ms" | no record. |
| 7 | `docs/design/plan-2026-12-07-the-real-time-arc.md:78-79` and `:271` | "**182 KB in about 19 ms**", cited to `agents/muse/evidence/t017a-a4-baseline.out.txt` | the cited file carries 171,442 bytes / 10.647 ms (one frame) and 216,174 bytes / 42.98 ms (the full redraw). It has no 182,291 and no 19 ms, so the citation points at a file that does not contain the number. |
| 8 | `plan-...arc.md:75` | "215,981 bytes at 844x390" | the cited output has no landscape row. |
| 9 | `docs/design/direction-2026-12-07-the-feel-of-the-two-games.md:355` | "one draw is **145,625 bytes** and **8.005 / 11.601 / 23.810 ms** over 25 draws" | no record anywhere in the tree. |
| 10 | `docs/design/audit-2026-12-07-reviewer.md:191-193` | "**182,291 bytes and about 19 ms** (my measurement in `reviews/R-0-plan.md`)" | the figure lives only in that review's prose; no output. |
| 11 | `docs/design/geometry-study-2026-12-08-the-borders.md:77-79` | the sweep table's **427 ms / 950 ms / 1,586 ms** | `agents/muse/evidence/t021-geometry-study.out.txt` is geometry only, and `t021-geometry-study.mjs` declares a `now` clock and never calls it. |
| 12 | `geometry-study...md:165-173` | four timing runs: **396 / 1,931**, **239 / 1,056**, **295 / 1,295**, **125 / 391** ms | no output carries any of them. |
| 13 | `loop/tasks/T-021-the-feel-of-the-two-games/plan.md:189` | the drawing budget row: **12.35 ms** at 432, **86.31** at 4,000, **164.86** at 8,000, **286.93** at 16,000 | nothing in the tree carries these four figures. |
| 14 | `plan.md` (section 2.5, cycle row) | **0.060 s** for two nations at 432 and **1.252 s** at 16,000 | no record. |
| 15 | `plan.md:196` and `decisions/D-009-...md:9` | **16,600 ms** "at the third cycle of a longer run" | no output; the harness is a module with no committed runner and no committed report. |

## B. Backed by a committed script and its output

| where | the claim | the record |
| --- | --- | --- |
| `decisions.md:132`, `direction:127,156`, `plan-...arc.md:74-75` | 42.9 ms and 216,174 bytes at 393x852 | `agents/muse/evidence/t017a-a4-baseline.out.txt:36-37` (`svgBytes` 216174, `drawUsMedian` 42977.175), from `t017a-a4-baseline.mjs` |
| `plan-...arc.md:65-66,268,454` | 1744 orders, 22/43.6/94 a step, 3.65 ms median, 10.97 ms worst, 79.5 us a command | `agents/muse/evidence/t021-share-and-clock.out.txt:7-18` (1744, 43.6, 94, `stepCostUs` 3647.641/10971.365, `usPerCommand` 79.536) |
| `plan-...arc.md:128,148-154` | 393.7 gold a step, 524.9 gold | same output (`mean` 393.7, `exactPerSecondTotalGold` 524.933) |
| `T-021 plan:71-72,82-83,261-262,365-366` | 2.88/12.06 ms a step, 64.4 us a command, 201,333 bytes, 201,277 landscape, 24.96 ms, 77 text elements, 1190 stacks, 1970 orders, 372.075 gold a step, 12.4025 a second, 21.1 gold lost (4.3%) | `loop/tasks/T-021-the-feel-of-the-two-games/evidence/t021-demonstration.out.txt` (2881/12062 us, 64.39 us, 201333, 201277, 24962 us, 77, 1190, 1970, 372.075, 496.1, 21.1). I re-ran the script today and got the same figures. |
| `geometry-study...md:182` | the full redraw is 24.96 ms | same output (`drawUsMedian` 24962.337) |
| `study:204` | 16.29 ms draw with 4,293 of 16,000 cells drawn | `scripts/bench/results.md:28` |
| `study:416` | the 4,000-cell tick's ten: 22.98 ms median, 38.98 worst | `scripts/bench/results.md:44` and `T-020c/evidence/tick-ten-rep-2026-12-09.md` |
| `study:230` | the 16,000 / one-nation row (99.694, 9.527) | `T-020c/evidence/t020c-bench.md` and `t020c-report.md` |

## C. Partial - a record exists but not for the figure as written

- **`plan-...arc.md:128`**: "would have paid **503 gold** over the match instead of **524.9**, losing **21.9 gold, 4.2%**".
  524.9 is in the committed output; 503, 21.9 and 4.2% are not - the committed run has 475, 21.1 and 4.3%.
- **The T-021 plan's AI figures (138 ms fresh, 4,834 ms grown)**: the harness exists as a module with no runner, so there is
  no command that produces them as the plan claims. I ran it myself and got 142.42 ms and 4,978.55 ms, with 739 orders
  and 1,833 owned tiles, which is the plan's shape and within a few per cent. The conclusion stands; the 16,600 ms third
  cycle does not have even that.

## What rests on the unbacked numbers

- **D-006's route choice** (`decisions.md:132`) - canvas or SVG - rests on the two fps figures in row 1, which are the
  numbers with no record and which contradict each other as written.
- **T-021's stage 6 drawing budget** rests on the four figures in row 13, none of which has a record.
- **The profile table (row 5)** is what shaped T-020c's work on the AI asking the engine; the conclusion of that task is
  backed by its own bench, but this table's own numbers are not in any output.
- The withdrawn figures (95.06 ms, 10.5 fps, 69.80 ms) are already labelled withdrawn in `study:311` and
  `agents/instinct/status.md:58,64`; I did not reopen them.

## Correction, 2026-12-10, after re-reading the tree

Two of the fifteen rows above are wrong as written and I am correcting them rather than leaving them to be found:

- **Row 13 (the drawing budget: 12.35 / 86.31 / 164.86 / 286.93 ms, and 24.96 ms).** The note said "nothing in the tree
  carries these four figures". That is false. `agents/discussion/t021-eight-answers-2026-12-09.md:18-20` carries them
  with the cell count, the shape, the decision time, the order count, the tick and the split of the drawing
  (for example `28.22 + 58.09 = 86.31` at 4,000 cells), and `:56-58` repeats them. What remains true is narrower: no
  script in the tree prints them, so they are a record of a run and not a run I can reproduce. `24.96 ms` is also in
  `agents/discussion/t021-the-numbers-explained-2026-12-09.md:20` and `docs/design/geometry-study-2026-12-08-the-borders.md:182`.
- **Row 14 (the cycle: 0.060 s at 432, 1.252 s at 16,000).** The note said "no record". `agents/discussion/t021-t022-his-decisions-applied-2026-12-09.md:64` carries both figures, and `:26` carries the 1.252 s in English. The same
  narrower point applies: a note, not a script.

The other thirteen rows stand as written. Row 15 in particular (the 16,600 ms at the third cycle) still has no record
anywhere in the tree: `git grep -n '16,600\|16600'` over `agents/` and this task's directory returns only
`plan.md:208`, `plan.md:481` and `decisions/D-009-...md:9`, all of them the plan citing itself. The nearest committed
run is `evidence/t021-step-cost-at-3888-2026-12-10.md`, whose third cycle is 5,468 ms of decision and 131.01 ms of step,
which is the same shape and a third of the figure.

The lesson I take: a number can be recorded without being reproducible, and my row should have said which of the two it
was, because "no record" and "no run" are different claims and only the second one is true here.
