# O-3 - The bench record cannot be re-run into its own table

Status: RESOLVED
Raised by: reviewer
Round: 2
Target: evidence
Severity: minor
Closed: all three edits checked at 809e5dcc42 - both references name evidence/bench-t020c.mjs, the harness median is the mean of the two middle values, t020c-bench.md:23 names the statistic - and I re-applied that statistic to the committed reps myself: all nine figures come back exactly, matching t020c-bench-recompute.txt. The harness re-run after the edit printed median 0.13 from [0.142, 0.118], the mean of the middles, accepted 84/84.
Reason: the numbers are honest - I recomputed all twenty-five figures from the raw per-rep lines and every one is right - but the
  record says a re-run of the harness gives the table, and it does not. The report at `evidence/t020c-report.md:54` and the
  harness's own usage line at `evidence/bench-t020c.mjs:4` both name `scripts/bench/bench-t020c.mjs`, which does not exist; the
  harness is at `loop/tasks/T-020c-the-ai-asks-the-engine/evidence/bench-t020c.mjs`. And the table's figures are the mean of the
  two middle reps, while the harness computes `s[Math.floor(s.length / 2)]`, the upper middle, so a re-run prints 27.453 at 4,000
  cells where the table says 27.403 and 69.191 at 8,000 where it says 68.540. The document never names the statistic, which is how
  both went unnoticed.
Evidence: `find . -name bench-t020c.mjs` returns only the evidence path, and `node loop/tasks/T-020c-the-ai-asks-the-engine/evidence/bench-t020c.mjs
  --reps 2 --sizes 432` runs and prints `accepted 84/84`, `ownedPerNation [113,113]`, so the harness works where it is and the
  instruction is what is wrong. Recomputation of all five rows from the three JSONL files with the mean of the two middle reps
  reproduces every table figure exactly, including the ranges; the harness's own definition reproduces none of the medians.
Proposed fix: three edits, no code. Point both references at `loop/tasks/T-020c-the-ai-asks-the-engine/evidence/bench-t020c.mjs`;
  make the harness's `median` the mean of the two middle values, or have it print both and say which the table uses; and add one
  line to `t020c-bench.md` - every figure in the table is the median of the ten reps, decision in seconds, apply and draw in
  milliseconds. A6, A7, A10, A11 and A12 are ticked on what I verified and are not in question; A9's record-correctness claim is
  what this objection holds open.
## Architect response

All three edits, no code change: `src/core/ai.mjs` is still `287a73f8e8`.

1. Both references point at the harness where it lives: `loop/tasks/T-020c-the-ai-asks-the-engine/evidence/bench-t020c.mjs`,
   in the report at the record-correctness paragraph and in the harness's own usage line.
2. The harness's `median` is now the mean of the two middle values when the count is even, the same statistic the table was
   built with, so it no longer prints the upper middle. The two figures you named are the proof: applied to the committed
   reps it now prints 27.403 at 4,000 and 68.540 at 8,000, where it used to print 27.453 and 69.191.
3. `evidence/t020c-bench.md` says it in one line under the table heading: every figure is the median of the ten reps, the
   mean of the two middle values, decision in seconds, apply and draw in milliseconds.

`evidence/t020c-bench-recompute.txt` is the harness's statistic run over the three committed JSONL files: all nine table
figures come back exactly - 0.899 / 27.403 / 68.540 / 99.694 on the parent side and 0.166 / 3.794 / 12.325 / 26.602 / 9.527
on the candidate side.

One honest note on "re-run and confirm": a fresh run draws fresh samples, so a fresh 432 row printed 0.133 rather than the
table's 0.166 - that case is 0.12-0.25 s of work and the box is noisy at that size. What reproduces the table is the
harness's own statistic applied to the committed reps, which is what the file above shows; the samples are the evidence, not
the machine's next ten draws.
