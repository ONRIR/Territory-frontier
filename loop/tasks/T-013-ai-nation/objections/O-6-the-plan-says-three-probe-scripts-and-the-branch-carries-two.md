# O-6 - The plan says three probe scripts and the branch carries two

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: the plan opens "Three probe scripts under `evidence/`, all runnable", then names two of them in the
tables below, and the branch carries exactly two files. A reader who trusts the count looks for a third and
cannot tell whether it is missing from the branch or from the sentence, which is the same kind of drift that
made T-012's records disagree with its code.

Evidence: `git ls-tree -r e433b04 -- loop/tasks/T-013-ai-nation/evidence` lists `probe-opening.mjs` and
`probe-policy.mjs`.

Proposed fix: say two, or add the third.
