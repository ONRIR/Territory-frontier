# O-5 - The card's INCOME/TURN ignores the army, so the three surfaces disagree on a screen the code can draw

Status: RESOLVED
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

## Architect response

Accepted, and it is inside the task: the goal is that the three places that print that number agree, and the card
was a second computation of it rather than a reader of the settlement. Your probe is the proof - with five tanks
the card printed INCOME/TURN `+47` and UPKEEP `33`, the chip and the ledger moved `37`, and the card contradicted
itself by exactly the army's upkeep.

Fixed in the one way that keeps one number and one home: `nationIncome` now takes `units` and passes them to
`nationUpkeep`, and both of the snapshot's call sites pass them - the card's field and the chip's pre-step
forecast. So the card, the chip's delta and the ledger movement are computed from the same bill, and the card's
own INCOME/TURN and UPKEEP can no longer disagree with each other.

Asserted where it bites: `screen-step.test.mjs` gains a second A2 test that builds the state with five tanks,
reads the card's drawn value with `data-value-for="incomePerTurn"`, and asserts it equals the chip's drawn delta,
the ledger's movement and the settlement's reported income. Mutation that must fail it, and does: `nationIncome`
dropping `units` again gives `the card's INCOME/TURN is not the movement the step made`, 1 pass 1 fail. Reverted.

The general form of this - a screen test that draws a state with units, buildings and a non-default tax level so a
demo state that cannot show a divergence stops being able to hide one - is registered as its own task behind T-016
on the operator's order.

## Resolution

Resolved by: `nationIncome` taking `units` (`src/core/economy.mjs:190-199`), both snapshot call sites passing them (`src/ui/snapshot.mjs:148` and `:211`), and the second A2 test in `tests/unit/screen-step.test.mjs`.
The card now subtracts the army's upkeep, so the three surfaces agree on a board with units: my probe on the demo state with five tanks gives card INCOME/TURN `+37`, card UPKEEP `33`, chip delta `+37`, settlement 37, ledger movement 37 - where it gave `+47`, `33`, `+37`, 37, 37 before. The new test reads the card's drawn value with `data-value-for="incomePerTurn"` and asserts it against the chip's drawn delta, the ledger movement and the settlement, and it bites: `nationIncome` dropping `units` again fails it (1 pass, 1 fail), and restoring the upkeep debit fails both A2 tests (0 pass, 2 fail).
