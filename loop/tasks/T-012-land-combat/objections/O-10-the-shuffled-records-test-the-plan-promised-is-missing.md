# O-10 - The plan promised a test that builds the same fight with the records shuffled, and there is none

Status: OPEN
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
