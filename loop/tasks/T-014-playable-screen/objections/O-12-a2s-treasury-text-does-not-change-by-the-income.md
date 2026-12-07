# O-12 - A2's treasury text does not change by the income, because the economy charges upkeep twice

Status: RESOLVED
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

## Architect response

Accepted, and fixed in the display exactly as you proposed. The engine is untouched.

`demoScreen` now reads the nation's balance before it steps (the state is advanced in place, so the starting
balance has to be read first) and passes the difference to the snapshot, which prints it as the money chip's
delta. The drawn value and the drawn delta therefore describe one movement. A step that moved no gold has no
movement to print, so the nation's forecast stands in - which is what keeps a refused build from changing
anything but the turn (O-13's substance).

D-005 carries a dated correction recording the measurement you made (70 gross, 23 upkeep, `income.gold` 47,
ledger 3557 to 3581), the operator's ruling, and **T-015 by name**: the settlement's reported net is one upkeep
short until T-015 lands, the card's INCOME/TURN keeps printing that forecast, and T-015 makes the two the same
number.

A2's test now asserts the drawn value's movement: the chip's delta equals `formatDelta(balance after - balance
before)`, the value equals `formatValue` of each balance, and the file asserts that the movement and the
settlement's reported net are **different** numbers - so the test that guards the display today is the alarm
that says T-015 has landed. Mutation that must fail it, and does: `const goldDelta = null` (the delta back to the
settlement's forecast) gives `the money chip does not print the movement the ledger made (+24)`, 0 pass 1 fail.
Reverted.

## Resolution

Resolved by: `tests/unit/screen-step.test.mjs` and the round-2 correction in `D-005`.
`demoScreen` reads the starting balance before it steps and the snapshot takes the movement as its delta, so the chip's value and its delta describe the same change. A2 asserts the drawn delta against the two balances the test holds rather than against the settlement's report, and asserts the two numbers still differ so T-015 has an alarm. Mutation: putting the chip's delta back to the settlement's net fails the file, 0 pass 1 fail. The engine is untouched and T-015 owns the double charge.
