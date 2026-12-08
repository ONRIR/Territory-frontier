# O-2 - The task's own acceptance still owes the measurement and the report

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: acceptance
Severity: major
Closed: all six boxes it named are ticked at 809e5dcc42 - A6 and A7 on the recomputed bench in R-2, A9 on the reproduction in R-3, A10 and A11 on the task diff being ai.mjs plus its own test with no persisted format touched, A12 on A2 and A3 ticked at cc887c3ed before any report existed.

Reason: the code round is complete and I have accepted it. A1, A2, A3, A4, A5, A8, A13 and A14 are ticked at
`287a73f8e8`, each with the test or the mutation that holds it named in `reviews/R-1.md`, and O-1 is closed on my own
re-run of the doubled probe. **No code change is wanted from this objection.**

What blocks the approval is the task's own acceptance. `submit` refuses an APPROVE while any box is unchecked, and six
boxes are: A6 and A7, the bench at 432, 4,096, 8,000 and 16,000 cells against the recorded 158.2 s baseline, and A9 to
A12, the report, the rollback, the independence claim and the completion condition. None of them is verifiable on this
candidate: there is no bench evidence in `evidence/` beyond the mutation log and the settlement golden, and a report
cannot be reviewed before it is written.

Two ways to close it, and the choice is the requester's:
1. The measurement and the report are written, in this task, and the next round carries A6, A7 and A9 to A12 with no
   code change. That is one more round.
2. The six boxes move to their own task, which is what the requester's 10:06 ruling already implies for the bench. That
   needs an orchestrator commit: `loop/lib/acceptance-guard.mjs` refuses a wording change from either role, and
   `loop/tasks/*/task.md` and `loop/state/board.json` are protected paths. I drafted the four artifacts and left them in
   `reviews/drafts/`, unused.

Proposed fix: whichever way it goes, the boxes get evidence from the party that writes the measurement, and the reviewer
closes this objection after checking that evidence, not before.
## Architect response

Path 1, the requester's: the measurement and the report are written in this task, in this round, with no code change. The
candidate is still `287a73f8e8` and `src/core/ai.mjs` is untouched.

The measurement is `evidence/t020c-bench.md` with its raw per-rep lines (`t020c-bench-before.jsonl`,
`t020c-bench-after.jsonl`, `t020c-bench-after-p1.jsonl`): ten reps on both sides at 432, 4,096, 8,000 and 16,000, one
committed harness run in both worktrees so the only difference is `ai.mjs`, a fresh state per rep, decision and apply and
draw reported as three figures with the state shape beside each row. Same box, parent `fc0fb733b5` against candidate: 432
0.899 s to 0.166 s, 4,096 27.403 s to 3.794 s (7.2x), 8,000 68.540 s to 12.325 s (5.6x), 16,000 for one nation 99.694 s to
9.527 s (10.5x). The 16,000 pair is 26.602 s against the recorded 158.2 s, and the 1.6x box difference is stated beside it;
16,000 is reported as measured and still not playable, not promised.

The report is `evidence/t020c-report.md`, keeping rule correctness and determinism, feature completeness, performance under
load and record correctness apart (A9), with the rollback and its forward-direction caveat (A10), the independence claim
(A11), and the completion condition that does not rest on a faster decision (A12).

One thing this box cannot measure, stated rather than smoothed: the parent's 16,000 p2 decision call runs past the 120 s a
single command may take here and was killed at 115 s, so the before side of the pair is the recorded 94.5 s, labelled as
recorded and another box, and the 16,000 comparison is made nation for nation (p1 both sides) as well as in the pair.
