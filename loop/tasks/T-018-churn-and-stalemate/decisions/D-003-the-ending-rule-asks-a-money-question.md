# D-003 - The ending rule asks a money question and calls the answer a capability

**Status:** proposed by the Architect, for Main's ruling. **Date:** 2026-12-08. **This is the decision the plan stops on.**

## The finding

`cannotRecover` (src/core/match.mjs) decides whether a nation is beaten by asking whether it has a legal path back. One branch of
that question is room to arm: `bill.upkeep + cheapest <= crop.yield.gold`, where `bill` is what its army costs now. With no combat
units the bill is zero, so the branch is true for every nation with a positive income.

Measured, seed 11 at the step limit: p2 holds 12 tiles, 38 supply units, no combat unit, 256 gold, and `cannotRecover` returns
false. Seed 7: p2 holds 142 tiles, 156 supply units, no combat unit, and returns false. Neither nation can take a defended tile
and neither is beaten, so the match draws.

## Why this is not a siege-and-attrition question

Siege and attrition (D-001) empty both armies: every tile on both seeds is at the supply floor, so the men drain a step at a time
and the recruit rule then refuses every recruit. The board is quiet and the match still draws, because `cannotRecover` reports
both nations able to arm when neither can raise a man. The rule that ends the match is not the attrition rule; it is the ending
rule reading affordability as capability.

## The options, and the recommendation

1. **Land siege and attrition only.** The bar stays at two of four, A2 stays open, and the task escalates. The task's own rule
   forbids softening the criterion, so this is the honest fallback and not a failure of the plan.
2. **Recommended: land siege and attrition, and correct the room-to-arm branch in the same task**, with its own before/after
   measurement: a nation that cannot recruit and cannot take a tile is beaten. The branch then asks whether a recruit would be
   accepted, which is the question its own comment says it is asking ("Room to arm").
3. **Change the AI so it stops raising supply units with no combat force.** Out of scope (a new AI policy), and it would not fix
   the ending rule: a nation with income and no army would still pass the branch.

## Why the plan stops rather than choosing

Option 2 changes T-013's ending rule. That rule is the owner's (D-004 of T-014 names the three endings), the criterion A2 belongs
to the requester, and this role's scope for T-018 is a rule for the stalemate. A role that corrects the ending rule to make its own
criterion pass has widened its own scope, and the record would show a plan that reached its bar by editing the bar's judge. The
plan puts the numbers in front of Main instead, with the recommendation, and will build whichever is ruled.
