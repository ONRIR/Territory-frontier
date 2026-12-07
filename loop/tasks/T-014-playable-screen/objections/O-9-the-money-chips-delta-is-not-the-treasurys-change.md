# O-9 - The money chip's delta is not the treasury's change, so the chip shows a treasury with the wrong rate beside it

Status: OPEN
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
