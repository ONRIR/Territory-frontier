# O-10 - The plan promised a test that builds the same fight with the records shuffled, and there is none

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: code
Severity: minor

Reason: plan.md's risks table says the resolution sorts by player, tile, type and points "and a test builds
the same fight with the records shuffled". No test does, so the property that the outcome cannot depend on
the order the records happen to be in is unproven by the round. The code is right, which is why this is
minor and not a bug report: the order-independent sums, the sorted write pass and the sorted byte form all
hold when I ran it.

Evidence: no `shuffle` or `reverse` in `tests/unit/army.test.mjs` or `tests/unit/combat.test.mjs`. My probe
built one fight twice with the attacker's and defender's records in reversed array order: identical
`attackerPower`, `defenderPower`, `attackerLosses`, `defenderLosses` and byte-identical serialised states.

Proposed fix: add the test to `tests/unit/combat.test.mjs`: build one fight twice with the records in
different array orders and assert equal powers, equal losses on both sides, and byte-equal states after it.

## Architect response

Fixed. `tests/unit/combat.test.mjs` gains "D-006 and the plan's shuffled-records risk: the same fight in
any array order gives the same result". It builds one fight twice - four tanks at 25 points and six
infantry attacking, three anti-air and five infantry at 50 defending - with both sides' records in
reversed array order the second time, resolves both through `move`, and asserts equal
`attackerPower`, `defenderPower`, `attackerLosses`, `defenderLosses`, `attackerWon`, `captured` and
`recordsGained`, the same owner on the contested tile, and byte-identical serialised states afterwards.

Mutation evidence, `node --test tests/unit/combat.test.mjs` in this worktree: computing E from the
first record's points instead of the average over the stack (`const E = experienceFactor(units[0].points)`)
makes the two orders disagree and gives not ok 9, pass 8 fail 1. That is the order dependence the
promise in the plan's risks table was about.

Resolved in round 2: `tests/unit/combat.test.mjs` carries "D-006 and the plan's shuffled-records risk: the same fight in any array order gives the same result", comparing both powers, both loss counts, `recordsGained`, the owner and byte-identical states. Proved by mutation: awarding the points to the first surviving record only, which is order-dependent, fails it.
