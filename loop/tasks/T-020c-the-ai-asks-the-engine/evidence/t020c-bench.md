# T-020c bench - the before/after measurement (A6, A7)

Complete: ten reps on both sides at every size. Raw lines: `t020c-bench-before.jsonl`, `t020c-bench-after.jsonl`,
`t020c-bench-after-p1.jsonl` (the 16,000 p1-only row, so the 16,000 comparison is one nation on both sides).

## How it was taken

`evidence/bench-t020c.mjs`, the same file in both worktrees, so the only difference between the columns is
`src/core/ai.mjs`. Parent = `fc0fb733b5` (the commit before the T-020c code), candidate = `287a73f8e8`. Seed 7, two nations,
budget 150, deterministic claim prep at 28% of the land per nation, no AI in prep, a fresh state built for every rep and for
every figure. Ten reps per row; each rep is one line in the JSONL files.

Three figures kept apart: **decision** is `decide()` for p1 and then for p2 on the same state, seconds (the shape the
recorded 158.2 s baseline has); **apply** is `step()` with both order sets on a fresh state, milliseconds; **draw** is
`buildScene()` at 1280x720 with the fitted camera, milliseconds. State shape and the accepted-command count sit beside each row.

Machine: this sandbox, 1 vCPU, 1 GB, Node v22.23.5. It is about 1.6x slower than the box the 2026-12-07 baseline was
taken on (the same 4,096-cell case that took 6.169 s there takes 25.8-27.8 s here), so the two columns below are the
comparison and the recorded numbers are quoted separately, never mixed into a ratio.

## The table, same box, ten reps each side

Every figure in the table is the median of the ten reps - the mean of the two middle values - decision in seconds, apply and
draw in milliseconds. The harness computes the same statistic, so a re-run prints the table's numbers.

| cells | owned/nation | commands accepted | decision s parent | decision s candidate | ratio | apply ms parent -> candidate | draw ms parent -> candidate |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 432 | 113/113 | 84/84 | 0.899 | 0.166 | 5.4x | 6.7 -> 7.2 | 1.5 -> 3.2 |
| 4000 | 1049/1049 | 96/96 | 27.403 | 3.794 | 7.2x | 85.0 -> 58.6 | 46.2 -> 20.2 |
| 8000 | 2092/2092 | 91/91 | 68.540 | 12.325 | 5.6x | 183.0 -> 146.0 | 71.2 -> 33.8 |
| 16000, p1 only | 4193/4193 | 45/45 | 99.694 | 9.527 | 10.5x | 201.9 -> 162.5 | 123.6 -> 72.3 |
| 16000, both nations | 4193/4193 | 92/92 | not measurable here (see below) | 26.602 | - | - -> 275.8 | - -> 80.2 |

Ranges, decision seconds. Parent: 432 0.860-1.259, 4,096 25.826-27.816, 8,000 66.615-71.834, 16,000 p1
96.582-105.191. Candidate: 432 0.145-0.320, 4,096 3.506-4.289, 8,000 8.708-13.072, 16,000 p1 9.342-9.894, 16,000 pair
26.064-30.087.

## The 16,000 figure A6 asks to be re-measured

The recorded baseline is **63.7 s for the first nation and 94.5 s for the second, summing to 158.2 s**, measured on
2026-12-07 on the faster box. The candidate measures **26.602 s for both nations together** on this box, and **9.527 s for p1
alone** against the parent's 99.694 s for p1 alone on the same box (10.5x). The parent's p2 call cannot be taken here: one such
call runs past 120 s, the limit on a single command in this sandbox, and was killed at 115 s. So the before side of the pair
is the recorded 94.5 s, quoted as recorded and not as a same-box measurement, and the 1.6x box difference stands beside it.

**16,000 is still not a playable tick at 26.6 s of decision time.** The change cuts the settlement work that dominated it;
it does not make the size playable, and this report does not claim it does.

## Which defect each size buys

- **432**: the failing build attempts and the repeated settlement work. The AI now asks the engine what it can afford
  instead of pricing candidates with a settlement it recomputed each time; 84/84 commands accepted, so the row is not a
  measurement taken on a broken build.
- **4,096 and 8,000**: the settlement cost, because it runs once per decision instead of about 4,955 times. That is the 7.2x
  and 5.6x above.
- **16,000**: the same change applies; the size is measured and reported, not promised.

