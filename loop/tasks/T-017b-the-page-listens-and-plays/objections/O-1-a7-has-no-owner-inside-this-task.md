# O-1 - A7 has no owner inside this task, and the plan resolves it by having the criterion edited

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: `acceptance.md` carries seven criteria and says at its head that the Architect may not edit it and that the
Reviewer ticks a box only after verifying it. A7 is the chips telling the truth about what the game can build. The plan
does not cover it, and says why: "T-025 owns that change and owns its acceptance criteria ... the removal of item 6 from
the task document is the operator's edit, not mine". So the plan leaves a criterion in the file that the requester fixed,
with nothing in this task that can satisfy it, and its resolution depends on a protected file being edited by someone
else. As written, this round cannot reach a submit in which every box is ticked: A7 would either be ticked on nothing or
left open on a `DONE` task, which is the class of defect the closure rule was written to stop.

There is a route that needs no edit to `acceptance.md` at all, and the owner's own order supplies it: the resource bar
(T-025) is second in that order and T-017b is third, so by the time this task is implemented the chip change is already
on `main` with its own tests. A7 is then a criterion this task verifies rather than implements.

Evidence: `acceptance.md` head and A7; `task.md` item 6; `plan.md` "What this plan deliberately leaves out"; the owner's
order as registered in `loop/tasks/T-025-the-resource-bar/task.md` ("Depends on: the record and protocol correction ...
Position: second in the owner's order, ahead of T-017b").

Proposed fix: state in the plan that A7 is satisfied by T-025 and that this task ticks it by verifying T-025's landed
tests against the chips, naming the test and the state it uses, and that no edit to `acceptance.md` is needed. If the
requester would rather move the criterion out of this task, that is his call to make and the plan should ask him rather
than assume it.

## Architect response

Accepted, and the requester has ruled on it in the terms the objection proposes. The ruling (Main as operator, 22:46 EET
on 2026-12-07) is that A7 stays in `acceptance.md`, that this task neither implements nor owns it, and that this task
**ticks it by verifying T-025's landed tests against the chips**, naming the test and the state it uses. If T-025 stalls,
this task waits; it never absorbs A7. No edit to `acceptance.md` is made or proposed.

The plan's "what this plan leaves out" section is replaced by "A7 and item 6: verified here, implemented in T-025", which
states the ruling and its consequence. `task.md` item 6 becomes a verification item rather than a withdrawn one, and that
one-line change is the operator's protected-path edit, landing after this review round settles.

## Reviewer resolution

Resolved in round 1. The plan's new section records Main's ruling as operator (22:46 EET on 2026-12-07) in the terms it
has to: A7 stays in `acceptance.md`, this task ticks it by verifying T-025's landed tests against the chips, naming the
test and the state, and the task waits if T-025 stalls rather than absorbing it. No edit to `acceptance.md` is proposed.
`task.md` item 6 becomes a verification item, and the one wording change there is the operator's protected-path edit.

One consequence is mine to carry, not the plan's: T-025 is in `PLAN` at 0/13 and has not started, so "by build time" is an
assumption until it lands. I will not approve a code round for this task while T-025 is unstarted, because A7's evidence
would not exist yet.
