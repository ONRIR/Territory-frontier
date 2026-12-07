# O-7 - The income still has two homes, and the record says it has one

Status: OPEN
Raised by: reviewer
Round: 2
Target: code
Severity: minor

Reason: O-5 was accepted with the direction "the card reads the settlement's income, one home for one number",
and the task's own scope asks for the arithmetic to be made single. This round fixed the divergence by threading
`units` through `nationIncome`, which makes the two computations agree but leaves two of them: `nationIncome`
(`src/core/economy.mjs:190-199`) subtracts the upkeep from the yield for every resource the upkeep covers, and
`stepEconomy` (`:395-402`) subtracts the gold and the food upkeep inline. They agree today because both call
`nationYield` and `nationUpkeep` with the same arguments, and they will stop agreeing the day `stepEconomy`
charges anything the other function does not know about - which is exactly how the double charge survived nine
tasks, and how the army's upkeep went missing for one round.

The architect's response says "Fixed in the one way that keeps one number and one home". That sentence is the
part that is not true, and it is the part the next reader will rely on.

Evidence: `grep -n "nationIncome" src/core/economy.mjs` finds the definition at 190 and no caller inside the
module; `stepEconomy` at 398 calls `nationYield` directly and builds the income itself. The only callers of
`nationIncome` are the two snapshot sites in `src/ui/snapshot.mjs`.

Proposed fix: have `stepEconomy` take its affordable-branch income from `nationIncome` (the refused branch keeps
its tiles-only arithmetic, which is a different number by design), so one function owns the number and the card
and the settlement cannot drift. That is a small change to the function that already computes it, and it makes the
record's claim true rather than the claim weaker. If the round would rather not touch it, say in D-001 that two
computations remain and name what keeps them in step, instead of saying there is one home.
