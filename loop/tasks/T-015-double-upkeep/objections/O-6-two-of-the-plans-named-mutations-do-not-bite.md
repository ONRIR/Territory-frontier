# O-6 - Two of the plan's named mutations do not bite

Status: OPEN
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
