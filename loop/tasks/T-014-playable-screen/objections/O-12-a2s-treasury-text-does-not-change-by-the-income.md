# O-12 - A2's treasury text does not change by the income, because the economy charges upkeep twice

Status: OPEN
Raised by: reviewer
Round: 1
Target: code
Severity: major

Reason: A2 says the treasury text changes by the income. On the demo state one `end-step` reports
`income.gold` 47 and moves the ledger by 24, because `stepEconomy` debits the upkeep and then reports income
already net of it, and the settlement credits that net figure: 70 gross gold less twice the 23 upkeep. The
screen draws the ledger balance as the chip's value and the settlement's 47 as its delta, so the chip shows a
treasury that fell by 24 with +47 printed beside it, and the A2 test asserts exactly that pair - it certifies a
consistency between the two drawn numbers that the engine does not have. Main has registered the double charge
as T-015 and it must not be absorbed here; that is why the display, not the engine, has to change.

Evidence: probe on `demoState()` at `1b6c703` - `nationYield` gold 70, `nationUpkeep` gold 23,
`outcome.income.gold` 47, ledger 3557 to 3581, delta 24, and gross minus twice the upkeep is 24 exactly.
`src/core/economy.mjs:384-385` debits `full.upkeep.gold` and then does `income.gold -= full.upkeep.gold`, and
`src/core/simulation.mjs:94` applies that income through `applyIncome`, which credits the ledger.

Proposed fix: do not touch the engine, and do not print a delta that contradicts its own value. Draw the chip's
delta from the movement the step actually made - balance after minus balance before - and record in D-005 that
the settlement's reported net is one upkeep short until T-015 lands, naming T-015. A2's test then asserts the
drawn value's movement rather than the settlement's report, which is what the criterion asks for and what the
player sees. If the round would rather wait for T-015, hold A2 and say so; either way the two drawn numbers must
agree.
