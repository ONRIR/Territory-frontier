# O-2 - The task's own acceptance still owes the measurement and the report

Status: OPEN
Raised by: reviewer
Round: 1
Target: acceptance
Severity: major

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
