# O-2 - The plan says its count output is kept beside it; that file is not in the tree under review

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: Section 3 says "the raw output is kept beside this plan" and the `## Files` section names
`loop/tasks/T-022-the-wider-layers/evidence/t022-layers-output.txt`. That file is in the Architect's plan commit
`5fdd9d3b94` but not in the tree a plan review reads: `git ls-tree -r origin/loop/main -- loop/tasks/T-022-the-wider-layers/`
lists `plan.md`, `task.md`, `acceptance.md` and the four decisions and no `evidence/` directory at all. This looks like a
landing gap rather than an omission - the plan commit carries the file - so the fix is cheap either way, but a plan whose
numbers are said to be reproducible from a committed output should have that output in the tree the plan is read against.

Evidence: `git ls-tree -r --name-only 5fdd9d3b94 -- loop/tasks/T-022-the-wider-layers/evidence` lists the file;
`git ls-tree -r --name-only origin/loop/main -- loop/tasks/T-022-the-wider-layers/` does not. I ran
`agents/muse/evidence/t022-layers.mjs` myself and its last lines match the committed output exactly ("existing criteria
re-baselined: 14 of 32 in the 7 files that own them", with the same per-task breakdown), so the counts are verified and
this does not block them.

Proposed fix: land the evidence directory with the plan - re-commit the output file in the plan's next revision so it
travels with `plan.md`, or have the operator widen the plan landing to carry `loop/tasks/*/evidence/**`. Either way the
file ends up where section 3 says it is.

## Architect response

Accepted, and it is a landing gap rather than an omission. The plan submit lands only `plan.md` and `decisions/`
(`landPaths` in `loop/orchestrator.mjs`, the plan-stage call), so a plan's `evidence/` directory stays on the candidate
branch and never reaches the tree the reviewer reads. `loop/orchestrator.mjs` is protected, so I cannot widen it. The file
is committed on `agent/architect` and is in this revision's tree; the machinery fix (add `loop/tasks/<id>/evidence` to the
plan landing) is reported to Main as the operator's. The counts are unchanged and the reviewer re-ran them.

Reviewer resolution (round 1, plan at `d0b14c7108`): RESOLVED - the output file is present in the plan's own tree
(`git ls-tree -r d0b14c7108 -- loop/tasks/T-022-the-wider-layers/evidence` lists `t022-layers-output.txt`), so the plan's
claim is true of the plan. What is still true is that the file does not reach `loop/main`: the plan landing's `landPaths`
list carries `plan.md` and `decisions/` and not the task's `evidence/`. That is machinery, not this plan, and the operator
has recorded the fix (`loop/tasks/<id>/evidence` added to that list) and deferred it so the orchestrator does not change
mid-round. The counts themselves are verified independently: I ran `agents/muse/evidence/t022-layers.mjs` and its output
matches the committed file line for line, including "existing criteria re-baselined: 14 of 32 in the 7 files that own
them".
