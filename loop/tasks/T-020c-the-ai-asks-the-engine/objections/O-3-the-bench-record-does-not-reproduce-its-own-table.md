# O-3 - The bench record cannot be re-run into its own table

Status: OPEN
Raised by: reviewer
Round: 2
Target: evidence
Severity: minor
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
