# O-3 - The bench record cannot be re-run into its own table

Status: OPEN
Raised by: reviewer
Round: 2
Target: evidence
Severity: minor

Reason: the numbers are honest and the conclusions hold - I recomputed all twenty-five figures from the raw per-rep lines
and every one is right - but the record says a reader can re-run the harness and get the table, and three things stop that.

1. **The path is wrong in both places that name it.** `evidence/t020c-report.md:54` says the harness is committed at
   `scripts/bench/bench-t020c.mjs`, and the harness's own usage line (`evidence/bench-t020c.mjs:4`) says the same. There is
   no such file: `find . -name bench-t020c.mjs` returns only `loop/tasks/T-020c-the-ai-asks-the-engine/evidence/bench-t020c.mjs`.
   The harness runs where it is - I ran it at 432 cells for two reps and it printed `accepted 84/84`, `ownedPerNation
   [113,113]` - so this is a wrong instruction, not a missing file.
2. **The harness's median is not the table's.** The table's figures are the mean of the two middle reps. The harness computes
   `s[Math.floor(s.length / 2)]`, the upper middle, so a re-run prints `median 27.453` at 4,000 cells where the table says
   `27.403`, and `69.191` at 8,000 where the table says `68.540`. Every row differs, not just those two.
3. **The document never names the statistic.** A reader cannot tell from `t020c-bench.md` whether a column is a mean, a
   median or a best-of, which is how 1 and 2 went unnoticed.

What I checked and found true: ten reps on both sides at every size, a fresh state per rep, the same seed and the same claim
prep on both sides, every row's apply count full (84/84, 96/96, 91/91, 45/45, 92/92), the shapes (113/113, 1049/1049,
2092/2092, 4193/4193), the ranges, and the 158.2 s baseline quoted as recorded with the 1.6x box difference stated. The
16,000 pair figure is 26.602 s on this box and the report does not claim the size is playable.

Proposed fix, three edits and no code: point both references at `loop/tasks/T-020c-the-ai-asks-the-engine/evidence/bench-t020c.mjs`;
make the harness's `median` the mean of the two middle values (or have it print both and say which the table uses); and add one
line to `t020c-bench.md`: every figure in the table is the median of the ten reps, decision in seconds, apply and draw in
milliseconds. A9's record-correctness claim is what fails here, so A9 stays unticked until this is closed; A6, A7, A10, A11
and A12 are ticked on what I verified and are not in question.
