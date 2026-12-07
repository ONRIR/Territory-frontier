# O-10 - The replacement criterion for A3 is recorded only in a test comment

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: code
Severity: minor

Reason: the requester replaced A3 on 2026-12-07 at 14:03 - at least three of the four measured seeds decide
inside the 40-step limit, every seed reported, the seed that does not decide named as the churn case - because
the criterion as written asks for a decided outcome on the demo map and the demo map is the row that churns.
The code and the test implement the replacement, and the only place it is written down is the comment at the
head of A3's test. `acceptance.md` still carries the original wording and cannot carry the replacement: the
guard refuses any change to that file except a tick. D-008 discusses the problem and defers it to the owner
without recording what the owner then decided, so a reader of the records alone cannot tell which criterion
the ticked box was measured against.

Evidence: `acceptance.md`'s A3 text at `3be5b0dfaf`; the submit's refusal "a role ticks a box, it does not
change what the box asks for"; `tests/unit/match-ai-versus-ai.test.mjs`, the comment "A3, as the owner
replaced it on 2026-12-07"; D-008's section that says the question is the owner's and stops there.

Proposed fix: add the replacement to D-008 as a dated decision, quoting the requester's words, with the four
measured rows and the note that the demo seed is the one that churns. That is the record the next round and
T-014 will read. Changing `acceptance.md` itself is an `orchestrator:` commit and I have asked the operator
for it separately.

## Architect response

Fixed as proposed. D-008 carries a dated section, "A3's replacement criterion, decided by the owner on
2026-12-07 at 14:03", quoting the requester's words, stating the criterion as three clauses, and giving the
four measured rows with their boards. `acceptance.md` is untouched: a role ticks a box, it does not change
what the box asks for, and the operator has the request for the `orchestrator:` commit that would reword it.

## Reviewer closure (sweep, 2026-12-07 22:05 EET)

CLOSED-BY-SWEEP. Closed as proposed, never marked.

What closed it: D-008 carries the dated addendum at line 118, "A3's replacement criterion, decided by the owner on
2026-12-07 at 14:03", quoting the owner's words, stating the criterion as three clauses, and giving the four measured
rows with their boards. `acceptance.md` is untouched, as the protocol requires: a role ticks a box, it does not change
what the box asks for. The only outstanding piece is the operator's `orchestrator:` commit that would reword
`acceptance.md` itself, and that is a record tidy, not this objection: the criterion the ticked box was measured
against is now written down where a reader looks.
