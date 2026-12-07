# O-10 - An orchestrator commit carried game code and its test past the round

Status: OPEN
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
