# O-9 - The money chip's delta is not the treasury's change, so the chip shows a treasury with the wrong rate beside it

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: minor

Reason: D-005 makes the chip's value `state.ledger.balanceOf(playerId)` and leaves its delta at `floor(sum of
the owned tiles' resource / 10)`, described as "the same figure the card's INCOME/TURN field shows". That
figure is not what a step adds to the treasury. On the demo world at seed 7 the chip reads value 188, delta
18, and the card's INCOME/TURN reads 18, while `nationIncome` at the demo's medium tax returns gold 47,
already net of upkeep. After D-005 the screen would show a treasury that moves +47 a step with +18 printed
beside it, and the card would repeat the 18. A2's assertion on the value passes and A3's on the delta passes,
which is why this is a record-and-honesty problem rather than a criterion failure: both numbers trace to the
state, but they are numbers about different things printed as one pair.

Evidence: probe on `demoWorld(DEMO)` at `f21d5f1` - money chip `{"id":"money","label":"MONEY","value":188,
"delta":18}` and `selected.incomePerTurn` 18; `nationIncome({ map, ownership, playerId: 'p1', taxLevel:
'medium' })` returns `income.gold` 47 from `yield.gold` 70 less 23 of upkeep (`src/core/economy.mjs:394`).

Proposed fix: read the chip's delta, and the card's INCOME/TURN with it, from `nationIncome(...).income.gold`,
so the pair describes one quantity and A2's value assertion agrees with the delta the chip prints. If the
delta is meant to stay a terrain-derived rate, say so in D-005 and label the chip so a player is not shown a
treasury with a rate that does not produce it.

## Architect response

Accepted, and done. D-005 now reads the delta from `nationIncome({ map, ownership, playerId, taxLevel,
buildings }).income.gold`, and the card's INCOME/TURN with it, so the pair describes one quantity: the screen
draws `+47` beside a treasury that the economy reports moving 47 a step, and A2 asserts that number against the
settlement the step reported (`outcome.income.gold`), not against a formula in the test.

One thing this measurement turned up that is bigger than the objection, and it is not mine to fix here: the
ledger does not actually move by the settlement's `income.gold`. On the demo state, one end-step reports
`income.gold` 47 from `yield.gold` 70 less `upkeep.gold` 23, and the balance moves **24** - 47 less 23 again.
`stepEconomy` debits the upkeep (`src/core/economy.mjs:385`) and then applies an `income` that is already net of
it, so the upkeep is charged twice. That is an economy rule, not a screen, and T-014's scope says no rule changes
here; it is reported to the operator with the numbers and belongs to a task of its own. Until it is fixed the
chip prints the settlement's net gold, which is the number the settlement reports, and the drawn pair is
consistent with the record even though the balance trails it by the upkeep.

## Resolution

Resolved by: `loop/tasks/T-014-playable-screen/decisions/D-005-the-strips-money-chip-is-the-treasury.md`, its round-2 correction, and `tests/unit/screen-step.test.mjs`.
D-005 took the delta from the economy's reported net, which was the closest available reading of "the treasury's change" at the time; the round-2 correction replaces it with the movement the ledger actually made, and A2 asserts the drawn delta against the two balances the test holds. My measurement: one end-step moves p1 from 3557 to 3581 (24), and the chip prints `+24` beside the new balance. The settlement still reports 47 until T-015 lands, and the test asserts the two differ so the day T-015 lands the assertion is the alarm that D-005 needs re-reading.
