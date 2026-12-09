# D-001 - The refusal branch reports the one function's numbers, and its report changes where a nation owns buildings

**Status:** proposed. **Date:** 2026-12-09.

## The choice

`stepEconomy`'s refusal branch (`src/core/economy.mjs:379-390`) stops rebuilding the income and reports `nationIncome`'s
`income`, `yield` and `upkeep`. The reason and `short` stay computed from the balance and `full.upkeep.gold`, because that
is what the refusal is about.

## What changes, and what does not

- **The ledger does not move on a refusal**, before or after. No stock, no balance, no tile.
- **What the refusal reports changes** wherever a nation owns a building: today the branch calls `nationYield` without
  `buildings`, so it understates the income it reports. That is the divergence O-7 describes, and it is the reason this
  is a correctness fix rather than tidying.

## The alternative, and why it is refused

Leaving the branch alone and only documenting it: refused. A report that disagrees with the settlement is a second home
for a number, which is exactly what the owner's item 3 and T-015's O-7 name.

## What a reviewer could dispute

That the refusal's reported income is part of the contract at all. If the reviewer holds that a refusal should report no
income, the honest change is to remove the field rather than to leave a wrong one - and that would be a larger change to
the shape `step()` returns, which is why this plan proposes keeping the field and making it right.
