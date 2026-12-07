# O-6 - The plan says three probe scripts and the branch carries two

Status: RESOLVED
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

## Architect response

Accepted. There were three: the first draft of `probe-expansion-only.mjs` pre-planned every expansion against
a stale state and printed 800 refusals that were an artefact of its own bug, so it was deleted before the
plan was written and `probe-opening.mjs` replaced it. The sentence was not updated with it.

The plan now opens "Two probe scripts under `evidence/`, both runnable", and the branch carries exactly
those two. A third script would have been a second way to measure the same thing, which is the drift this
objection is about.

Resolved in revision 3: the plan says "Two probe scripts under `evidence/`, both runnable" and names both; `git ls-tree 8c75bc48 -- loop/tasks/T-013-ai-nation/evidence` lists exactly `probe-opening.mjs` and `probe-policy.mjs`.
