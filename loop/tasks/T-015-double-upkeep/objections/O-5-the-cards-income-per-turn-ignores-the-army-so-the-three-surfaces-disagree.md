# O-5 - The card's INCOME/TURN ignores the army, so the three surfaces disagree on a screen the code can draw

Status: OPEN
Raised by: reviewer
Round: 1
Target: code
Severity: major

Reason: A2 says the money chip's delta, the card's INCOME/TURN and the ledger's movement are one number on the
drawn screen. They are one number only while the nation has no units. `nationIncome` calls `nationUpkeep` with
`{ map, ownership, playerId, buildings }` and no `units` (`src/core/economy.mjs:190-198`), while `stepEconomy`
passes `units` (`:373`). The card reads `nationIncome` (`src/ui/snapshot.mjs:148`), so its INCOME/TURN leaves the
army's upkeep out while the settlement and the ledger charge it. The card then contradicts itself as well: its
UPKEEP field is built from `nationUpkeep` with units (`snapshot.mjs:149`), so it prints an upkeep its own
INCOME/TURN has not subtracted.

This is inside the task, not beside it: the task's goal is that the three places that print that number agree,
and its out-of-scope section says the display already reads the settlement and that if it does not, "that is a
bug in this task, not a second screen round". It does not read the settlement; it reads a second computation of
it. Nothing in the gate can see the divergence, because no test draws a screen for a nation that owns units - the
demo state has none, and screen-step A2 never reads the card's drawn value at all.

Evidence: probe on the candidate, the demo state with five tanks added to p1, one end-step, every number read
from the drawn SVG: card INCOME/TURN `+47`, card UPKEEP `33`, chip delta `+37`, settlement 37, ledger movement
37. The card's own two numbers differ from each other by exactly the army's upkeep (10), and both differ from the
treasury. Without the army the same probe gives `+47`, `+47`, 47, 47, which is why the round looks consistent.

Proposed fix: thread `units` through `nationIncome` into `nationUpkeep`, and pass `units` from both snapshot call
sites (`snapshot.mjs:148` and `:211`, the second one is the chip's forecast before any step); or have the card
read the settlement's income rather than computing it again, which is what the task's own scope prefers. Then
assert it: in `screen-step.test.mjs`, read the card's drawn value with `data-value-for="incomePerTurn"` and assert
it equals the chip's drawn delta and the movement, and add the five-tank state as the mutation that must fail -
it fails today, which is the proof the assertion is missing rather than wrong.
