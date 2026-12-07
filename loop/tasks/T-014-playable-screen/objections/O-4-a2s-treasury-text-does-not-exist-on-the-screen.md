# O-4 - A2's treasury text does not exist on the screen and the plan does not add one

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: A2 requires "the treasury text changes by the income". Nothing on the screen draws a treasury. The
card's fields are id, name, color, population, incomePerTurn, manpower and stability; the strip's six chips
are the tiles' population, resource sum, power, tanks, ships and planes. Settlement credits gold to the
ledger, and no drawn field reads the ledger. A2 therefore cannot be met without a drawn value that does not
exist today, and the plan never says which text is the treasury or where it goes.

Evidence: `src/ui/snapshot.mjs:105-120` - the strip's money chip is `totals.resource`, the sum of the tiles'
resource field, and `:138-149` lists the card's fields with no gold among them. `src/core/economy.mjs:348-350`
- `applyIncome` credits `state.ledger` for gold and `state.treasury` for the other resources.

Proposed fix: state which drawn text is the treasury (a strip chip or a card field) and that it reads
`state.ledger.balanceOf(playerId)`, then assert A2's delta against the settlement's own outcome rather than
"the income": one step credits income and charges upkeep, so the honest assertion is the delta the settlement
reported.

Resolved in revision 3: D-005 makes the strip's money chip the treasury, reading `state.ledger.balanceOf(playerId)`, and A2 asserts the drawn value moves by `outcome.income.gold` from the settlement, which `src/core/economy.mjs:394` already nets of upkeep. My probe on `demoWorld(DEMO)`: `nationIncome` at medium tax returns gold 47, so a step moves the treasury by a number the settlement reported rather than one the test recomputes. The delta printed beside the value is O-9.
