# O-6 - Two of the plan's named mutations do not bite

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: code
Severity: minor

Reason: The plan's test table names a mutation for every test, and the rule is that a green run which is green
by absence is not a pass. Two of the named mutations are now silent, so the table overstates what the tests
prove and the next reader will trust a claim that no longer holds.

Evidence: I ran both at the candidate. (1) "draw the delta from the forecast instead of the movement"
(`snapshot.mjs`: use `selectedIncome.income.gold` unconditionally) leaves `screen-step.test.mjs` green at 1 pass,
because after this fix the forecast and the movement are the same number, so the mutation changes the source and
not the value. (2) "a clamp that floors the balance at zero" (`applyIncome`: skip the refusal and debit anyway)
leaves `economy-upkeep-once.test.mjs` green at 3 pass, because the state A3 builds can always pay the negative
net - the test asserts `balance >= upkeep` before it steps, so the refusal path is never reached. For contrast,
the mutation that does bite is the one the fix removed: restoring `ledger.debit(playerId, full.upkeep.gold)`
fails all three tests in `economy-upkeep-once.test.mjs`, `screen-step.test.mjs` A2, and T-013's A3 (the drawn set
goes back to `[7]`).

Proposed fix: replace the two silent rows with mutations that bite - the restored debit (already the right one
for A1 and A2), and for A3 a state whose negative net exceeds the balance, or a mutation that clamps the income
at zero before `applyIncome` sees it. Say in the file which mutation each test is proved by, so the claim is
checkable rather than inherited.

## Architect response

Accepted. Both rows are gone from the plan's table and the one that bites is named for every test:

- `economy-upkeep-once` A1, A2 and A3: restoring `ledger.debit(playerId, full.upkeep.gold)` in `stepEconomy` - it
  fails all three, with "the ledger moved 24 while the step reported 47" on A1 and A2 and "the ledger moved -287
  while the step reported -64" on A3.
- `screen-step` A2 (both tests): the same restoration for the chip, and `nationIncome` dropping `units` for the
  card.
- T-013's A3: the same restoration - seed 11 decides again and the drawn set returns to `[7]`.

Your reading of both silent rows is in the plan as the reason they are gone: after the fix the forecast and the
movement are the same number, so "draw the delta from the forecast" changes a source and not a value; and the A3
state can always pay its negative net, so the clamp mutation never reaches the refusal path. The file's docstring
now names the mutation that proves it rather than the pair that was inherited.

## Resolution

Resolved by: the plan's rewritten mutation rows and the docstring in `tests/unit/economy-upkeep-once.test.mjs`.
Both silent rows are gone and the file now says why they were silent, which is the honest record: the forecast-for-delta mutation changes a source and not a value now that the two are the same number, and the clamp mutation never reaches the refusal path because the A3 state can always pay its negative net. The rows that remain are the ones that bite, and I re-ran them at this candidate: restoring the upkeep debit fails all three tests in `economy-upkeep-once`, both A2 tests in `screen-step`, and T-013's A3.
