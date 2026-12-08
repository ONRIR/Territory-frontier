# T-020c bench - the before/after measurement (A6, A7)

**State: partial.** The candidate column is complete (ten reps at every size). The parent column is complete at 432 and
4,096 and still owes 8,000 and 16,000; the 16,000 p2 before call does not finish inside the 120 s a single command may run
here (killed at 115 s), so that figure can only come from the recorded 94.5 s.

## How it was taken

`scripts/bench/bench-t020c.mjs`, the same file in both worktrees, so the only difference between the columns is
`src/core/ai.mjs`. Parent = `fc0fb733b5` (the commit before the T-020c code), candidate = `287a73f8e8`. Seed 7, two nations,
budget 150, deterministic claim prep at 28% of the land per nation, no AI in prep, a fresh state built for every rep and for
every figure. Ten reps per row; each rep is one line in `t020c-bench-before.jsonl` and `t020c-bench-after.jsonl`.

Three figures kept apart: **decision** is `decide()` for p1 and then for p2 on the same state, in seconds (the shape
the recorded 158.2 s baseline has); **apply** is `step()` with both order sets on a fresh state, milliseconds; **draw** is
`buildScene()` at 1280x720 with the fitted camera, milliseconds.

Machine: this sandbox, 1 vCPU, 1 GB, Node v22.23.5. It is about 1.6x slower than the box the 2026-12-07 baseline was
taken on - the same 4,096-cell case that took 6.169 s there takes 25.8-27.8 s here for a single nation pair - so the two
columns below are the comparison, and the recorded numbers are quoted separately, never mixed in.

## The table

| cells | owned/nation | commands | decision s (parent) | decision s (candidate) | ratio | apply ms (parent -> candidate) | draw ms (parent -> candidate) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 432 | 113/113 | 84/84 | 0.899 | 0.166 | 5.4x | 6.7 -> 7.2 | 1.5 -> 3.2 |
| 4096 | 1049/1049 | 96/96 | 27.403 | 3.794 | 7.2x | 85.0 -> 58.6 | 46.2 -> 20.2 |
| 8000 | 2092/2092 | 91/91 | not yet measured | 12.325 | - | not yet measured -> 146.0 | not yet measured -> 33.8 |
| 16000 | 4193/4193 | 92/92 | not yet measured | 26.602 | - | not yet measured -> 275.8 | not yet measured -> 80.2 |

Ranges, decision seconds, parent: 432 0.860-1.259 (10 reps), 4,096 25.826-27.816 (10 reps). Candidate: 432 0.145-0.320,
4,096 3.506-4.289, 8,000 8.708-13.072, 16,000 26.064-30.087, ten reps each.

## What the numbers say, and what they do not

- The 4,096 row is the one A6 asks for first and it falls on this box: 27.403 s to 3.794 s for the same case (7.2x). The
  8,000 candidate row is 12.325 s; its parent row is not yet measured, and the 19.2 s recorded on 2026-12-07 is one nation on
  the faster box, so it is not a before row for this table and is not used as one.
- The candidate at 16,000 is 26.602 s for the pair, against the recorded 158.2 s (63.7 s + 94.5 s, two measured calls on the
  faster box). That is the figure A6 asks to be re-measured and reported, not promised, and it is still not a playable tick.
- Every row applies its whole order set: 84/84, 96/96, 91/91, 92/92 accepted. No row is a performance number taken on a
  broken build.
- The draw figures move with the state the decision left behind, not with the change; they are reported because A6 asks for
  them, not because the change claims them.

