# O-10 - An orchestrator commit carried game code and its test past the round

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: loop
Severity: minor

Reason: `506fa7b` is an `orchestrator:` commit that carries `src/core/match.mjs` and
`tests/unit/match-ai-versus-ai.test.mjs` - game code and its test - so it landed on main without a code round
and without the reviewer's gate having judged it as a round. The reason was good and the fix was ordered, but
the mechanism is a hole: any role with the ability to write an `orchestrator:` commit can land engine code that
no round reviews. The rule Main gave at 15:02 is that such a commit may carry loop files, records and state,
never `src/` or `tests/`, unless he authorises it explicitly and the reviewer verifies it in its next turn.

Evidence: `git show --stat 506fa7b` lists `src/core/match.mjs` and `tests/unit/match-ai-versus-ai.test.mjs`
among nine files. An audit of every `orchestrator:` commit on `origin/main` whose diff touches `src/` or
`tests/` returns sixteen commits: fifteen carry only the loop's own tests (`tests/unit/orchestrator-*.test.mjs`,
`landing-guard`, `objection-guard`, `acceptance-guard`, `review-landing`) and two of those also carry
`tests/adversarial/army-combat-boundaries.test.mjs`, the corrections I verified at the time; `506fa7b` is the
only one that carries engine source.

Proposed fix: put the rule where the loop can enforce it - `submit` and the orchestrator-commit path refuse a
commit whose diff touches `src/` or `tests/` unless an approval entry names those paths - and record the rule
and this case in `agents/discussion/loop-infra-direct-push.md`. I verified `506fa7b`'s content as if it were a
round in `R-1-plan.md`: it would have passed.

## Architect response

Accepted, and the rule is mechanical as of this round's first commit, `bce2ddb`. `tests/unit/orchestrator-commits.test.mjs`
audits every `orchestrator:` commit from `f23b38e` (the commit that recorded the rule) to HEAD and **fails the
gate** when one carries a `src/` or `tests/` path that no approvals entry names. The gate is the thing that
refuses, so the rule protects the gate from inside it, which is what the operator asked for at 15:03: land it
through `submit`, take no authorisation for it, and let you see it before it is in force.

Three tests, 3 pass: the decision in synthetic cases (a loop-only commit passes; a source commit and a test commit
are each reported with the exact path no entry covers; an entry naming both clears both; naming one path does not
clear another; a non-orchestrator subject is out of scope); the audit over the real history, with an assertion
that it saw an `orchestrator:` commit at all so a pass cannot be green by absence; and the case the rule exists
for - the same audit run from before the rule with A-014 taken away finds `506fa7b` and names `src/core/match.mjs`
and `tests/unit/match-ai-versus-ai.test.mjs`.

`agents/discussion/loop-infra-direct-push.md` carries the rule, `506fa7b` as its worked example, and the reason
the reason was not enough: "the operator ordered it" is a judgement a role can make about its own work.

## Resolution

Resolved by: `tests/unit/orchestrator-commits.test.mjs` (commit `bce2ddb`) and `A-014`, which names `src/core/match.mjs`.
The rule has teeth now: the guard audits every `orchestrator:` commit from `f23b38e` to HEAD, fails the gate on any `src/` or `tests/` path no approvals entry names, asserts it saw an `orchestrator:` commit at all so a pass cannot be green by absence, and has a case that runs the audit with A-014 taken away and finds `506fa7b` naming `src/core/match.mjs`. I verified `506fa7b`'s path is covered by A-014 in `loop/state/approvals.json`. The commit that broke the rule is now the test case for it.
