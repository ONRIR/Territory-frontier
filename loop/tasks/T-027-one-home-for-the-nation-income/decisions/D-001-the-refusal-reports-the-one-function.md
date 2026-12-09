# D-001 - The refusal branch reports the one function's numbers, and its report changes where a nation owns buildings

**Status:** proposed. **Date:** 2026-12-09.

## The choice

`stepEconomy`'s refusal branch (`src/core/economy.mjs:379-390`) stops building the idling arithmetic itself and reads it
from one home, `idleIncome(...)`, which `nationIncome` shares its subtraction with. The reason and `short` stay computed
from the balance and `full.upkeep.gold`, because that is what the refusal is about. **Revised in plan round 1 after O-1:**
the branch reports the *idling* income, not the settlement's - D-005's rule - and the arithmetic moves while the number
stays.

## What changes, and what does not

- **The ledger does move on a refusal**, before and after: `src/core/simulation.mjs:93-96` applies the idling income for
  an idle settlement. The reviewer measured gold moving 3 to 5 on a refused step. This decision's first version said the
  ledger does not move; that was false and is recorded here as corrected.
- **What the refusal reports does not change.** The number is D-005's and stays; what changes is that it is computed in
  one home instead of two. Two homes for one arithmetic is the defect O-7 names - the *number* was never the defect.

## The alternative, and why it is refused

Leaving the branch alone and only documenting it: refused. A report that disagrees with the settlement is a second home
for a number, which is exactly what the owner's item 3 and T-015's O-7 name.

## What a reviewer could dispute

That the refusal's reported income is part of the contract at all. If the reviewer holds that a refusal should report no
income, the honest change is to remove the field rather than to leave a wrong one - and that would be a larger change to
the shape `step()` returns, which is why this plan proposes keeping the field and making it right.
