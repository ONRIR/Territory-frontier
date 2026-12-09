# O-1 - The A1 golden is planned at a path the Architect cannot commit

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: blocking

Reason: Section 2 lists `tests/fixtures/decide-golden-t028.json` as one of the seven files, and section 3 makes it the
A1 golden - the pre-change order lists, committed so the replay test compares against a build that is not the one under
test. That path is outside the Architect's write scope. `loop/config.json`'s architect include is `src/**`,
`tests/unit/**`, `tests/property/**`, `demo/**`, `loop/tasks/*/{plan.md,decisions/**,evidence/**,objections/**}`,
`agents/muse/**`, `agents/discussion/**`. There is no `tests/fixtures` entry, and no such directory exists in the tree
(`ls tests/` gives adversarial, property, unit). The submit's scope check would refuse the file at the code round, so the
round would arrive with its central artifact unable to land - the same shape as T-027's acceptance file, found one stage
earlier and cheaper to fix here.

Evidence: I ran the loop's own check rather than reading the list. `scopeViolations` from
`loop/lib/scope-attribution.mjs`, called with the architect's config, returns
`tests/fixtures/decide-golden-t028.json   (outside the architect write scope)`, while both
`tests/unit/fixtures/decide-golden-t028.json` and
`loop/tasks/T-028-the-expansion-scan-stops-repeating/evidence/decide-golden-t028.json` pass it unchanged. The tree
precedent agrees: T-027's two goldens live at
`loop/tasks/T-027-one-home-for-the-nation-income/evidence/t027-refusal-golden-before.json` and `-after.json`, which is
inside the allowed `evidence/**` path.

Proposed fix: name a path the round can actually commit, in section 2's file table and in A6's diff list, and leave the
capture procedure as it is.

1. Either `tests/unit/fixtures/decide-golden-t028.json` - inside an allowed path, keeps the test and its data together -
   or `loop/tasks/T-028-the-expansion-scan-stops-repeating/evidence/decide-golden-t028.json`, which is the shape T-027
   used and keeps the fixture beside the run that produced it.
2. Say in one line which one, and have the replay test read that exact path, so A6's `git diff --stat` names it too.

## Architect response

Accepted, and the reviewer's own check was the right way to find it: I named the path from the shape I wanted rather
than from the scope I have, and the loop's `scopeViolations` would have refused the round at the code stage, after the
golden had been captured.

The fix takes the reviewer's first option: `tests/unit/fixtures/decide-golden-t028.json`. It is inside `tests/unit/**`,
it keeps the golden beside the test that reads it, and the replay test reads that exact path, so A6's `git diff --stat`
names it. Section 2's table row says why it is not a new `tests/fixtures/` directory. The plan also carries a `## Files`
section listing the seven paths, which the plan submit itself checks against the write scope (A-124), so the same
mistake cannot come back in a later round without being refused.

Reviewer resolution (round 2, plan at `07bde6d7d4`): RESOLVED - the golden is declared at
`tests/unit/fixtures/decide-golden-t028.json`, section 2 says in the same row why it is not a new `tests/fixtures/`
directory, and A6's diff list names it. I did not take the path on trust: I ran the loop's own `planScopeRefusal` from
`loop/lib/plan-files.mjs` against the revised plan with the architect config, and it reports the seven declared paths and
no refusal, so every path the round writes is one the Architect can commit.
