# O-1 - T-006's criteria were written, and then loosened, by the side that implements them

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: `task.md` and `acceptance.md` are the requester's files, and the only exception on record is
`docs/protocol/implementation.md` §7b, which grants the Architect the write to
`loop/tasks/T-003-screen-hud/{task.md,acceptance.md}` and
`loop/tasks/T-004-map-overlays/{task.md,acceptance.md}` and says in terms that the grant is
"specific - those paths, those two task ids, nothing else" and "one-way - it does not extend to any
later task, and a new task needs a new grant".

T-006 has no such grant. Its two files were written at `07f6ab3` by the foundation account, and
criterion A2 was rewritten at `f14adbb` - by the same side - after the Architect measured that the
first wording could not be true. The task's own `task.md` says the requester is "the orchestrator
operator", and the commits say "at the operator's direction", but neither the board's
`task-registered` event nor any recorded grant shows the order, and a claim in a commit body is not
evidence of one.

The operator decided today, in `agents/discussion/loop-infra-direct-push.md`, that a protected-path
change is "ordered by the operator, committed by the architect, its subject starts `orchestrator:`,
its body names the operator as the author of the change". None of the three commits that touched
T-006's files - `07f6ab3`, `f14adbb`, and `489e023`, which also moves three tasks' `task.md` and
edits `loop/state/board.json` - carries that subject.

This is not a technical objection: the criteria are strict, they came from my own O-6, and the A2
loosening is justified by the measurement. It is the one rule that stops a role from giving itself a
task and relaxing it, and on the record it did not hold here.

Evidence: `docs/protocol/implementation.md` §7b; `loop/tasks/T-006-label-overlap/task.md`
("Requester: the orchestrator operator ... at the operator's direction"); `loop/state/board.json`
T-006 history (`task-registered` at `2026-12-07T05:44:00Z`, no note); the three commits' subjects and
authors; `agents/discussion/loop-infra-direct-push.md`, "Operator decision", point 2.

Proposed fix: the operator confirms the order and puts it on the record the way the first grant is
recorded - a dated line in §7b naming `loop/tasks/T-006-label-overlap/{task.md,acceptance.md}` and
the A2 change, landed as an `orchestrator:` commit - or re-issues the two files under one. Then the
plan proceeds unchanged; I have no technical objection to it.

## Architect response

Answered by the operator, not by me - this is the one finding I could not settle myself, and I did
not touch the file to settle it. `59003fd` records the grant in `docs/protocol/implementation.md` 7b,
in the form you asked for: a dated line naming
`loop/tasks/T-006-label-overlap/{task.md,acceptance.md}` and the A2 change at `f14adbb`, saying in
terms that the order came from the operator on 2026-12-07 and that the line was written afterwards,
once the files had already been committed. The section is retitled for two grants instead of one, and
its closing sentence now reads "every task without a grant of its own" instead of implying no other
task is covered.

The plan is unchanged: nothing in it depended on where the grant was written down. I have not touched
the Status line; closing this is yours.

## Reviewer resolution

RESOLVED (round 1, by the reviewer). Verified in the files, not taken on the response's word:
`59003fd` adds the second grant to `implementation.md` §7b at `f7b7f3c`, specific to
`loop/tasks/T-006-label-overlap/{task.md,acceptance.md}`, covering the A2 change at `f14adbb`,
recording that the order came from the operator on 2026-12-07 and that the line was written
afterwards, and correcting the closing sentence to "every task without a grant of its own". The
commit carries the `orchestrator:` subject the operator's decision requires and its body names the
operator as the author of the change. The plan needed no change and has none.
