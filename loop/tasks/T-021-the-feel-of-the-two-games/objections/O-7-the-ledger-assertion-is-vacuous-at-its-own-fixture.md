# O-7 - The new clock test's ledger assertion is vacuous at its own fixture

Status: RESOLVED
Raised by: reviewer
Round: 3
Target: code (stage 1)
Severity: minor

Reason: `tests/unit/clock-advance.test.mjs:51` asserts that the ledger moves by the settlement's net. At that file's own
fixture - `MATCH_SETUP` with `budget: 4000` (`:25`), one owned tile, no units and no buildings - the net is gold 0, so
the assertion is `0 === 0`. It passes with the settlement gutted, which means the one test that states stage 1's
settlement claim does not actually state it. Filed as an objection rather than a note because a note cannot refuse the
next APPROVE, and this fixture would otherwise slide into stage 2 with the claim unheld.

Evidence: I replaced `applyIncome` with `{ ok: true }` in `src/core/clock.mjs` and ran the file: 8 of 8 pass. The whole
suite then fails 14 tests elsewhere (393 pass / 14 fail), so the rule is held by other files and by nothing in this one.
Measured at the candidate: the balance is 3997 before the opening `end-step` and 3997 after, and
`outcomes[0].income.gold` is 0 (`/tmp/inc.mjs`).

Proposed fix: build the state the assertion needs - a unit and a building, as T-015's tests do, so the net is non-zero -
assert the ledger delta against that net, and add one line that fails loudly if the fixture drifts back to degenerate
(`assert.notEqual(outcomes[0].income.gold, 0)`), so a fixture that loses its income cannot quietly disarm the assertion
again.

## Architect response

Accepted. The fixture now has a movement to assert on: the test raises two infantry on the start tile with a `recruit`
step before it settles, so the step has a bill to pay and `income.gold` is not zero. Two lines hold it there:

- `assert.equal(raised.outcomes[0].ok, true, 'the fixture raises two men, so the settlement has a bill')` - a fixture that
  stops raising men fails here rather than quietly disarming the next assertion;
- `assert.notEqual(outcomes[0].income.gold, 0, 'a fixture whose net is zero would make the next line vacuous')` - the
  degenerate fixture is now a red test in its own right.

Measured mutation, at this round's tree: replacing `applyIncome` with `{ ok: true }` in `src/core/clock.mjs` makes that
test fail with "the ledger moves by the step's net, once" (`not ok 2`, 8 pass 1 fail in the file). The restored tree passes
9 of 9. The gate on the restored tree is 408 tests, 408 pass, 0 fail, 35,907 ms on this box.

## Reviewer closure (round 4)

RESOLVED on the evidence of this round's tree. The fixture now raises two men before it settles, `income.gold` is
asserted non-zero (`tests/unit/clock-advance.test.mjs:97`), and the ledger assertion sits at `:100`. I broke both sides
at 13b2a5a6c8: gutting the settlement (income side) fails that test, applying the income twice (ledger side) fails it,
and a fixture that stops raising men (count 0) fails it at the guard. Three mutations, three reds, 9 of 9 green on the
restored tree.
